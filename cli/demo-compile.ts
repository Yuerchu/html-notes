import { transform } from 'sucrase'
import { hasIcon, iconParts, iconSuggestion, pascalToKebab } from '@/icons/keyline'
import { UI_WHITELIST_SET } from '@/lib/ui-catalog'
import { UI_CATALOG, UI_EXPORT_TO_SLUG } from '@/lib/ui-catalog.generated'

/**
 * `::demo` / `:::demo` TSX → SystemJS 编译器（CLI 侧专用，纯 JS 零原生二进制）。
 *
 * 两趟 sucrase 流水线：
 * 1. Pass 1（typescript + jsx automatic）：剥离全部 TS 类型、import type，JSX 降级为 react/jsx-runtime
 * 2. 静态门禁 + import 重写：
 *    - `react` → `nv:rt-react.js`
 *    - `react/jsx-runtime` → `nv:rt-jsx.js`
 *    - `@yuerchu/ui`（统一 barrel）按导出名精准拆成 `nv:ui-<slug>.js`（100% 按组件按需装配）
 *    - `@yuerchu/ui/components/<slug>[/<slug>]` 白名单校验 → `nv:ui-<slug>.js`
 *    - `@keyline-icons/react` 从 CLI 侧图标表按用到图标逐个内联为极简 SVG 组件（零全表泄漏）
 *    - 其余任何 import 一律 fail-loud
 * 3. Pass 2（imports）：重写后的 ESM 降级为 CJS，包装进 `System.register("nv:<moduleId>.js", …)`
 *
 * 全程零 eval / new Function，兼容飞书移动端严格 CSP；共享外层单份 React / React Aria / Token。
 */

export const DEMO_MAX_BYTES = 256 * 1024
const DEMO_WARN_BYTES = 64 * 1024

/** 与正文/embed 共用的几何字符白名单 */
const GLYPH_WHITELIST = new Set(['→', '▸', '▼', '✓', '✗', '◆', '●', '◐', '↕', '▲', '↑'])

export interface CompiledDemo {
  compiled: string
  entries: string[]
  components: string[]
  warnings: string[]
}

/** 剥离注释与字符串字面量，供静态标识符安全扫描（避免文案误报） */
function stripCommentsAndStrings(code: string): string {
  return code.replace(
    /\/\*[\s\S]*?\*\/|\/\/[^\n]*|'(?:\\.|[^'\\\n])*'|"(?:\\.|[^"\\\n])*"|`(?:\\.|[^`\\])*`/g,
    ' ',
  )
}

function editDistance(a: string, b: string): number {
  if (Math.abs(a.length - b.length) > 4) return 99
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) {
    const cur = [i]
    for (let j = 1; j <= b.length; j++) {
      cur[j] = Math.min(prev[j]! + 1, cur[j - 1]! + 1, prev[j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1))
    }
    prev = cur
  }
  return prev[b.length]!
}

function suggestExport(name: string): string {
  const low = name.toLowerCase()
  const scored: { name: string; score: number }[] = []
  for (const exp of Object.keys(UI_EXPORT_TO_SLUG)) {
    const eLow = exp.toLowerCase()
    let score = 0
    if (eLow === low) score = 100
    else if (eLow.startsWith(low) || low.startsWith(eLow)) score = 80
    else if (eLow.includes(low) || low.includes(eLow)) score = 60
    else {
      const d = editDistance(low, eLow)
      if (d <= 3) score = 50 - d * 10
    }
    if (score > 0) scored.push({ name: exp, score })
  }
  scored.sort((a, b) => b.score - a.score || a.name.length - b.name.length)
  const hits = scored.slice(0, 5).map((s) => s.name)
  return hits.length > 0
    ? `相近的导出: ${hits.join(', ')}（用 \`cli.mjs ui <关键词>\` 查完整白名单）`
    : '用 `cli.mjs ui <关键词>` 查看支持的 @yuerchu/ui 组件与导出名'
}

function suggestSlug(slug: string): string {
  const low = slug.toLowerCase()
  const hits = Object.keys(UI_CATALOG)
    .filter((s) => s.includes(low) || low.includes(s) || editDistance(low, s) <= 3)
    .slice(0, 5)
  return hits.length > 0 ? `相近的组件: ${hits.join(', ')}` : '用 `cli.mjs ui` 查看全部白名单组件'
}

