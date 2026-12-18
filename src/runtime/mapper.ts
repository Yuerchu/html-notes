import { PLAIN, resolveLanguage } from '@/highlight/languages'
import { getDirectiveMapper, hasComponent, hasFormControl } from '@/lib/registry'
import { DIRECTIVES, emptyPrerender, getDirective, type DirectiveKind, type EmbedFile, type Prerender } from './directives'
import type { DemoCompiledResult } from './map-demo'
import {
  ASSET_WARN_BYTES,
  codePrerenderKey,
  contentKey,
  MERMAID_KINDS,
  mermaidKind,
  parseCodeTitle,
} from './prerender'
import { createSlugger, mdText } from './slug'

/**
 * remark 插件：把 remark-directive 解析出的 directive 节点按注册表映射为
 * 自定义 hast 元素（data.hName / data.hProperties），供 react-markdown 的
 * components 表接管渲染。
 *
 * 同时做 fail-loud 校验（未知名、形态不符、属性非法、父容器缺失、checklist
 * 无条目）。CLI 是第一道门禁，这里是浏览器端兜底——两端共用 DIRECTIVES 注册表。
 *
 * 0.4.0 起同一次遍历还负责：heading 写 slug id；公式 / Mermaid / 图片查预渲染表
 * （CLI 侧传 render 现算填表，浏览器侧只查 payload.prerender，缺 key 即报错）。
 */

interface Position {
  start: { line: number; column: number }
}

interface Node {
  type: string
  value?: string
  lang?: string | null
  meta?: string | null
  url?: string
  position?: Position
  data?: { hName?: string; hProperties?: Record<string, unknown>; hChildren?: unknown[] }
  children?: Node[]
}

interface DirectiveNode extends Node {
  name: string
  attributes?: Record<string, string | null | undefined>
}

interface ListItemNode extends Node {
  checked?: boolean | null
}

/** CLI 侧渲染器（浏览器不传）。抛错文本即面向作者的错误消息主体。 */
export interface PrerenderRenderers {
  math(tex: string, display: boolean): string
  mermaid(text: string): string
  asset(url: string): { dataUri: string; bytes: number }
  icon(name: string): string
  /** `::embed{src=…}` 的 demo 文件（相对 md 目录），读成 UTF-8 原文 + 字节数 + sha256 */
  embedFile(src: string): EmbedFile
  /** `::demo{src=…}` 的 .tsx 文件：读 UTF-8 原文并经 sucrase 编译为 SystemJS chunk */
  demoFile(src: string): DemoCompiledResult
  /** `:::demo` 内联 TSX：经 sucrase 编译为 SystemJS chunk */
  demoInline(tsx: string, moduleId: string): DemoCompiledResult
  /** 代码块（Shiki 双主题高亮 + material 文件图标） */
  code(
    code: string,
    language: string,
    meta: string | undefined,
    title: string | undefined,
  ): { html: string; icon?: { id: string; dataUri: string } }
}

export interface MapperOptions {
  prerender: Prerender
  render?: PrerenderRenderers
}

const KIND_BY_TYPE: Record<string, DirectiveKind> = {
  containerDirective: 'container',
  leafDirective: 'leaf',
  textDirective: 'text',
}

const KIND_SYNTAX: Record<DirectiveKind, string> = {
  container: ':::name … :::',
  leaf: '::name[…]{…}',
  text: ':name[…]{…}',
}

const PROTOCOL_URL_RE = /^[a-z][a-z0-9+.-]*:/i
const ABSOLUTE_PATH_RE = /^([/\\]|[a-zA-Z]:[/\\])/
/** 行内公式以数字开头且后接英文/中文词——多半是 `$5 and $10` 这种价格文本误入 */
const PRICE_LIKE_RE = /^\d[\d.,]*\s+[A-Za-z一-鿿]{2,}/

export class DirectiveError extends Error {}

function fail(errors: string[], node: Node, message: string): void {
  const line = node.position?.start.line
  errors.push(line !== undefined ? `第 ${line} 行: ${message}` : message)
}

