import {
  markdownGfmOptions,
  remarkBr,
  remarkCjkFriendly,
  remarkCjkFriendlyGfmStrikethrough,
  remarkGfm,
} from '@yuerchu/ui/lib/markdown-plugins'
import remarkDirective from 'remark-directive'
import remarkMath from 'remark-math'
import remarkParse from 'remark-parse'
import { unified } from 'unified'
import YAML from 'yaml'
import { mapForm } from '@/form/map-form'
import { PLAIN, resolveLanguage } from '@/highlight/languages'
import { registerDirectiveMapper } from '@/lib/registry'
import {
  DOC_KINDS,
  emptyPrerender,
  NOTE_AREAS,
  type DocKind,
  type NoteArea,
  type NotesFrontmatter,
  type Prerender,
} from '@/runtime/directives'
import { mapDemo } from '@/runtime/map-demo'
import { mapEmbed, mapWebpage } from '@/runtime/map-embed'
import { mapDiff, mapDl, mapFaq, mapJson, mapStats, mapTimeline } from '@/runtime/map-prose'
import { collectDirectiveErrors, type PrerenderRenderers } from '@/runtime/mapper'

// CLI 不 import React entry（dir-form / dir-embed / dir-demo / dir-diff…），在此向共享 mapper 注册校验钩子
registerDirectiveMapper('form', (node, ctx) => mapForm(node, ctx.errors, ctx.warnings))
registerDirectiveMapper('embed', (node, ctx) =>
  mapEmbed(node, node.type === 'leafDirective' ? ctx.mdText(node) : undefined, ctx.opts, ctx.errors, ctx.warnings),
)
registerDirectiveMapper('webpage', (node, ctx) => mapWebpage(node, ctx.mdText(node), ctx.errors, ctx.warnings))
registerDirectiveMapper('demo', (node, ctx) =>
  mapDemo(node, node.type === 'leafDirective' ? ctx.mdText(node) : undefined, ctx.opts, ctx.errors, ctx.warnings),
)
registerDirectiveMapper('diff', (node, ctx) => mapDiff(node, ctx.errors))
registerDirectiveMapper('json', (node, ctx) => mapJson(node, ctx.errors))
registerDirectiveMapper('stats', (node, ctx) => mapStats(node, ctx.errors))
registerDirectiveMapper('dl', (node, ctx) => mapDl(node, ctx.errors))
registerDirectiveMapper('timeline', (node, ctx) => mapTimeline(node, ctx.errors))
registerDirectiveMapper('faq', (node, ctx) => mapFaq(node, ctx.errors))

/**
 * notes 模式的生成前门禁（CLI 侧第一道，浏览器 runtime 是兜底）。
 * directive 校验直接复用 runtime 的 collectDirectiveErrors——同一份代码，口径零漂移。
 * 0.4.0：解析链永远带 remark-math（无公式文档与去掉扩展后同一棵树）；mapper 顺带
 * 预渲染填表（公式/Mermaid/图片）；本文件另加锚点门禁与代码块 meta/注记门禁。
 */

/** feature 推导的原料：文档实际用到了什么（校验通过才有意义）。 */
export interface MdFeatures {
  directives: Set<string>
  hasTable: boolean
  hasCode: boolean
  /** 有图片节点 → entry dir-image（按需装配 ImageViewer 灯箱） */
  hasImage: boolean
  /** 已 resolveLanguage 归一的 grammar id 集合 */
  languages: Set<string>
  /** :::form 实际用到的字段 kind 集合（mapForm 校验通过后写入 hProperties.kinds） */
  formKinds: Set<string>
  /** 有 inlineMath/math 节点 → entry dir-math */
  hasMath: boolean
  /** 有 mermaid fence（mapper 已改型为 type=mermaid，不触发 hasCode）→ entry dir-mermaid */
  hasMermaid: boolean
  /** 顶层 # / ## 标题数（目录装配阈值） */
  h2Count: number
  /** 内嵌页面（0.7.0）：进 AI-READABLE 的「Embedded pages」节 */
  embeds: { title: string; src?: string; summary?: string; html?: string }[]
  /** React 组件交互演示（0.10.0）：进 AI-READABLE 与按需 entries */
  demos: { title: string; src?: string; summary?: string; moduleId: string }[]
  /** `::demo` / `:::demo` 静态分析出的依赖 entries（rt-react / rt-jsx / ui-*） */
  demoEntries: Set<string>
}

