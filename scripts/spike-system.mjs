// S1 spike：验证「rollup system 格式 chunk + SystemJS named-register 内联装配」
// 在 file:// 单文件下可行。产物：temp/spike/spike.html（完整）与 spike-missing.html
// （故意缺一个 chunk，验证 fail-loud）。
// 最坏转义样本：强制打入 @shikijs/langs/html（grammar JSON 内含 </script 字样）。
import commonjs from '@rollup/plugin-commonjs'
import nodeResolve from '@rollup/plugin-node-resolve'
import replace from '@rollup/plugin-replace'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { rollup } from 'rollup'
import esbuild from 'rollup-plugin-esbuild'

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const srcDir = path.join(rootDir, 'temp', 'spike-src')
const outDir = path.join(rootDir, 'temp', 'spike-out')
const htmlDir = path.join(rootDir, 'temp', 'spike')
fs.rmSync(srcDir, { recursive: true, force: true })
fs.rmSync(outDir, { recursive: true, force: true })
fs.mkdirSync(srcDir, { recursive: true })
fs.mkdirSync(htmlDir, { recursive: true })

/* ---------- spike 源码 ---------- */
fs.writeFileSync(
  path.join(srcDir, 'reg.ts'),
  `const table = new Map<string, unknown>()
export function register(k: string, v: unknown): void { table.set(k, v) }
export function get(k: string): unknown {
  if (!table.has(k)) throw new Error('registry miss: ' + k)
  return table.get(k)
}
export function has(k: string): boolean { return table.has(k) }
`,
)
fs.writeFileSync(
  path.join(srcDir, 'feat-a.tsx'),
  `import { register } from './reg'
import { useState } from 'react'
function Counter() {
  const [n, setN] = useState(0)
  return <button id="counter" onClick={() => setN(n + 1)}>count={n}</button>
}
register('counter', Counter)
`,
)
fs.writeFileSync(
  path.join(srcDir, 'feat-grammar.ts'),
  `import html from '@shikijs/langs/html'
import { register } from './reg'
register('grammar-html', html)
`,
)
fs.writeFileSync(
  path.join(srcDir, 'boot.tsx'),
  `import { createRoot } from 'react-dom/client'
import { createElement } from 'react'
import { get, has } from './reg'
const Counter = get('counter') as Parameters<typeof createElement>[0]
const grammarOk = has('grammar-html')
createRoot(document.getElementById('root')!).render(
  createElement('div', null,
    createElement(Counter),
    createElement('div', { id: 'grammar' }, grammarOk ? 'grammar-ok' : 'grammar-missing'),
  ),
)
`,
)

/* ---------- rollup system 构建 ---------- */
const bundle = await rollup({
  input: {
    'feat-a': path.join(srcDir, 'feat-a.tsx'),
    'feat-grammar': path.join(srcDir, 'feat-grammar.ts'),
    boot: path.join(srcDir, 'boot.tsx'),
  },
  plugins: [
    nodeResolve({ browser: true }),
    commonjs(),
    replace({
      preventAssignment: true,
      'process.env.NODE_ENV': '"production"',
      'import.meta.env.DEV': 'false',
    }),
    esbuild({ jsx: 'automatic', target: 'es2022', minify: true }),
  ],
  onwarn(warning, warn) {
    if (warning.code === 'MODULE_LEVEL_DIRECTIVE') return
    warn(warning)
  },
})
const { output } = await bundle.write({
  dir: outDir,
  format: 'system',
  entryFileNames: '[name].js',
  chunkFileNames: 'shared-[hash].js',
  preserveEntrySignatures: 'allow-extension',
})
await bundle.close()

const chunkNames = output.filter((o) => o.type === 'chunk').map((o) => o.fileName)
console.log('[spike] chunks:', chunkNames.join(', '))

/* ---------- 装配 ---------- */
const sysDir = path.join(rootDir, 'node_modules', 'systemjs', 'dist')
const loader = fs.readFileSync(path.join(sysDir, 's.min.js'), 'utf8')
const namedRegister = fs.readFileSync(path.join(sysDir, 'extras', 'named-register.min.js'), 'utf8')

function escapeInline(code) {
  // </script 与 <!-- 会提前闭合/干扰 HTML 解析；JS 字符串/正则里 \/ = /、\! = !，语义不变
  return code.replaceAll('</script', '<\\/script').replaceAll('<!--', '<\\!--')
}

function chunkBlock(fileName) {
  let code = fs.readFileSync(path.join(outDir, fileName), 'utf8')
  const idx = code.indexOf('System.register(')
  if (idx === -1) throw new Error(`${fileName}: 不是 system 格式产物`)
  code = `${code.slice(0, idx)}System.register(${JSON.stringify(`nv:${fileName}`)}, ${code.slice(idx + 'System.register('.length)}`
  return `<script>\n${escapeInline(code)}\n</script>`
}

const resolveGlue = `
<script>
(function () {
  var proto = System.constructor.prototype
  var origResolve = proto.resolve
  proto.resolve = function (id, parent) {
    var name = id
    if (name.slice(0, 2) === './') name = name.slice(2)
    if (name.slice(0, 3) !== 'nv:') name = 'nv:' + name
    try {
      return origResolve.call(this, name, parent)
    } catch (e) {
      throw new Error('chunk 未装配: ' + id + '（生成器漏配或文件损坏，请联系发送者重新生成）')
    }
  }
})()
</script>`

function assemble(entries, includeChunks, outFile) {
  const blocks = includeChunks.map(chunkBlock).join('\n')
  const html = `<!doctype html>
<html lang="zh-CN">
<head><meta charset="UTF-8" /><title>spike</title></head>
<body>
<div id="root"></div>
<script>${loader}</script>
<script>${namedRegister}</script>
${resolveGlue}
${blocks}
<script>
Promise.all(${JSON.stringify(entries.filter((e) => e !== 'boot.js'))}.map(function (e) { return System.import('nv:' + e) }))
  .then(function () { return System.import('nv:boot.js') })
  .catch(function (e) {
    document.getElementById('root').innerHTML =
      '<pre id="fatal">FATAL: ' + (e && e.message ? e.message : e) + '</pre>'
  })
</script>
</body>
</html>`
  fs.writeFileSync(outFile, html)
  console.log(`[spike] ${outFile} (${Math.round(html.length / 1024)}KB)`)
}

const entries = ['feat-a.js', 'feat-grammar.js', 'boot.js']
assemble(entries, chunkNames, path.join(htmlDir, 'spike.html'))
assemble(
  entries,
  chunkNames.filter((c) => c !== 'feat-grammar.js'),
  path.join(htmlDir, 'spike-missing.html'),
)
console.log('[spike] done')