function warn(warnings: string[], node: Node, message: string): void {
  const line = node.position?.start.line
  warnings.push(line !== undefined ? `第 ${line} 行: ${message}` : message)
}

function errorText(e: unknown): string {
  return e instanceof Error ? e.message : String(e)
}

function mapChecklist(node: DirectiveNode, errors: string[]): void {
  let idx = 0
  const walk = (n: Node): void => {
    if (n.type === 'listItem' && typeof (n as ListItemNode).checked === 'boolean') {
      n.data = {
        hName: 'x-check-item',
        hProperties: { checked: (n as ListItemNode).checked, idx },
      }
      idx += 1
      return // task item 内部不再嵌套 task item
    }
    n.children?.forEach(walk)
  }
  node.children?.forEach(walk)
  if (idx === 0) {
    fail(errors, node, ':::checklist 内没有 GFM task list 条目（- [ ] …）')
  }
  node.data!.hProperties!['count'] = idx
}

function mapNode(node: DirectiveNode, directiveAncestors: string[], ctx: Ctx): void {
  const { errors, warnings } = ctx
  const kind = KIND_BY_TYPE[node.type]
  const spec = getDirective(node.name)

  if (!spec) {
    if (node.name === 'compare' || node.name === 'good' || node.name === 'bad') {
      fail(
        errors,
        node,
        `「${node.name}」已弃用（双栏并排嵌代码易触发水平滚动）——代码对比请改用 :::diff{title=…} 或 ::::tabs，正反做法说明请改用竖排 :::alert{tone=success} / :::alert{tone=danger}`,
      )
      return
    }
    const valid = Object.keys(DIRECTIVES).join(', ')
    fail(
      errors,
      node,
      `未知 directive「${node.name}」。合法名单: ${valid}。` +
        (kind === 'text' ? '（若这是正文里的普通冒号误触发，请改写避免 :英文 开头）' : ''),
    )
    return
  }
  const kinds = [spec.kind, ...(spec.alsoKinds ?? [])]
  if (kind === undefined || !kinds.includes(kind)) {
    fail(
      errors,
      node,
      `「${node.name}」应写成 ${kinds.map((k) => `${KIND_SYNTAX[k]}（${k}）`).join(' 或 ')}，实际是 ${kind}`,
    )
    return
  }
  if (spec.requiredParent && directiveAncestors.at(-1) !== spec.requiredParent) {
    fail(errors, node, `「${node.name}」必须直接位于 :::${spec.requiredParent} 容器内`)
  }

  const attrs = node.attributes ?? {}
  for (const [key, value] of Object.entries(attrs)) {
    const attrSpec = spec.attributes[key]
    if (!attrSpec) {
      fail(
        errors,
        node,
        `「${node.name}」不支持属性「${key}」。支持: ${Object.keys(spec.attributes).join(', ') || '（无）'}`,
      )
      continue
    }
    if (attrSpec.values && !attrSpec.values.includes(value ?? '')) {
      fail(
        errors,
        node,
        `「${node.name}」的属性 ${key}="${value}" 非法，合法值: ${attrSpec.values.join(' | ')}`,
      )
    }
  }
  for (const [key, attrSpec] of Object.entries(spec.attributes)) {
    if (attrSpec.required && (attrs[key] === undefined || attrs[key] === null)) {
      fail(errors, node, `「${node.name}」缺少必填属性「${key}」`)
    }
  }

  node.data = { hName: spec.hName, hProperties: { ...attrs } }

  if (node.name === 'checklist') mapChecklist(node, errors)
  if (node.name === 'table') {
    const hasTable = node.children?.some((c) => c.type === 'table')
    if (!hasTable) fail(errors, node, ':::table 内没有 GFM 表格')
  }
  const hook = getDirectiveMapper(node.name)
  if (hook) hook(node, { errors, warnings, opts: ctx.opts, mdText })
  if (node.name === 'icon') mapIcon(node, ctx)
  else if (typeof attrs['icon'] === 'string' && attrs['icon'] !== '') {
    // 容器的 icon= 覆盖内置默认图标；组件优先用它，缺省才用自带的那一个。
    // 走 data-* 属性名（hast 对未知 camelCase 属性的降级口径不确定，data-src 是已验证的路径）
    const svg = resolveIcon(attrs['icon'], node, ctx)
    if (svg !== undefined) node.data.hProperties!['dataIconSvg'] = svg
  }
}

