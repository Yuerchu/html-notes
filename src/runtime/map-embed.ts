/**
 * :::embed（内联 HTML）与 ::webpage（外部网页）的 mapper 特判（0.7.0）。CLI 与浏览器 runtime 共用。
 *
 * :::embed —— 形态同 :::form：恰好一个 ```html 代码块；通过后 fence 从 children 删掉、HTML 写进
 * hProperties（不当代码块渲染，不拖高亮/图标进装配）。门禁（checkEmbedHtml）按维护者需求文档的表：
 * 外部资源、外部链接、嵌套 iframe 报错，storage / alert / prefers-color-scheme 警告；运行时 iframe 里
 * 再注入 CSP 兜底（脚本里的 fetch 也拦住）。
 *
 * ::webpage —— 只接受 https 地址；读者点「加载」之前不发任何请求。
 */

interface Position {
  start: { line: number; column: number }
}

import type { EmbedFile } from './directives'

interface Node {
  type: string
  lang?: string | null
  value?: string
  position?: Position
  attributes?: Record<string, string | null | undefined>
  data?: { hName?: string; hProperties?: Record<string, unknown>; hChildren?: unknown[] }
  children?: Node[]
}

export const EMBED_HEIGHT = { min: 80, max: 2000, embedDefault: 360, fileDefault: 640, webpageDefault: 600 } as const
/** 内联 HTML 上限与警告线（参照图片的 2MB / 500KB，按 HTML 体量收紧） */
export const EMBED_MAX_BYTES = 1024 * 1024
const EMBED_WARN_BYTES = 200 * 1024

function at(node: Node, message: string): string {
  const line = node.position?.start.line
  return line !== undefined ? `第 ${line} 行: ${message}` : message
}

/** height 属性：整数像素，范围内；返回 undefined 表示已记录错误 */
function parseHeight(node: Node, name: string, raw: string | null | undefined, fallback: number, errors: string[]): number | undefined {
  if (raw === undefined || raw === null || raw === '') return fallback
  const n = Number(raw)
  if (!Number.isInteger(n) || n < EMBED_HEIGHT.min || n > EMBED_HEIGHT.max) {
    errors.push(at(node, `${name} 的 height 必须是 ${EMBED_HEIGHT.min}–${EMBED_HEIGHT.max} 之间的整数（像素），实际「${raw}」`))
    return undefined
  }
  return n
}

/** 外部地址：带协议（http:、https:、ftp:…）或协议相对（//cdn…）。data:/blob:/#锚点/相对路径不算 */
const EXTERNAL_URL = String.raw`(?:[a-z][a-z0-9+.-]*:)?\/\/`

/**
 * 内联 HTML 的门禁（规则来自维护者需求文档的门禁表）。error = 离线打不开 / 破坏隔离；
 * warning = 沙箱里能跑但行为会变。演示里作为文字出现的地址（输入框的值）不受影响，
 * 只看会触发加载或跳转的属性。
 */
