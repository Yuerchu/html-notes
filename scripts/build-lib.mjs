// chunk 库构建：rollup(system 格式) + 组件 css 收集 + base.css(esbuild) + manifest + shell.html。
// 产物 dist/lib/，由 release.mjs 拷入输出目录（默认 ~/.claude/tools/html-notes/）。
import commonjs from '@rollup/plugin-commonjs'
import nodeResolve from '@rollup/plugin-node-resolve'
import replace from '@rollup/plugin-replace'
import { createHash } from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { build, transform } from 'esbuild'
import { rollup } from 'rollup'
import esbuild from 'rollup-plugin-esbuild'

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const libDir = path.join(rootDir, 'dist', 'lib')
const pkg = JSON.parse(fs.readFileSync(path.join(rootDir, 'package.json'), 'utf8'))
const version = pkg.version

fs.rmSync(libDir, { recursive: true, force: true })
fs.mkdirSync(path.join(libDir, 'chunks'), { recursive: true })
fs.mkdirSync(path.join(libDir, 'css'), { recursive: true })

/* ---------- 1. entry 收集 ---------- */
const entriesDir = path.join(rootDir, 'src', 'lib', 'entries')
const input = {}
for (const f of fs.readdirSync(entriesDir)) {
  if (f.endsWith('.ts')) input[f.replace(/\.ts$/, '')] = path.join(entriesDir, f)
}

// 白名单 @yuerchu/ui 公开组件与共享 React 运行时虚拟 entry（按需装配，未用到零开销）
const catalogSrc = fs.readFileSync(path.join(rootDir, 'src', 'lib', 'ui-catalog.ts'), 'utf8')
const whitelistMatch = catalogSrc.match(/UI_WHITELIST\s*=\s*\[([\s\S]*?)\]\s*as const/)
if (!whitelistMatch) throw new Error('[build-lib] 无法从 src/lib/ui-catalog.ts 解析 UI_WHITELIST')
const uiSlugs = [...whitelistMatch[1].matchAll(/'([a-z0-9-]+)'/g)].map((m) => m[1])
const virtualEntries = new Map()
// react / react/jsx-runtime 是 CJS 包，Rollup 对 CJS 的 `export *` 不会静态展开具名导出；
// 必须从 default 显式解构再 export const，才能生成稳定的 SystemJS 具名导出（useState / jsx / jsxs…）。
virtualEntries.set(
  '\0nv-entry:rt-react',
  "import React from 'react';\n" +
    'export default React;\n' +
    'export const {\n' +
    '  Children, Component, Fragment, Profiler, PureComponent, StrictMode, Suspense,\n' +
    '  cloneElement, createContext, createElement, createRef, forwardRef, isValidElement,\n' +
    '  lazy, memo, startTransition, use, useActionState, useCallback, useContext,\n' +
    '  useDebugValue, useDeferredValue, useEffect, useId, useImperativeHandle,\n' +
    '  useInsertionEffect, useLayoutEffect, useMemo, useOptimistic, useReducer,\n' +
    '  useRef, useState, useSyncExternalStore, useTransition, version,\n' +
    '} = React;\n',
)
virtualEntries.set(
  '\0nv-entry:rt-jsx',
  "import jsxRuntime from 'react/jsx-runtime';\n" +
    'export default jsxRuntime;\n' +
    'export const { Fragment, jsx, jsxs } = jsxRuntime;\n',
)
input['rt-react'] = '\0nv-entry:rt-react'
input['rt-jsx'] = '\0nv-entry:rt-jsx'
for (const slug of uiSlugs) {
  const id = `\0nv-entry:ui-${slug}`
  let code = `export * from '@yuerchu/ui/components/${slug}/${slug}';\n`
  if (slug === 'toast') {
    // 只有装配了 ui-toast 时才在根节点懒挂 ToastRegion，普通文档零开销
    code +=
      "import { ToastRegion } from '@yuerchu/ui/components/toast/toast';\n" +
      "import { registerWidget } from '@/lib/registry';\n" +
      "registerWidget('toast', ToastRegion);\n"
  }
  virtualEntries.set(id, code)
  input[`ui-${slug}`] = id
}
console.log(`[build-lib] ${Object.keys(input).length} 个 entry（含 ${uiSlugs.length} 个 ui-* 与 2 个运行时导出）`)