/* ---------- 0.5.0 图标 ---------- */

/** 查 / 填图标预渲染表。返回 undefined 表示已记录错误。 */
function resolveIcon(name: string, node: Node, ctx: Ctx): string | undefined {
  let svg = ctx.opts.prerender.icons[name]
  if (svg === undefined) {
    if (!ctx.opts.render) {
      fail(ctx.errors, node, `图标「${name}」未预渲染，请联系发送者用配套 CLI 重新生成`)
      return undefined
    }
    try {
      svg = ctx.opts.render.icon(name)
    } catch (e) {
      fail(ctx.errors, node, errorText(e))
      return undefined
    }
    ctx.opts.prerender.icons[name] = svg
  }
  return svg
}

/** `:icon[circle-check]{v=success}` → 行内 SVG。图标名写在 label 里（属性只管色档）。 */
function mapIcon(node: DirectiveNode, ctx: Ctx): void {
  const name = mdText(node).trim()
  if (name === '') {
    fail(ctx.errors, node, ':icon 缺少图标名，写成 :icon[circle-check]（名字用 kebab-case）')
    return
  }
  const svg = resolveIcon(name, node, ctx)
  if (svg === undefined) return
  node.data = {
    hName: 'x-icon',
    hProperties: { ...node.attributes, name, svg },
    hChildren: [],
  }
}

/* ---------- 0.4.0 预渲染节点 ---------- */

function mapMath(node: Node, ctx: Ctx): void {
  const display = node.type === 'math'
  const tex = node.value ?? ''
  const key = contentKey(display ? 'math-display' : 'math-inline', tex)
  let html = ctx.opts.prerender.math[key]
  if (html === undefined) {
    if (!ctx.opts.render) {
      fail(ctx.errors, node, '公式未预渲染，请联系发送者用配套 CLI 重新生成')
      return
    }
    try {
      html = ctx.opts.render.math(tex, display)
    } catch (e) {
      fail(ctx.errors, node, `公式渲染失败（KaTeX: ${errorText(e)}）——检查 LaTeX 语法；字面美元符号请写 \\$`)
      return
    }
    ctx.opts.prerender.math[key] = html
  }
  if (!display && PRICE_LIKE_RE.test(tex)) {
    warn(ctx.warnings, node, `行内公式「$${tex}$」像价格文本；若非公式请把美元符号写成 \\$`)
  }
  node.data = { hName: 'x-math', hProperties: { html, display: display ? 'block' : 'inline' }, hChildren: [] }
}

function mapMermaid(node: Node, ctx: Ctx): void {
  const text = node.value ?? ''
  const kind = mermaidKind(text)
  if (kind === null || !(MERMAID_KINDS as readonly string[]).includes(kind)) {
    fail(
      ctx.errors,
      node,
      `mermaid 图类型「${kind ?? '（空）'}」不支持。支持: ${MERMAID_KINDS.join(', ')}（首行以此开头）；` +
        '流程类图也可改用 :::flow directive',
    )
    return
  }
  const key = contentKey('mermaid', text)
  let svg = ctx.opts.prerender.mermaid[key]
  if (svg === undefined) {
    if (!ctx.opts.render) {
      fail(ctx.errors, node, 'mermaid 图未预渲染，请联系发送者用配套 CLI 重新生成')
      return
    }
    try {
      svg = ctx.opts.render.mermaid(text)
    } catch (e) {
      fail(ctx.errors, node, `mermaid 图解析失败: ${errorText(e)}`)
      return
    }
    ctx.opts.prerender.mermaid[key] = svg
  }
  // 脱离 code 类型：否则 mdast-util-to-hast 的 code handler 仍产 <pre>，被 CodeBlock 接管
  node.type = 'mermaid'
  node.data = { hName: 'x-mermaid', hProperties: { svg, source: text }, hChildren: [] }
}