const HTML_ERRORS: { re: RegExp; what: string }[] = [
  {
    re: new RegExp(String.raw`<(?:script|img|iframe|frame|source|video|audio|track|embed|object|link|input)\b[^>]*?\s(?:src|href|srcset|data|poster)\s*=\s*["']?\s*` + EXTERNAL_URL, 'i'),
    what: '标签引用了外部地址（script/img/link/video… 的 src、href）——资源请内联（<style>、<script>、data: URI）',
  },
  { re: new RegExp(String.raw`url\(\s*["']?\s*` + EXTERNAL_URL, 'i'), what: 'CSS url() 引用了外部地址——改用 data: URI' },
  { re: new RegExp(String.raw`@import\s+(?:url\()?\s*["']?\s*` + EXTERNAL_URL, 'i'), what: 'CSS @import 引用了外部地址——样式请内联' },
  { re: /<(?:iframe|frame|object|embed)\b/i, what: '嵌套了 iframe / object / embed——演示里不允许再嵌一层' },
  { re: /<meta\b[^>]*http-equiv\s*=\s*["']?refresh/i, what: '<meta http-equiv="refresh"> 会跳转页面' },
]

const HTML_WARNINGS: { re: RegExp; what: string }[] = [
  {
    re: new RegExp(String.raw`<a\b[^>]*?\shref\s*=\s*["']?\s*` + EXTERNAL_URL, 'i'),
    what: '<a href> 指向外部地址——读者点击时会先弹确认，提示这是外部链接（飞书预览里打不开，只能复制地址）',
  },
  {
    re: /\b(?:localStorage|sessionStorage|indexedDB)\b|document\.cookie/,
    what: '用到了 localStorage / sessionStorage / indexedDB / cookie——沙箱里会抛 SecurityError，状态请放内存变量',
  },
  { re: /\b(?:alert|confirm|prompt)\s*\(/, what: '用到了 alert / confirm / prompt——沙箱里不会弹出' },
  {
    re: /prefers-color-scheme/,
    what: '用到了 prefers-color-scheme——嵌入后只跟随系统、不跟随须知的主题按钮；暗色请写在 :root[data-theme="dark"] 下',
  },
]

/** 允许的几何字符（与正文 emoji 门禁同一份白名单） */
const GLYPH_WHITELIST = new Set(['→', '▸', '▼', '✓', '✗', '◆', '●', '◐', '↕', '▲', '↑'])

/** 检查一段要嵌入的 HTML；返回 false 表示有 error（已记录）。checkEmoji：独立文件要查（正文 emoji 门禁扫不到它） */
export function checkEmbedHtml(
  html: string,
  where: (message: string) => string,
  errors: string[],
  warnings: string[],
  checkEmoji = false,
): boolean {
  const bytes = new TextEncoder().encode(html).length
  if (bytes > EMBED_MAX_BYTES) {
    errors.push(where(`HTML 有 ${Math.round(bytes / 1024)}KB，超过上限 ${EMBED_MAX_BYTES / 1024}KB——拆小，或改用 ::webpage 嵌外部网页`))
    return false
  }
  if (bytes > EMBED_WARN_BYTES) warnings.push(where(`HTML 有 ${Math.round(bytes / 1024)}KB，偏大（全部内联进产物）`))
  let ok = true
  if (checkEmoji) {
    const lines = html.split('\n')
    const hits: string[] = []
    lines.forEach((line, i) => {
      const found = [...line.matchAll(/\p{Extended_Pictographic}/gu)].map((m) => m[0]).filter((c) => !GLYPH_WHITELIST.has(c))
      if (found.length > 0) hits.push(`第 ${i + 1} 行 ${[...new Set(found)].join(' ')}`)
    })
    if (hits.length > 0) {
      errors.push(where(`文件含 emoji（规范禁止，与须知正文同一条规则）：${hits.slice(0, 5).join('；')}${hits.length > 5 ? ' …' : ''}`))
      ok = false
    }
  }
  for (const { re, what } of HTML_ERRORS) {
    if (re.test(html)) {
      errors.push(where(what))
      ok = false
    }
  }
  for (const { re, what } of HTML_WARNINGS) {
    if (re.test(html)) warnings.push(where(what))
  }
  return ok
}

const PROTOCOL_URL_RE = /^[a-z][a-z0-9+.-]*:/i
const ABSOLUTE_PATH_RE = /^([/\\]|[a-zA-Z]:[/\\])/

interface EmbedOptions {
  prerender: { embeds: Record<string, EmbedFile> }
  render?: { embedFile(src: string): EmbedFile }
}

/**
 * label 有值 = 叶子形态 `::embed[标题]{src=…}`；undefined = 容器形态 `:::embed{title=…}` + html 代码块。
 * 叶子形态的原文进 prerender.embeds（按 src 去重），hProperties 只带 src；容器形态原文就在 markdown 里，
 * 直接写进 hProperties.html。
 */
export function mapEmbed(node: Node, label: string | undefined, opts: EmbedOptions, errors: string[], warnings: string[]): void {
  const attrs = node.attributes ?? {}
  const leaf = label !== undefined
  const name = leaf ? '::embed' : ':::embed'

  const scripts = attrs['scripts'] !== undefined && attrs['scripts'] !== null
  if (scripts && attrs['scripts'] !== '') {
    errors.push(at(node, `${name} 的 scripts 是开关属性，直接写 {scripts}，不要赋值（实际 scripts="${attrs['scripts']}"）`))
    return
  }
  const height = parseHeight(node, name, attrs['height'], leaf ? EMBED_HEIGHT.fileDefault : EMBED_HEIGHT.embedDefault, errors)
  if (height === undefined) return

  let html: string
  let title: string | undefined
  let src: string | undefined
  let where: (m: string) => string
  if (leaf) {
    title = label.trim()
    if (title === '') {
      errors.push(at(node, '::embed 缺少标题，写成 ::embed[标题]{src="./demo.html"}'))
      return
    }
    if (attrs['title'] !== undefined) {
      errors.push(at(node, '::embed 的标题写在方括号里（::embed[标题]{src=…}），不要再写 title 属性'))
      return
    }
    src = (attrs['src'] ?? '').trim()
    if (src === '') {
      errors.push(at(node, '::embed 缺少 src：::embed[标题]{src="./demo.html"}（相对 md 文件的路径）。小段 HTML 可以改用 :::embed 容器直接写'))
      return
    }
    if (PROTOCOL_URL_RE.test(src)) {
      errors.push(at(node, `::embed 的 src「${src}」是网址——::embed 只嵌本地 .html 文件；外部网页用 ::webpage[标题]{src="https://…"}`))
      return
    }
    if (ABSOLUTE_PATH_RE.test(src)) {
      errors.push(at(node, `::embed 的 src「${src}」是绝对路径——请用相对 md 文件的路径（如 ./demo.html）`))
      return
    }
    let file = opts.prerender.embeds[src]
    if (file === undefined) {
      if (!opts.render) {
        errors.push(at(node, `::embed「${src}」未内联，请联系发送者用配套 CLI 重新生成`))
        return
      }
      try {
        file = opts.render.embedFile(src)
      } catch (e) {
        errors.push(at(node, `::embed「${src}」${e instanceof Error ? e.message : String(e)}`))
        return
      }
      // 先查门禁再入表：不合格的文件不进产物
      if (!checkEmbedHtml(file.html, (m) => at(node, `::embed「${src}」：${m}`), errors, warnings, true)) return
      opts.prerender.embeds[src] = file
    }
    html = file.html
    where = (m) => at(node, `::embed「${src}」：${m}`)
  } else {
    if (attrs['src'] !== undefined) {
      errors.push(at(node, ':::embed 容器里直接写 html 代码块，不用 src；引用文件请用叶子形态 ::embed[标题]{src="./demo.html"}'))
      return
    }
    title = attrs['title'] ?? undefined
    const children = node.children ?? []
    const fence = children.find((c) => c.type === 'code')
    const extras = children.filter((c) => c !== fence)
    if (fence === undefined) {
      errors.push(at(node, ':::embed 内必须包含一个 ```html 代码块（整页 demo 请放独立文件，用 ::embed[标题]{src="./demo.html"}）'))
      return
    }
    if ((fence.lang ?? '').toLowerCase() !== 'html') {
      errors.push(at(fence, `:::embed 内的代码块语言必须是 html，实际「${fence.lang ?? '(无)'}」`))
      return
    }
    if (extras.length > 0) {
      errors.push(at(extras[0]!, ':::embed 内只允许恰好一个 html 代码块，不允许其他内容（说明文字写在容器外）'))
      return
    }
    html = fence.value ?? ''
    if (html.trim() === '') {
      errors.push(at(fence, ':::embed 的 html 代码块是空的'))
      return
    }
    where = (m) => at(fence, `:::embed：${m}`)
    if (!checkEmbedHtml(html, where, errors, warnings)) return
  }

  if (!scripts && /<script\b/i.test(html)) {
    warnings.push(where('HTML 含 <script>，但没写 {scripts}——脚本不会运行；需要运行就加上 scripts（读者确认后才执行）'))
  }

  node.data = {
    hName: 'x-embed',
    hProperties: {
      title,
      summary: attrs['summary'] ?? undefined,
      height: String(height),
      scripts: scripts ? 'true' : undefined,
      // 叶子形态只带 src，原文在 prerender.embeds；容器形态原文就在这里
      ...(leaf ? { src } : { html }),
    },
    hChildren: [],
  }
  node.children = []
}

/** ::webpage 的标题写在 label 里（`::webpage[监控面板]{src=…}`），由 mapper 取出传进来 */
export function mapWebpage(node: Node, label: string, errors: string[], warnings: string[]): void {
  const attrs = node.attributes ?? {}
  const src = (attrs['src'] ?? '').trim()
  let url: URL
  try {
    url = new URL(src)
  } catch {
    errors.push(at(node, `::webpage 的 src 不是合法网址：「${src}」（写完整地址，如 https://example.com/page）`))
    return
  }
  if (url.protocol !== 'https:') {
    errors.push(at(node, `::webpage 只接受 https 地址，实际「${url.protocol}」`))
    return
  }
  const height = parseHeight(node, '::webpage', attrs['height'], EMBED_HEIGHT.webpageDefault, errors)
  if (height === undefined) return
  warnings.push(
    at(node, `::webpage 嵌入了外部网页 ${url.host}：读者点「加载网页」后才联网；离线、或该网站禁止被嵌入时只能新窗口打开`),
  )
  node.data = {
    hName: 'x-webpage',
    hProperties: { src: url.href, title: label.trim() || url.host, height: String(height) },
    hChildren: [],
  }
}