/* ---------- 1b. 组件 CSS 收集 ----------
   yuerchu-ui 与本项目的组件都 `import './x.css'`（样式写在 @layer components 里）。rollup 侧
   把 .css 模块换成空模块，记下「哪个 JS 模块引了哪些 css」；产物阶段按 entry 闭包里实际
   打进来的 JS 模块反查 css，manifest 记 entry → css 文件（顺序 = 模块执行顺序），CLI 装配。 */
const CSS_RE = /\.css$/
const UI_SRC_RE = /[\\/]@yuerchu[\\/]ui[\\/]src[\\/]/
/** css 绝对路径 → 发布名（ui-<名>.css / nv-<名>.css），同名不同文件即报错 */
const cssName = new Map()
const cssByName = new Map()
function nameCss(id) {
  const known = cssName.get(id)
  if (known) return known
  const base = path.basename(id)
  const name = `${UI_SRC_RE.test(id) ? 'ui' : 'nv'}-${base}`
  const other = cssByName.get(name)
  if (other !== undefined && other !== id) throw new Error(`[build-lib] css 发布名冲突 ${name}: ${other} / ${id}`)
  cssName.set(id, name)
  cssByName.set(name, id)
  return name
}

/* ---------- 1c. pinyin-pro 空实现 ----------
   yuerchu-ui 的 CommandPalette / ComboBox 在输入字母时动态 import 拼音字典（300KB+）。
   本项目的搜索自己过滤（传了 onInputChange），用不到；动态 chunk 也不在装配闭包里。
   把那处 import("pinyin-pro") 原地换成永远匹配不上的空实现（不留动态 import）：加载「成功」、
   筛选退回只按文字本身。上游改写法导致没替换上即构建失败。 */
const PINYIN_FILE_RE = /[\\/]@yuerchu[\\/]ui[\\/]src[\\/]lib[\\/]pinyin\.ts$/
const PINYIN_IMPORT = 'import("pinyin-pro")'

/* ---------- 2. rollup system 构建 ---------- */
const bundle = await rollup({
  input,
  preserveEntrySignatures: 'allow-extension',
  plugins: [
    {
      // '@/x' 别名（与 vite/tsconfig 对齐）+ pinyin 空实现 + css 空模块
      name: 'nv-resolve',
      resolveId(source, importer) {
        if (virtualEntries.has(source)) return source
        if (source.startsWith('@/')) {
          return this.resolve(path.join(rootDir, 'src', source.slice(2)), importer, { skipSelf: true })
        }
        return null
      },
      transform(code, id) {
        if (!PINYIN_FILE_RE.test(id)) return null
        if (!code.includes(PINYIN_IMPORT)) throw new Error(`[build-lib] ${id} 里找不到 ${PINYIN_IMPORT}——上游改了写法，更新替换规则`)
        return { code: code.replace(PINYIN_IMPORT, 'Promise.resolve({ match: () => null })'), map: null }
      },
      load(id) {
        if (virtualEntries.has(id)) return virtualEntries.get(id)
        if (CSS_RE.test(id)) {
          nameCss(id)
          return { code: 'export {}', moduleSideEffects: true }
        }
        return null
      },
    },
    nodeResolve({ browser: true, extensions: ['.ts', '.tsx', '.js', '.jsx', '.mjs'] }),
    commonjs(),
    replace({
      preventAssignment: true,
      'process.env.NODE_ENV': '"production"',
      'import.meta.env.DEV': 'false',
    }),
    // 默认排除 node_modules；@yuerchu/ui 以 TS 源码分发，要一起转译
    esbuild({
      include: /\.[jt]sx?$/,
      exclude: [],
      jsx: 'automatic',
      target: 'es2022',
      minify: true,
      tsconfig: path.join(rootDir, 'tsconfig.json'),
    }),
  ],
  onwarn(warning, warn) {
    if (warning.code === 'MODULE_LEVEL_DIRECTIVE') return // 组件文件首行的 "use client"
    if (warning.code === 'CIRCULAR_DEPENDENCY') return // react-dom/RAC 内部循环，无害
    warn(warning)
  },
})