/** 把 SVG 属性串（如 stroke="currentColor" stroke-width="2"）转为 React JSX props 对象字面量 */
function svgAttrsToProps(attrStr: string): Record<string, string> {
  const out: Record<string, string> = {}
  for (const m of attrStr.matchAll(/([a-zA-Z-]+)="([^"]*)"/g)) {
    const key = m[1]!.replace(/-([a-z])/g, (_, ch: string) => ch.toUpperCase())
    out[key] = m[2]!
  }
  return out
}

/** 解析 `{ A, B as C, }` 的具名导入列表 */
function parseNamedList(raw: string): Array<{ imported: string; local: string }> {
  const items: Array<{ imported: string; local: string }> = []
  for (const part of raw.split(',')) {
    const trimmed = part.trim()
    if (trimmed === '') continue
    const asMatch = /^([A-Za-z_$][\w$]*)\s+as\s+([A-Za-z_$][\w$]*)$/.exec(trimmed)
    if (asMatch) items.push({ imported: asMatch[1]!, local: asMatch[2]! })
    else if (/^[A-Za-z_$][\w$]*$/.test(trimmed)) items.push({ imported: trimmed, local: trimmed })
    else throw new Error(`无法解析 import 具名项「${trimmed}」`)
  }
  return items
}

/**
 * 静态安全门禁（运行在 Pass 1 的纯 JS 代码上）：
 * - 零外部请求（禁 fetch / XHR / WebSocket / EventSource / sendBeacon / 外部 URL）
 * - 零动态求值（禁 eval / new Function / Function() / 动态 import() / 裸 require()）
 * - 飞书无 allow-same-origin 沙箱兼容（禁 localStorage / sessionStorage / indexedDB / document.cookie）
 */