function mapCode(node: Node, ctx: Ctx): void {
  const code = node.value ?? ''
  const language = resolveLanguage(node.lang ?? null)
  const meta = node.meta ?? undefined
  const title = parseCodeTitle(meta)
  const key = codePrerenderKey(language, meta, code)
  let entry = ctx.opts.prerender.code[key]
  if (entry === undefined) {
    if (!ctx.opts.render) {
      fail(ctx.errors, node, '代码块未预渲染，请联系发送者用配套 CLI 重新生成')
      return
    }
    try {
      const rendered = ctx.opts.render.code(code, language, meta, title)
      if (rendered.icon) {
        ctx.opts.prerender.codeIcons[rendered.icon.id] = rendered.icon.dataUri
      }
      entry = { html: rendered.html, ...(rendered.icon ? { icon: rendered.icon.id } : {}) }
    } catch (e) {
      fail(ctx.errors, node, `代码块高亮失败: ${errorText(e)}`)
      return
    }
    ctx.opts.prerender.code[key] = entry
  }
  const iconUri = entry.icon !== undefined ? ctx.opts.prerender.codeIcons[entry.icon] : undefined
  // 脱离 code 类型：避免 mdast-util-to-hast 的 code handler 覆盖成 <pre><code>
  node.type = 'codeBlock'
  node.data = {
    hName: 'x-code',
    hProperties: {
      code,
      html: entry.html,
      title: title ?? (language === PLAIN ? 'text' : language),
      ...(iconUri !== undefined ? { icon: iconUri } : {}),
    },
    hChildren: [],
  }
}

function mapImage(node: Node, ctx: Ctx): void {
  const url = node.url ?? ''
  if (url === '') {
    fail(ctx.errors, node, '图片缺少路径：![alt](./x.png)')
    return
  }
  if (PROTOCOL_URL_RE.test(url)) {
    fail(
      ctx.errors,
      node,
      `图片「${url}」是远程地址/协议 URL——产物零外部请求，请先下载到 md 同目录并改成相对路径`,
    )
    return
  }
  if (ABSOLUTE_PATH_RE.test(url)) {
    fail(ctx.errors, node, `图片「${url}」是绝对路径——请用相对 md 文件的路径（如 ./img/x.png）`)
    return
  }
  let dataUri = ctx.opts.prerender.assets[url]
  if (dataUri === undefined) {
    if (!ctx.opts.render) {
      fail(ctx.errors, node, `图片「${url}」未内联，请联系发送者用配套 CLI 重新生成`)
      return
    }
    try {
      const r = ctx.opts.render.asset(url)
      dataUri = r.dataUri
      if (r.bytes > ASSET_WARN_BYTES) {
        warn(ctx.warnings, node, `图片「${url}」${Math.round(r.bytes / 1024)}KB 偏大（建议 ≤ 500KB），会整体内联进 HTML`)
      }
    } catch (e) {
      fail(ctx.errors, node, `图片「${url}」${errorText(e)}`)
      return
    }
    ctx.opts.prerender.assets[url] = dataUri
  }
  // data-src 不在 react-markdown 的 urlAttributes 清单里，绕过其对 data: 的清洗；img 组件读回
  node.data = { ...node.data, hProperties: { ...node.data?.hProperties, dataSrc: dataUri, dataAsset: url } }
}

interface Ctx {
  errors: string[]
  warnings: string[]
  opts: MapperOptions
  slug: (text: string) => string
}

/**
 * remark-directive 允许数字开头的名字，于是 `14:01`、`8:30pm` 里的 `:01` / `:30pm` 会被解析成
 * 行内 directive。注册表里的名字全是字母开头，这类节点永远不可能合法——按字面还原成文本
 * （含 [label] 与 {attrs}），而不是报「未知 directive」逼作者把时间写成「14 点 01 分」。
 */