// 模块 → 它直接 import 的 css（构建期从模块图取，产物阶段用）
const cssOfModule = new Map()
const { output } = await bundle.write({
  dir: path.join(libDir, 'chunks'),
  format: 'system',
  entryFileNames: '[name].js',
  chunkFileNames: 'shared-[hash].js',
  plugins: [
    {
      name: 'nv-css-map',
      generateBundle() {
        for (const id of this.getModuleIds()) {
          const css = (this.getModuleInfo(id)?.importedIds ?? []).filter((d) => CSS_RE.test(d))
          if (css.length > 0) cssOfModule.set(id, css)
        }
      },
    },
  ],
})
await bundle.close()

const chunks = output.filter((o) => o.type === 'chunk')
console.log(`[build-lib] ${chunks.length} 个 chunk（${chunks.filter((c) => c.isEntry).length} entry + shared）`)

/* ---------- 3. manifest：entry → 传递闭包 chunks + css ---------- */
const byFileName = new Map(chunks.map((c) => [c.fileName, c]))

/** 依赖在前（后序 DFS）：css 顺序与模块执行顺序一致 */
function closure(fileName, seen = new Set(), order = []) {
  if (seen.has(fileName)) return order
  seen.add(fileName)
  const c = byFileName.get(fileName)
  for (const dep of c?.imports ?? []) closure(dep, seen, order)
  order.push(fileName)
  return order
}

/** css 也可能 @import 别的 css（yuerchu-ui 的 styles/index.css 那种）——组件 css 不这么写，遇到即报错 */
const cssUsed = new Set()
const entries = {}
for (const c of chunks) {
  if (!c.isEntry) continue
  const files = closure(c.fileName)
  const css = []
  for (const f of files) {
    for (const moduleId of Object.keys(byFileName.get(f)?.modules ?? {})) {
      for (const cssId of cssOfModule.get(moduleId) ?? []) {
        const name = nameCss(cssId)
        if (!css.includes(name)) css.push(name)
      }
    }
  }
  css.forEach((n) => cssUsed.add(n))
  entries[c.name] = { chunks: files, css }
}