export interface AnalyzeOptions {
  lineOffset?: number
  prerender: Prerender
  /** CLI 传；缺省只查表（单测/只读场景） */
  render?: PrerenderRenderers
}

export interface NotesValidation {
  errors: string[]
  warnings: string[]
  frontmatter: NotesFrontmatter | null
  markdown: string
  features: MdFeatures
  prerender: Prerender
}

const KEBAB_RE = /^[a-z0-9]+(-[a-z0-9]+)*$/
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/
/** 允许的几何字符（须知规范）——它们不在 Extended_Pictographic 内，仅防御性排除 */
const GLYPH_WHITELIST = new Set(['→', '▸', '▼', '✓', '✗', '◆', '●', '◐', '↕', '▲', '↑'])
/**
 * 常见 emoji → 同义的 keyline 图标名。0.5.0 起正文有了 `:icon[…]`，emoji 门禁不再只是
 * 「禁止」，而是给出可直接替换的写法（多数 emoji 是 AI 从别处规范文档抄来的）。
 */
const EMOJI_ICON_HINT: Record<string, string> = {
  '✅': 'circle-check',
  '☑': 'circle-check',
  '❌': 'circle-x',
  '⚠': 'triangle-alert',
  '❗': 'circle-alert',
  '❓': 'circle-question',
  '🔴': 'circle-full',
  '🟠': 'circle-full',
  '🟡': 'circle-full',
  '🟢': 'circle-full',
  '🔵': 'circle-full',
  '🚀': 'rocket',
  '💡': 'lightbulb',
  '🔥': 'flame',
  '📝': 'file-text',
  '📦': 'package',
  '🔒': 'lock',
  '🐛': 'bug',
  '⏱': 'clock',
  '⏳': 'hourglass',
  '🔧': 'wrench',
  '⚡': 'zap',
  '⭐': 'star',
  '👍': 'thumbs-up',
  '🎯': 'gauge',
  '📊': 'chart-bar',
  '🔗': 'link',
  '👀': 'eye',
}
/** 代码块 meta 里的行高亮 {1,3-5} */
const META_RANGE_RE = /^\d+(-\d+)?(,\d+(-\d+)?)*$/
/** shiki 注记 [!code xxx]（@shikijs/transformers notation 族） */
const NOTATION_TOKEN_RE = /^(\+\+|--|highlight|focus|error|warning|word:[^\s:]+)(:\d+)?$/
const NOTATION_SUPPORTED = '++ -- highlight focus error warning word:xxx（可加 :N 指定行数）'

interface MdNode {
  type: string
  value?: string
  lang?: string | null
  meta?: string | null
  url?: string
  depth?: number
  identifier?: string
  position?: { start: { line: number } }
  data?: { hName?: string; hProperties?: Record<string, unknown> }
  children?: MdNode[]
}