function literalizeNumericDirectives(node: Node): void {
  const children = node.children
  if (!children) return
  for (let i = 0; i < children.length; i++) {
    const c = children[i] as DirectiveNode
    if (c.type === 'textDirective' && !/^[A-Za-z]/.test(c.name)) {
      const label = c.children && c.children.length > 0 ? `[${mdText(c)}]` : ''
      const attrs = Object.entries(c.attributes ?? {})
      const attrText =
        attrs.length > 0
          ? `{${attrs.map(([k, v]) => (v === '' || v === null || v === undefined ? k : `${k}=${v}`)).join(' ')}}`
          : ''
      children[i] = { type: 'text', value: `:${c.name}${label}${attrText}`, position: c.position }
      continue
    }
    literalizeNumericDirectives(c)
  }
}

function walkTree(node: Node, directiveAncestors: string[], ctx: Ctx): void {
  const isDirective = node.type in KIND_BY_TYPE
  if (isDirective) mapNode(node as DirectiveNode, directiveAncestors, ctx)
  else if (node.type === 'heading') {
    node.data = { ...node.data, hProperties: { ...node.data?.hProperties, id: ctx.slug(mdText(node)) } }
  } else if (node.type === 'inlineMath' || node.type === 'math') mapMath(node, ctx)
  else if (node.type === 'code' && node.lang?.toLowerCase() === 'mermaid') mapMermaid(node, ctx)
  else if (node.type === 'code') mapCode(node, ctx)
  else if (node.type === 'image') mapImage(node, ctx)
  const nextAncestors = isDirective
    ? [...directiveAncestors, (node as DirectiveNode).name]
    : directiveAncestors
  node.children?.forEach((child) => walkTree(child, nextAncestors, ctx))
}

/**
 * 校验 + 映射一棵 mdast 树，返回错误清单（空 = 通过）。
 * CLI（生成前门禁）与浏览器 runtime（兜底）共用本函数，口径零漂移。
 * 注意会顺带写入 data.hName/hProperties（CLI 侧此副作用无害）。
 * warnings 可选——CLI 传数组收集非阻塞提示（如 form 笛卡尔降级），浏览器不传即丢弃。
 * opts.render 仅 CLI 传（现算并填 opts.prerender）；浏览器只传 payload.prerender 查表。
 */
export function collectDirectiveErrors(
  tree: unknown,
  warnings: string[] = [],
  opts: MapperOptions = { prerender: emptyPrerender() },
): string[] {
  const errors: string[] = []
  // 先整树还原数字开头的伪 textDirective（如 14:30 / 3:2），避免容器钩子在子树遍历前读 mdText 丢掉 `:30`
  literalizeNumericDirectives(tree as Node)
  walkTree(tree as Node, [], { errors, warnings, opts, slug: createSlugger() })
  return errors
}

/**
 * 浏览器端装配完整性检查：文档用到的 hName / 表格 / 代码块组件必须已注册。
 * 只在 runtime 跑（CLI 校验不 import 本函数的调用方）——CLI 装配漏 chunk 时
 * 这里把「静默渲染成未知自定义元素」变成显式错误页。
 */
function collectAssemblyErrors(tree: Node): string[] {
  const missing = new Set<string>()
  const walk = (n: Node): void => {
    const hName = n.data?.hName
    if (hName && !hasComponent(hName)) missing.add(hName)
    if (n.type === 'table' && !hasComponent('thead')) missing.add('表格组件(dir-table)')
    if (n.type === 'image' && !hasComponent('img')) missing.add('图片组件(dir-image)')
    if (hName === 'x-form') {
      const kinds = n.data?.hProperties?.['kinds']
      if (typeof kinds === 'string' && kinds !== '') {
        for (const kind of kinds.split(',')) {
          if (!hasFormControl(kind)) missing.add(`表单控件(form-${kind})`)
        }
      }
    }
    n.children?.forEach(walk)
  }
  walk(tree)
  return [...missing].map((m) => `组件「${m}」未装配进本文件`)
}

/** react-markdown remarkPlugins 用的插件工厂。 */
export function directiveMapper(options?: MapperOptions) {
  return (tree: Node): void => {
    const errors = collectDirectiveErrors(tree, [], options)
    if (errors.length === 0) errors.push(...collectAssemblyErrors(tree))
    if (errors.length > 0) {
      throw new DirectiveError(errors.join('\n'))
    }
  }
}