/* ---------- 3b. 结构断言：摇树失效 / 依赖泄漏即构建失败 ---------- */
{
  // katex / beautiful-mermaid(elkjs) / shiki(+oniguruma/textmate) 只允许在 CLI bundle 里；
  // 应用 entry 闭包内出现这些字样 = 预渲染依赖泄漏，浏览器白背 MB 级代码。
  for (const c of chunks) {
    if (/katex|elkjs|beautiful-mermaid|vscode-textmate|oniguruma-to-es|oniguruma-parser|createHighlighterCore/.test(c.code)) {
      throw new Error(`[build-lib] chunk ${c.fileName} 含预渲染引擎（katex/elkjs/mermaid/shiki）——预渲染依赖泄漏进应用闭包`)
    }
  }
  // 浏览器 chunk 禁止动态代码求值（new Function / eval()）：防第三方依赖引入在严格 CSP（如 Lark 移动端）下炸掉的 eval
  for (const c of chunks) {
    if (/\bnew\s+Function\s*\(|(?<![\w.$])eval\s*\(/.test(c.code)) {
      throw new Error(
        `[build-lib] chunk ${c.fileName} 含 new Function / eval()——在禁止 unsafe-eval 的 CSP 环境（如 Lark 移动端）会报错`,
      )
    }
  }
  for (const c of chunks) {
    for (const moduleId of Object.keys(c.modules ?? {})) {
      // 1000 个 keyline 图标表（337KB）、material 文件图标全表（18KB）与 UI 契约目录（200KB+）只属于 CLI：浏览器侧不得引入。
      if (moduleId.includes('keyline.generated') || moduleId.includes('icons.generated') || moduleId.includes('ui-catalog.generated')) {
        throw new Error(`[build-lib] chunk ${c.fileName} 引入了 CLI 专用元数据表（${moduleId}）——只有 cli/ 能 import`)
      }
      // Shiki 引擎与语言 grammar 只属于 CLI 预渲染
      if (/[\\/](?:@shikijs|shiki)[\\/]|[\\/]src[\\/]highlight[\\/](?:shiki|file-icon)\.ts$/.test(moduleId)) {
        throw new Error(`[build-lib] chunk ${c.fileName} 引入了 Shiki/文件图标预渲染模块（${moduleId}）——只有 cli/ 能 import`)
      }
      // 字体例外：产物不内嵌字体文件（yuerchu-ui 的 lib/fonts 只给它自己的应用用）
      if (/[\\/]lib[\\/]fonts\.ts$|@fontsource/.test(moduleId)) {
        throw new Error(`[build-lib] chunk ${c.fileName} 引入了字体（${moduleId}）——html-notes 一律用系统字体`)
      }
    }
    if (c.dynamicImports.length > 0) {
      throw new Error(
        `[build-lib] chunk ${c.fileName} 有动态 import（${c.dynamicImports.join(', ')}）——动态 chunk 不在装配闭包里，运行时会缺件`,
      )
    }
  }
  // notes-base 泄漏门禁：form / embed / demo / prose / image-viewer 必须经各自按需 entry 装配，不得静态进入基础底盘
  for (const f of entries['notes-base'].chunks) {
    for (const moduleId of Object.keys(byFileName.get(f)?.modules ?? {})) {
      if (/[\\/]src[\\/]form[\\/]|[\\/]src[\\/]runtime[\\/]map-(?:embed|demo|prose)\.ts$|[\\/]image-viewer[\\/]/.test(moduleId)) {
        throw new Error(
          `[build-lib] notes-base 闭包泄漏了按需模块（${moduleId}）——应经对应按需 entry 装配`,
        )
      }
    }
  }
  // 顶栏（搜索 + 主题切换）随壳进 notes-base / report-base：两者 css 必须带上命令面板
  for (const base of ['notes-base', 'report-base']) {
    if (!entries[base].css.includes('ui-command-palette.css')) {
      throw new Error(`[build-lib] ${base} 缺 ui-command-palette.css: ${entries[base].css.join(',')}`)
    }
  }
  // 共享运行时导出完备性门禁：防 CJS `export *` 静默丢失具名导出（导致 demo 运行期 undefined.call）
  const requiredExports = {
    'rt-react.js': ['default', 'createElement', 'Fragment', 'useState', 'useEffect', 'useMemo', 'useRef', 'useCallback'],
    'rt-jsx.js': ['jsx', 'jsxs', 'Fragment'],
  }
  for (const [fileName, names] of Object.entries(requiredExports)) {
    const chunk = byFileName.get(fileName)
    if (!chunk) throw new Error(`[build-lib] 缺少运行时 chunk: ${fileName}`)
    const missing = names.filter((n) => !chunk.exports.includes(n))
    if (missing.length > 0) {
      throw new Error(`[build-lib] ${fileName} 缺少必需导出 ${missing.join(', ')}（实际: ${chunk.exports.join(', ')}）`)
    }
  }
  // 白名单 ui-* 导出一致性门禁：catalog 声明的每个导出必须真正存在于对应的 ui-<slug>.js 中
  const generatedCatalogText = fs.readFileSync(path.join(rootDir, 'src', 'lib', 'ui-catalog.generated.ts'), 'utf8')
  const exportMapMatch = generatedCatalogText.match(/UI_EXPORT_TO_SLUG:\s*Record<string,\s*string>\s*=\s*(\{[\s\S]*?\})\s*$/)
  if (!exportMapMatch) throw new Error('[build-lib] 无法读取 UI_EXPORT_TO_SLUG 校验 ui-* 导出')
  const exportToSlug = JSON.parse(exportMapMatch[1])
  for (const [expName, slug] of Object.entries(exportToSlug)) {
    const chunk = byFileName.get(`ui-${slug}.js`)
    if (!chunk || !chunk.exports.includes(expName)) {
      throw new Error(`[build-lib] ui-${slug}.js 缺少 catalog 声明的导出「${expName}」`)
    }
  }
  const kb = (name) =>
    Math.round(entries[name].chunks.reduce((s, f) => s + (byFileName.get(f)?.code.length ?? 0), 0) / 1024)
  console.log(
    `[build-lib] 闭包: notes-base ${kb('notes-base')}KB · report-base ${kb('report-base')}KB · ` +
      `code-block ${kb('code-block')}KB · page-toc ${kb('page-toc')}KB · dir-math ${kb('dir-math')}KB · dir-mermaid ${kb('dir-mermaid')}KB`,
  )
}
for (const name of cssUsed) {
  const src = fs.readFileSync(cssByName.get(name), 'utf8')
  if (/@import\b/.test(src)) throw new Error(`[build-lib] 组件 css 不许 @import: ${cssByName.get(name)}`)
  const { code } = await transform(src, { loader: 'css', minify: true, target: 'chrome111' })
  fs.writeFileSync(path.join(libDir, 'css', name), code)
}
console.log(`[build-lib] 组件 css ${cssUsed.size} 份`)

/* ---------- 4. 基础 CSS（yuerchu-ui token + 全局规则 + 正文排版），esbuild 解析 @import ---------- */
console.log('[build-lib] base.css…')
await build({
  entryPoints: [path.join(rootDir, 'src', 'index.base.css')],
  bundle: true,
  minify: true,
  target: 'chrome111',
  outfile: path.join(libDir, 'base.css'),
  logLevel: 'warning',
})

/* ---------- 5. shell.html ---------- */
const indexHtml = fs.readFileSync(path.join(rootDir, 'index.html'), 'utf8')
// 主题防闪烁 IIFE 与底色 style 从 index.html 提取——单一真相源，不手抄第二份
const iife = indexHtml.match(/<script>\s*;?\(function \(\) \{[\s\S]*?<\/script>/)?.[0]
const bgStyle = indexHtml.match(/<style>[\s\S]*?<\/style>/)?.[0]
if (!iife || !bgStyle) throw new Error('index.html 里找不到主题 IIFE / 底色 style——shell 无法生成')

const sysDir = path.join(rootDir, 'node_modules', 'systemjs', 'dist')
const loaderJs = fs.readFileSync(path.join(sysDir, 's.min.js'), 'utf8')
const namedRegisterJs = fs.readFileSync(path.join(sysDir, 'extras', 'named-register.min.js'), 'utf8')
const baseCss = fs.readFileSync(path.join(libDir, 'base.css'), 'utf8')

const shell = `<!doctype html>
<html lang="zh-CN">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="viewer-version" content="${version}" />
    <title>须知</title>
    ${iife}
    ${bgStyle}
    <style>${baseCss}</style>
    <!--__COMPONENT_CSS__-->
  </head>
  <body>
    <div id="root"></div>
    <!--__PAYLOAD_START__-->
    <script type="application/json" id="__PAYLOAD__">{"mode":"placeholder"}</script>
    <!--__PAYLOAD_END__-->
    <script>${loaderJs}</script>
    <script>${namedRegisterJs}</script>
    <script>
(function () {
  var proto = System.constructor.prototype
  var orig = proto.resolve
  proto.resolve = function (id, parent) {
    var name = id
    if (name.slice(0, 2) === './') name = name.slice(2)
    if (name.slice(0, 3) !== 'nv:') name = 'nv:' + name
    try {
      return orig.call(this, name, parent)
    } catch (e) {
      throw new Error('chunk 未装配: ' + id)
    }
  }
})()
    </script>
    <!--__CHUNKS__-->
    <script>
;(function () {
  var entries = /*__ENTRIES__*/[]
  Promise.all(entries.map(function (e) { return System.import('nv:' + e) }))
    .then(function () { return System.import('nv:boot.js') })
    .catch(function (e) {
      var r = document.getElementById('root')
      r.textContent = ''
      var d = document.createElement('div')
      d.style.cssText = 'max-width:42rem;margin:4rem auto;padding:1.5rem;font-family:ui-monospace,monospace;white-space:pre-wrap;border:1px solid #d33;border-radius:12px;font-size:14px'
      d.textContent = '这份文件已损坏或装配不完整，请联系发送者用 html-notes CLI 重新生成。\\n\\n' + (e && e.message ? e.message : e)
      r.appendChild(d)
    })
})()
    </script>
  </body>
</html>
`
fs.writeFileSync(path.join(libDir, 'shell.html'), shell)

/* ---------- 7. manifest ---------- */
const chunkMeta = {}
for (const c of chunks) {
  const buf = fs.readFileSync(path.join(libDir, 'chunks', c.fileName))
  chunkMeta[c.fileName] = { bytes: buf.length, sha256: createHash('sha256').update(buf).digest('hex') }
}
const manifest = {
  version,
  viewer_schema: 7,
  loader: 'system',
  entries,
  chunks: chunkMeta,
}
fs.writeFileSync(path.join(libDir, 'manifest.json'), JSON.stringify(manifest, null, 2))

const totalKB = Math.round(Object.values(chunkMeta).reduce((s, c) => s + c.bytes, 0) / 1024)
console.log(
  `[build-lib] 完成: ${Object.keys(entries).length} entries, chunks 共 ${totalKB}KB, ` +
    `base.css ${Math.round(baseCss.length / 1024)}KB, shell ${Math.round(shell.length / 1024)}KB`,
)