function validateFrontmatter(raw: unknown, errors: string[]): NotesFrontmatter | null {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
    errors.push('frontmatter 必须是 YAML 映射')
    return null
  }
  const fm = raw as Record<string, unknown>
  const str = (k: string): string | undefined => (typeof fm[k] === 'string' ? (fm[k] as string) : undefined)

  // kind 与 type（0.6.0）：type 只表示须知领域；省略 kind 时按旧写法推断
  const rawKind = str('kind')
  const rawType = str('type')
  const isArea = (v: string | undefined): v is NoteArea => (NOTE_AREAS as readonly string[]).includes(v ?? '')
  let kind: DocKind | undefined
  if (rawKind !== undefined) {
    if ((DOC_KINDS as readonly string[]).includes(rawKind)) kind = rawKind as DocKind
    else errors.push(`frontmatter.kind 必须是 ${DOC_KINDS.join(' | ')}，实际「${rawKind}」`)
  } else if (fm['kind'] !== undefined) {
    errors.push(`frontmatter.kind 必须是字符串，实际「${String(fm['kind'])}」`)
  } else {
    kind = isArea(rawType) ? 'notice' : 'doc'
  }
  if (fm['type'] !== undefined && !isArea(rawType) && rawType !== 'doc') {
    errors.push(`frontmatter.type 是须知领域，必须是 ${NOTE_AREAS.join(' | ')}，实际「${String(fm['type'])}」`)
  } else if (kind === 'notice' && !isArea(rawType)) {
    errors.push(`kind: notice（须知）必须写 type 领域：${NOTE_AREAS.join(' | ')}`)
  } else if (kind !== undefined && kind !== 'notice' && isArea(rawType)) {
    errors.push(`type: ${rawType} 是须知领域，只用于 kind: notice；kind: ${kind} 请删掉 type`)
  }
  if (str('title') === undefined) errors.push('frontmatter.title 缺失或非字符串')
  const topic = str('topic')
  if (topic === undefined) errors.push('frontmatter.topic 缺失或非字符串')
  else if (!KEBAB_RE.test(topic)) errors.push(`frontmatter.topic 必须是 kebab-case，实际「${topic}」`)
  const date = fm['date'] instanceof Date
    ? (fm['date'] as Date).toISOString().slice(0, 10)
    : str('date')
  if (date === undefined || !DATE_RE.test(date)) {
    errors.push(`frontmatter.date 必须是 YYYY-MM-DD，实际「${String(fm['date'])}」`)
  }
  if (str('summary') === undefined) errors.push('frontmatter.summary 缺失或非字符串')
  const mr = fm['mr'] !== undefined ? String(fm['mr']) : undefined
  const commit = fm['commit'] !== undefined ? String(fm['commit']) : undefined
  if (kind === 'notice' && mr === undefined && commit === undefined) {
    errors.push('kind: notice（须知）须提供 mr 或 commit 至少其一；其他类别（doc / explainer / plan / review）可省略')
  }
  for (const k of ['changes', 'steps'] as const) {
    if (fm[k] !== undefined && !(Array.isArray(fm[k]) && (fm[k] as unknown[]).every((v) => typeof v === 'string'))) {
      errors.push(`frontmatter.${k} 必须是字符串数组`)
    }
  }
  if (errors.length > 0) return null
  return {
    kind: kind!,
    ...(kind === 'notice' && isArea(rawType) ? { type: rawType } : {}),
    title: str('title')!,
    topic: topic!,
    date: date!,
    mr,
    commit,
    summary: str('summary')!,
    changes: fm['changes'] as string[] | undefined,
    steps: fm['steps'] as string[] | undefined,
  }
}

function walkMd(node: MdNode, visit: (n: MdNode) => void): void {
  visit(node)
  node.children?.forEach((c) => walkMd(c, visit))
}

export function emptyFeatures(): MdFeatures {
  return {
    directives: new Set(),
    hasTable: false,
    hasCode: false,
    hasImage: false,
    languages: new Set(),
    formKinds: new Set(),
    hasMath: false,
    hasMermaid: false,
    h2Count: 0,
    embeds: [],
    demos: [],
    demoEntries: new Set(),
  }
}

/** 代码块 meta 的 {1,3-5} 与代码内 [!code …] 注记：语法错在生成期拦住 */
function checkCodeAnnotations(n: MdNode, at: string, errors: string[]): void {
  const lineCount = (n.value ?? '').split('\n').length
  for (const m of (n.meta ?? '').matchAll(/\{([^}]*)\}/g)) {
    const spec = m[1]!.replace(/\s+/g, '')
    let ok = META_RANGE_RE.test(spec)
    if (ok) {
      for (const part of spec.split(',')) {
        const [a, b = a] = part.split('-').map((x) => Number.parseInt(x, 10)) as [number, number?]
        if (a < 1 || a > (b ?? a) || (b ?? a) > lineCount) ok = false
      }
    }
    if (!ok) {
      errors.push(
        `${at}代码块行高亮 {${m[1]}} 语法错误——格式 {1,3-5}，行号 1-based、起 ≤ 止、不超过 ${lineCount} 行`,
      )
    }
  }
  for (const m of (n.value ?? '').matchAll(/\[!code\s+([^\]]+)\]/g)) {
    const token = m[1]!.trim()
    if (!NOTATION_TOKEN_RE.test(token)) {
      errors.push(`${at}代码块注记「[!code ${token}]」不支持。支持: ${NOTATION_SUPPORTED}`)
    }
  }
}