const FORBIDDEN_CODE_RULES: Array<{ re: RegExp; msg: string }> = [
  { re: /\bnew\s+Function\s*\(|(?<![\w.$])(?:Function|eval)\s*\(/, msg: '禁止使用 eval / Function 动态求值（严格 CSP 下会报错）' },
  { re: /(?<![\w.$])import\s*\(/, msg: '禁止动态 import()（演示依赖必须在文件顶部静态声明）' },
  { re: /(?<![\w.$])require\s*\(/, msg: '禁止直接调用 require()（请使用标准 ESM import）' },
  { re: /(?<![\w.$])(?:fetch|XMLHttpRequest|WebSocket|EventSource)\b|navigator\s*\.\s*sendBeacon\b/, msg: '禁止发起网络请求（fetch / XHR / WebSocket / sendBeacon）——单文件产物必须零外部请求' },
  { re: /\b(?:localStorage|sessionStorage|indexedDB)\b|document\s*\.\s*cookie\b/, msg: '禁止访问 localStorage / sessionStorage / indexedDB / cookie——飞书等沙箱环境会抛 SecurityError，请用 React useState 保存状态' },
  { re: /window\s*\.\s*open\s*\(/, msg: '禁止调用 window.open()——沙箱环境会拦截弹窗' },
  { re: /\b(?:alert|confirm|prompt)\s*\(/, msg: '禁止调用 alert / confirm / prompt——请改用 @yuerchu/ui 的 Dialog 或 toast' },
]

/** 外部资源 URL 检查（<img>/<video>/<audio>/CSS url()） */
const EXTERNAL_ASSET_RE = /(?:src|poster)\s*:\s*['"](?:https?:|\/\/)|url\(\s*['"]?(?:https?:|\/\/)/i

/**
 * 轻量 JSX prop 提示门禁（基于 UI_CATALOG，非阻塞 warning 为主，明显非法字面量枚举给出清晰提示）：
 * - `<Button onClick={...}>` → 提示改用 `onPress`
 * - `<Comp variant="bogus">` → 校验字面量是否在 UI_CATALOG 的 values 白名单中
 */
function checkJsxPropHints(tsx: string, importedUi: Map<string, { slug: string; exportName: string }>, warnings: string[]): void {
  const tagRe = /<([A-Z][A-Za-z0-9]*)\b([^>]*?)\/?\s*>/g
  for (const m of tsx.matchAll(tagRe)) {
    const localName = m[1]!
    const attrText = m[2] ?? ''
    const info = importedUi.get(localName)
    if (!info) continue
    const comp = UI_CATALOG[info.slug]
    const exp = comp?.exports.find((e) => e.name === info.exportName)
    if (!exp) continue

    // React Aria 按钮类用 onPress 而非 onClick
    if ((info.slug === 'button' || info.slug === 'confirm-button' || info.slug === 'toggle-button') && /\bonClick\s*=/.test(attrText)) {
      warnings.push(`<${localName} onClick=…> 建议改用 onPress（@yuerchu/ui 基于 React Aria，onPress 统一处理点击、键盘回车与触屏）`)
    }

    // 校验字面量字符串属性（如 variant="xxx" / tone="xxx" / size="xxx"）
    for (const pm of attrText.matchAll(/\b([a-zA-Z][a-zA-Z0-9-]*)\s*=\s*"([^"]+)"/g)) {
      const propName = pm[1]!
      const propVal = pm[2]!
      const propMeta = exp.props.find((p) => p.name === propName)
      if (propMeta?.values && !propMeta.values.includes(propVal)) {
        warnings.push(
          `<${localName} ${propName}="${propVal}"> 不在组件声明的合法值内（支持: ${propMeta.values.join(' | ')}）`,
        )
      }
    }
  }
}

/**
 * 匹配标准顶层 ESM import 语句（Pass 1 之后已剥离全部 import type，且不跨字符串字面量）。
 * 支持：
 * - `import Default from "mod"`
 * - `import { A, B as C } from "mod"`
 * - `import Default, { A } from "mod"`
 * - `import * as NS from "mod"`
 * - `import "mod"`（side-effect，用于显式拦截）
 */
const IMPORT_STMT_RE =
  /(?<=^|[;\n])[ \t]*import\s+(?:(?<clause>(?:\*\s+as\s+[A-Za-z_$][\w$]*|\{[\s\S]*?\}|[A-Za-z_$][\w$]*(?:\s*,\s*(?:\{[\s\S]*?\}|\*\s+as\s+[A-Za-z_$][\w$]*))?))\s+from\s+)?['"](?<spec>[^'"]+)['"]\s*;?/g

export function compileDemoTsx(tsx: string, moduleId: string): CompiledDemo {
  const warnings: string[] = []
  const bytes = new TextEncoder().encode(tsx).length
  if (bytes > DEMO_MAX_BYTES) {
    throw new Error(`源码有 ${Math.round(bytes / 1024)}KB，超过上限 ${DEMO_MAX_BYTES / 1024}KB——请精简演示代码`)
  }
  if (bytes > DEMO_WARN_BYTES) {
    warnings.push(`源码有 ${Math.round(bytes / 1024)}KB，偏大（建议精简或拆分数据）`)
  }

  // 1. emoji 门禁（与正文/embed 一致；图标请直接 import @keyline-icons/react）
  const lines = tsx.split('\n')
  const emojiHits: string[] = []
  lines.forEach((line, i) => {
    const found = [...line.matchAll(/\p{Extended_Pictographic}/gu)]
      .map((m) => m[0]!)
      .filter((c) => !GLYPH_WHITELIST.has(c))
    if (found.length > 0) emojiHits.push(`第 ${i + 1} 行 ${[...new Set(found)].join(' ')}`)
  })
  if (emojiHits.length > 0) {
    throw new Error(
      `演示源码含 emoji（规范禁止，请改用 @keyline-icons/react 图标）：${emojiHits.slice(0, 5).join('；')}${emojiHits.length > 5 ? ' …' : ''}`,
    )
  }

  // 2. Pass 1: TS + JSX → 纯 ESM JS
  let pass1: string
  try {
    pass1 = transform(tsx, {
      transforms: ['typescript', 'jsx'],
      jsxRuntime: 'automatic',
      production: true,
    }).code
  } catch (e) {
    throw new Error(`TSX 语法错误：${e instanceof Error ? e.message : String(e)}`)
  }

  // 3. 静态安全与沙箱门禁
  const stripped = stripCommentsAndStrings(pass1)
  for (const rule of FORBIDDEN_CODE_RULES) {
    if (rule.re.test(stripped)) throw new Error(rule.msg)
  }
  if (EXTERNAL_ASSET_RE.test(pass1)) {
    throw new Error('检测到外部图片/媒体/样式 URL（http/https）——单文件产物必须零外部请求，请改用内联 SVG 或 data: URI')
  }
  if (!/\bexport\s+default\b/.test(stripped)) {
    throw new Error('缺少默认导出——演示文件必须包含 `export default function Demo() { … }`')
  }

  // 4. 解析并重写所有 import 语句（白名单门禁 + @yuerchu/ui barrel 拆解 + @keyline-icons/react 逐个内联）
  const entries = new Set<string>()
  const components = new Set<string>()
  const systemDeps = new Set<string>()
  const importedUi = new Map<string, { slug: string; exportName: string }>()
  let usesInlineIcons = false
  const iconDefs: string[] = []

  const rewritten = pass1.replace(IMPORT_STMT_RE, (_full, _c, _s, _offset, _str, groups) => {
    const clause = (groups?.clause as string | undefined)?.trim()
    const spec = (groups?.spec as string | undefined) ?? ''

    if (!clause) {
      throw new Error(`不支持副作用导入 \`import "${spec}"\`——组件样式由 html-notes 按装配自动注入，无需手动引入 CSS`)
    }

    if (spec === 'react') {
      entries.add('rt-react')
      systemDeps.add('nv:rt-react.js')
      return `import ${clause} from "nv:rt-react.js";`
    }
    if (spec === 'react/jsx-runtime') {
      entries.add('rt-jsx')
      systemDeps.add('nv:rt-jsx.js')
      return `import ${clause} from "nv:rt-jsx.js";`
    }

    // 统一 barrel：import { Card, Button, ListBoxItem } from '@yuerchu/ui'
    if (spec === '@yuerchu/ui') {
      if (!clause.startsWith('{') || !clause.endsWith('}')) {
        throw new Error(`\`@yuerchu/ui\` 只支持具名导入（如 \`import { Card, Button } from '@yuerchu/ui'\`），实际「${clause}」`)
      }
      const named = parseNamedList(clause.slice(1, -1))
      const bySlug = new Map<string, Array<{ imported: string; local: string }>>()
      for (const item of named) {
        const slug = UI_EXPORT_TO_SLUG[item.imported]
        if (slug === undefined) {
          throw new Error(`\`@yuerchu/ui\` 白名单中不存在导出「${item.imported}」。${suggestExport(item.imported)}`)
        }
        let list = bySlug.get(slug)
        if (!list) {
          list = []
          bySlug.set(slug, list)
        }
        list.push(item)
        importedUi.set(item.local, { slug, exportName: item.imported })
      }
      const stmts: string[] = []
      for (const [slug, items] of bySlug) {
        const entry = `ui-${slug}`
        const dep = `nv:${entry}.js`
        entries.add(entry)
        components.add(slug)
        systemDeps.add(dep)
        const specifiers = items.map((i) => (i.imported === i.local ? i.imported : `${i.imported} as ${i.local}`)).join(', ')
        stmts.push(`import { ${specifiers} } from "${dep}";`)
      }
      return stmts.join('\n')
    }

    // 深路径：@yuerchu/ui/components/<slug> 或 @yuerchu/ui/components/<slug>/<slug>
    const deepMatch = /^@yuerchu\/ui\/components\/([a-z0-9-]+)(?:\/([a-z0-9-]+))?$/.exec(spec)
    if (deepMatch) {
      const slug = deepMatch[1]!
      if (deepMatch[2] !== undefined && deepMatch[2] !== slug) {
        throw new Error(`组件导入路径「${spec}」不受支持，请改用 \`import { … } from '@yuerchu/ui'\``)
      }
      if (!UI_WHITELIST_SET.has(slug)) {
        throw new Error(`组件「${slug}」不在 html-notes 白名单内。${suggestSlug(slug)}`)
      }
      const entry = `ui-${slug}`
      const dep = `nv:${entry}.js`
      entries.add(entry)
      components.add(slug)
      systemDeps.add(dep)
      if (clause.startsWith('{') && clause.endsWith('}')) {
        for (const item of parseNamedList(clause.slice(1, -1))) {
          importedUi.set(item.local, { slug, exportName: item.imported })
        }
      }
      return `import ${clause} from "${dep}";`
    }

    // 图标：@keyline-icons/react（从 CLI 已有 1000 图标表按需逐个内联为 SVG 组件，零全表泄漏）
    if (spec === '@keyline-icons/react') {
      if (!clause.startsWith('{') || !clause.endsWith('}')) {
        throw new Error(`\`@keyline-icons/react\` 只支持具名导入（如 \`import { ChevronUp, RotateCcw } from '@keyline-icons/react'\`）`)
      }
      const named = parseNamedList(clause.slice(1, -1))
      usesInlineIcons = true
      entries.add('rt-react')
      systemDeps.add('nv:rt-react.js')
      for (const item of named) {
        const kebab = pascalToKebab(item.imported)
        if (!hasIcon(kebab)) {
          throw new Error(`\`@keyline-icons/react\` 不存在图标「${item.imported}」（对应 kebab 名「${kebab}」）。${iconSuggestion(kebab)}`)
        }
        const { attrs, inner } = iconParts(kebab)
        const baseProps = JSON.stringify(svgAttrsToProps(attrs))
        const innerJson = JSON.stringify(inner)
        iconDefs.push(
          `function ${item.local}(__p){` +
            `var __s=__p&&__p.size!=null?__p.size:16;` +
            `var __r=Object.assign({xmlns:"http://www.w3.org/2000/svg",viewBox:"0 0 24 24",width:__s,height:__s,"aria-hidden":true,focusable:false},${baseProps},__p);` +
            `delete __r.size;` +
            `__r.dangerouslySetInnerHTML={__html:${innerJson}};` +
            `return __nvReact.createElement("svg",__r);` +
            `}`,
        )
      }
      return ''
    }

    throw new Error(
      `不允许导入「${spec}」——::demo 仅允许导入 react、@yuerchu/ui（白名单组件）与 @keyline-icons/react（用 \`cli.mjs ui\` 查看可用组件）`,
    )
  })

  // 5. 基于 UI_CATALOG 的轻量 JSX prop 提示
  checkJsxPropHints(tsx, importedUi, warnings)

  // 6. Pass 2: 重写后的 ESM → CJS
  const withIconPrelude = usesInlineIcons
    ? `import * as __nvReact from "nv:rt-react.js";\n${iconDefs.join('\n')}\n${rewritten}`
    : rewritten

  let pass2: string
  try {
    pass2 = transform(withIconPrelude, {
      transforms: ['imports'],
      production: true,
    }).code
  } catch (e) {
    throw new Error(`模块编译失败：${e instanceof Error ? e.message : String(e)}`)
  }

  // 7. 门禁复核：Pass 2 产出的全部 require(...) 必须都在已声明的 systemDeps 中，防止任何漏重写的 import 逃逸到运行期
  for (const rm of pass2.matchAll(/\brequire\(\s*['"]([^'"]+)['"]\s*\)/g)) {
    const dep = rm[1]!
    if (!systemDeps.has(dep)) {
      throw new Error(`存在未识别或未声明的导入「${dep}」——请检查 import 语句语法`)
    }
  }

  // 8. 包装为命名 System.register("nv:<moduleId>.js", deps, …)
  const deps = [...systemDeps].sort()
  const setters = deps.map((d) => `function(m){_m[${JSON.stringify(d)}]=m}`).join(',')
  const compiled =
    `System.register(${JSON.stringify(`nv:${moduleId}.js`)},${JSON.stringify(deps)},function(_export){` +
    `var _m={};` +
    `function require(id){var m=_m[id];if(!m)throw new Error("demo 未声明依赖: "+id);return Object.assign({__esModule:true},m)}` +
    `return{setters:[${setters}],execute:function(){var exports={};\n${pass2}\n_export("default",exports.default)}}});`

  return {
    compiled,
    entries: [...entries].sort(),
    components: [...components].sort(),
    warnings,
  }
}
