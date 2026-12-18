/**
 * 产物收尾（0.4.0）：统一给 chunk 装配与 --template 逃生舱两条路径加上
 *   ① 第 1 行单行索引注释（给 AI/工具：摘要与原文各在第几行，其后是运行时代码不必读）
 *   ② <head> 顶部的 <script type="text/markdown" id="__SOURCE__"> 原文块（真实换行，按行可读）
 *   ③ 静态 <title> 与 <meta name="description">（不依赖脚本执行）
 * 无损还原走 `cli.mjs extract`（读 __PAYLOAD__ JSON）；SOURCE 块只做两处防闭合转义。
 */

export interface FinalizeInput {
  /** assemble / inject 产出的完整文档（不含 aiSummary） */
  html: string
  /** aiSummaryFor*() 输出：以 `<!--` 开头、`-->\n` 结尾的注释块 */
  aiSummary: string
  source: { text: string; mime: 'text/markdown' | 'application/json' }
  title: string
  description: string
  version: string
  /** `::embed{src=…}` 引用的文件数：原文不在 SOURCE 行范围内，索引行要说一声 */
  embedFiles?: number
  /** `::demo{src=…}` 引用的 .tsx 文件数：原文不在 SOURCE 行范围内，extract 还原 */
  demoFiles?: number
}

export class FinalizeError extends Error {}

/** 内联防闭合：</script 与 <!-- 会截断 <script> 块；JS 里 \/ = /、\! = !，语义不变。 */
export function escapeInline(code: string): string {
  return code.replaceAll('</script', '<\\/script').replaceAll('<!--', '<\\!--')
}

export function unescapeInline(code: string): string {
  return code.replaceAll('<\\/script', '</script').replaceAll('<\\!--', '<!--')
}

export function escapeHtml(s: string): string {
  return s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')
}

const CHARSET_RE = /<meta charset="UTF-8"\s*\/?>/i
const TITLE_RE = /<title>[^<]*<\/title>/

function lineAt(text: string, offset: number): number {
  let n = 1
  for (let i = 0; i < offset; i++) if (text.charCodeAt(i) === 10) n++
  return n
}

export function finalizeHtml(input: FinalizeInput): string {
  let html = input.html
  if (!html.startsWith('<!doctype') && !html.startsWith('<!DOCTYPE')) {
    throw new FinalizeError('finalize 期望以 doctype 开头的完整文档（aiSummary 由本函数前置）')
  }

  // ② SOURCE 块：charset 之后（必须在 doctype 之后，否则触发 quirks）
  const charset = html.match(CHARSET_RE)
  if (!charset || charset.index === undefined) throw new FinalizeError('模板缺少 <meta charset> 行——文件损坏')
  const escaped = escapeInline(input.source.text).replace(/\n$/, '')
  const sourceBlock = `\n    <script type="${input.source.mime}" id="__SOURCE__">\n${escaped}\n</script>`
  const insertAt = charset.index + charset[0].length
  html = html.slice(0, insertAt) + sourceBlock + html.slice(insertAt)

  // ③ 静态 title / description / source-lines 占位（同行替换，算完行号后按位置回填，不改变任何行号）
  if (!TITLE_RE.test(html)) throw new FinalizeError('模板缺少 <title>——文件损坏')
  const description = escapeHtml(input.description.replace(/\s+/g, ' ').trim())
  const SOURCE_LINES_MARKER = '<meta name="source-lines" content="__SOURCE_LINES__" />'
  html = html.replace(
    TITLE_RE,
    () =>
      `<title>${escapeHtml(input.title)}</title>\n` +
      `    <meta name="description" content="${description}" />\n` +
      `    ${SOURCE_LINES_MARKER}`,
  )

  // ① 索引行：先算 aiSummary + html 里的行号，再整体前置一行（全部 +1）
  const bodyRaw = input.aiSummary + html
  const summaryLines = (input.aiSummary.match(/\n/g) ?? []).length
  const sourceIdx = bodyRaw.indexOf('id="__SOURCE__">')
  const c = lineAt(bodyRaw, sourceIdx) + 1
  const d = c + escaped.split('\n').length - 1
  const sourceStart = c + 1
  const sourceEnd = d + 1
  // 用 lastIndexOf 回填：__SOURCE__ 位于 <title> 之前，即使正文里字面出现该标记也不会误替换正文
  const markerIdx = bodyRaw.lastIndexOf(SOURCE_LINES_MARKER)
  if (markerIdx === -1) throw new FinalizeError('内部错误: source-lines 占位缺失')
  const body =
    bodyRaw.slice(0, markerIdx) +
    `<meta name="source-lines" content="${sourceStart}-${sourceEnd}" />` +
    bodyRaw.slice(markerIdx + SOURCE_LINES_MARKER.length)
  const a = 2
  const b = summaryLines + 1
  const indexLine =
    `<!-- html-notes ${input.version} | AI-READABLE SUMMARY: lines ${a}-${b} | ` +
    `SOURCE (${input.source.mime === 'text/markdown' ? 'markdown' : 'json'}, lossless via extract): lines ${sourceStart}-${sourceEnd}, ` +
    `inside <script type="${input.source.mime}" id="__SOURCE__">; only two escapes applied: ` +
    `"</script" is written as "<\\/script", "<!" + "--" is written as "<\\!--" | ` +
    (input.embedFiles !== undefined && input.embedFiles > 0
      ? `${input.embedFiles} embedded page file(s) are NOT in the SOURCE lines: extract writes them back next to the restored markdown | `
      : '') +
    (input.demoFiles !== undefined && input.demoFiles > 0
      ? `${input.demoFiles} interactive demo .tsx file(s) are NOT in the SOURCE lines: extract writes them back next to the restored markdown | `
      : '') +
    `everything after line ${sourceEnd} is viewer runtime code, skip it | ` +
    `restore: node cli.mjs extract --in <this>.html --out <out>.${input.source.mime === 'text/markdown' ? 'md' : 'json'} -->`
  return `${indexLine}\n${body}`
}