/** 站内锚点门禁：[x](#id) 必须命中 mapper 写入的标题 id 或脚注 id */
function collectAnchorErrors(tree: MdNode, lineOffset: number): string[] {
  const ids = new Set<string>()
  const links: MdNode[] = []
  walkMd(tree, (n) => {
    if (n.type === 'heading' && typeof n.data?.hProperties?.['id'] === 'string') {
      ids.add(n.data.hProperties['id'] as string)
    }
    if (n.type === 'footnoteDefinition' && n.identifier) {
      ids.add(`fn-${n.identifier.toLowerCase()}`)
      ids.add(`fnref-${n.identifier.toLowerCase()}`)
    }
    if (n.type === 'link' && n.url?.startsWith('#')) links.push(n)
  })
  const errors: string[] = []
  for (const n of links) {
    const line = n.position ? n.position.start.line + lineOffset : undefined
    const at = line !== undefined ? `第 ${line} 行: ` : ''
    let id = n.url!.slice(1)
    try {
      id = decodeURIComponent(id)
    } catch {
      // 保持原样比对
    }
    if (id === '') {
      errors.push(`${at}站内链接「#」缺锚点——写成 [文字](#标题slug)`)
    } else if (!ids.has(id)) {
      const hint = [...ids].slice(0, 10).join(', ')
      errors.push(`${at}站内链接「#${id}」未命中任何标题或脚注。可用锚点: ${hint || '（无）'}${ids.size > 10 ? ' …' : ''}`)
    }
  }
  return errors
}

/**
 * 解析并校验一段 markdown 正文（不含 frontmatter），同时收集 feature。
 * notes 主体与 report 的 markdown section 共用（后者由 features.ts 递归调用）。
 */
export function analyzeMarkdown(
  markdown: string,
  opts: AnalyzeOptions,
): { errors: string[]; warnings: string[]; features: MdFeatures } {
  const lineOffset = opts.lineOffset ?? 0
  const errors: string[] = []
  const warnings: string[] = []
  const features = emptyFeatures()

  const tree = unified()
    .use(remarkParse)
    .use(remarkGfm, markdownGfmOptions)
    .use(remarkCjkFriendly)
    .use(remarkCjkFriendlyGfmStrikethrough, markdownGfmOptions)
    .use(remarkDirective)
    .use(remarkMath)
    .parse(markdown) as unknown as MdNode

  // 与浏览器共用白名单 <br> 转换：纯 <br>/<br/> 变为 break，其余原始 HTML 保留为 html 供下方告警
  remarkBr()(tree)

  // directive 校验 + 预渲染填表（与浏览器 runtime 共用；行号换算回原文件）
  const remapLine = (msg: string): string =>
    msg.replace(/^第 (\d+) 行/, (_, n: string) => `第 ${Number.parseInt(n, 10) + lineOffset} 行`)
  const mapperWarnings: string[] = []
  for (const err of collectDirectiveErrors(tree, mapperWarnings, { prerender: opts.prerender, render: opts.render })) {
    errors.push(remapLine(err))
  }
  warnings.push(...mapperWarnings.map(remapLine))
  errors.push(...collectAnchorErrors(tree, lineOffset))

  walkMd(tree, (n) => {
    const line = n.position ? n.position.start.line + lineOffset : undefined
    const at = line !== undefined ? `第 ${line} 行: ` : ''
    if (n.type === 'containerDirective' || n.type === 'leafDirective' || n.type === 'textDirective') {
      features.directives.add((n as MdNode & { name: string }).name)
    }
    if (n.type === 'table') features.hasTable = true
    if (n.type === 'image') features.hasImage = true
    if (n.type === 'heading' && (n.depth ?? 0) <= 2) features.h2Count += 1
    if (n.type === 'inlineMath' || n.type === 'math') features.hasMath = true
    if (n.type === 'mermaid') features.hasMermaid = true
    if (n.data?.hName === 'x-embed') {
      const p = n.data.hProperties ?? {}
      features.embeds.push({
        title: typeof p['title'] === 'string' ? p['title'] : '内嵌页面',
        src: typeof p['src'] === 'string' ? p['src'] : undefined,
        summary: typeof p['summary'] === 'string' ? p['summary'] : undefined,
        html: typeof p['html'] === 'string' ? p['html'] : undefined,
      })
    }
    if (n.data?.hName === 'x-demo') {
      const p = n.data.hProperties ?? {}
      const moduleId = typeof p['moduleId'] === 'string' ? p['moduleId'] : ''
      const src = typeof p['src'] === 'string' ? p['src'] : undefined
      features.demos.push({
        title: typeof p['title'] === 'string' ? p['title'] : '交互组件演示',
        src,
        summary: typeof p['summary'] === 'string' ? p['summary'] : undefined,
        moduleId,
      })
      const demoFile = src !== undefined ? opts.prerender.demos[src] : opts.prerender.demos[`__inline__:${moduleId}`]
      if (demoFile) {
        for (const e of demoFile.entries) features.demoEntries.add(e)
      }
    }
    // mapForm（collectDirectiveErrors 内）先跑，通过才写 kinds；失败时 errors 非空、装配不会发生
    if (n.data?.hName === 'x-form' && typeof n.data.hProperties?.['kinds'] === 'string') {
      for (const kind of (n.data.hProperties['kinds'] as string).split(',')) {
        if (kind !== '') features.formKinds.add(kind)
      }
    }
    // 除白名单 <br> 外的原始 HTML 不会被 react-markdown 渲染，提前告警避免静默吐源码
    if (n.type === 'html' && n.value) {
      const sample = n.value.trim().replace(/\s+/g, ' ').slice(0, 60)
      warnings.push(`${at}原始 HTML「${sample}」不会被渲染（仅白名单支持 <br> 换行；交互 HTML 请改用 :::embed）`)
    }
    // 未闭合容器的典型症状：`:::` 残留为字面文本
    if ((n.type === 'text' || n.type === 'paragraph') && n.value?.includes(':::')) {
      errors.push(
        `${at}发现字面 「:::」 残留——容器未正确闭合或冒号层级错误（嵌套时外层容器的冒号数必须多于内层，如 ::::tabs 内嵌 :::tab）`,
      )
    }
    if (n.type === 'code' || n.type === 'codeBlock') {
      features.hasCode = true
      const resolved = resolveLanguage(n.lang ?? null)
      if (resolved !== PLAIN) features.languages.add(resolved)
      if (n.lang) {
        const lang = n.lang.toLowerCase()
        // mermaid 走预渲染；仍是 code 类型说明 mapper 已报错，别再叠一条高亮警告
        if (resolved === PLAIN && !['text', 'txt', 'plaintext', 'plain', 'mermaid'].includes(lang)) {
          warnings.push(`${at}代码块语言「${n.lang}」不在高亮白名单内，将按纯文本渲染`)
        }
      }
      checkCodeAnnotations(n, at, errors)
    }
  })

  return { errors, warnings, features }
}

export function validateNotesSource(source: string, opts: { render?: PrerenderRenderers } = {}): NotesValidation {
  const errors: string[] = []
  const warnings: string[] = []
  const prerender = emptyPrerender()

  const fmMatch = source.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n/)
  if (!fmMatch) {
    return {
      errors: ['文件开头缺少 frontmatter（--- 包裹的 YAML 块）'],
      warnings,
      frontmatter: null,
      markdown: source,
      features: emptyFeatures(),
      prerender,
    }
  }
  let fmRaw: unknown
  try {
    fmRaw = YAML.parse(fmMatch[1]!)
  } catch (e) {
    return {
      errors: [`frontmatter YAML 解析失败: ${e instanceof Error ? e.message : String(e)}`],
      warnings,
      frontmatter: null,
      markdown: source,
      features: emptyFeatures(),
      prerender,
    }
  }
  const frontmatter = validateFrontmatter(fmRaw, errors)
  const markdown = source.slice(fmMatch[0].length)
  const fmLineOffset = fmMatch[0].split('\n').length - 1

  // emoji 检查（几何字符白名单外的 pictographic 码位一律报错）
  const emojis = [...markdown.matchAll(/\p{Extended_Pictographic}/gu)]
    .map((m) => m[0])
    .filter((ch) => !GLYPH_WHITELIST.has(ch))
  if (emojis.length > 0) {
    const found = [...new Set(emojis)]
    const hints = found
      .filter((ch) => EMOJI_ICON_HINT[ch] !== undefined)
      .map((ch) => `${ch} → :icon[${EMOJI_ICON_HINT[ch]}]`)
    errors.push(
      `正文含 emoji（规范禁止，改用 :icon[名字] 行内图标）: ${found.join(' ')}` +
        (hints.length > 0 ? `；建议替换: ${hints.join('，')}` : '') +
        '。图标名用 `cli.mjs icons <关键词>` 搜索',
    )
  }

  const analyzed = analyzeMarkdown(markdown, { lineOffset: fmLineOffset, prerender, render: opts.render })
  errors.push(...analyzed.errors)
  warnings.push(...analyzed.warnings)

  return { errors, warnings, frontmatter, markdown, features: analyzed.features, prerender }
}
