/**
 * Material Icon Theme 文件图标，按 VS Code 规则查询（精确文件名 → 最长后缀 → 默认）。
 * 数据源两级：CLI 装配的 `#__ICONS__` JSON 数据块（生产，按需注入；无 fence 的文档
 * 整块不存在）→ dev/fat 路径由 register-all 调 provideIconData 注入 icons.generated。
 * 刻意不在本模块 import icons.generated——那会把 18KB 数据永远打进 code-block chunk。
 * 两级都缺时降级无图标（图标缺失可读，抛错不值得）。
 */

export interface IconData {
  fileNames: Record<string, string>
  fileExtensions: Record<string, string>
  defaultIcon: string
  iconSvg: Record<string, string>
}

const EMPTY: IconData = { fileNames: {}, fileExtensions: {}, defaultIcon: '', iconSvg: {} }

let provided: IconData | null = null
let cached: IconData | null = null

/** dev/fat 路径的 fallback 注入口（register-all 调用）。 */
export function provideIconData(data: IconData): void {
  provided = data
}

function iconData(): IconData {
  if (cached) return cached
  const el = document.getElementById('__ICONS__')
  cached = el?.textContent ? (JSON.parse(el.textContent) as IconData) : (provided ?? EMPTY)
  return cached
}

function dataUri(iconId: string | undefined): string | undefined {
  if (!iconId) return undefined
  const svg = iconData().iconSvg[iconId]
  if (!svg) return undefined
  return `data:image/svg+xml;base64,${btoa(unescape(encodeURIComponent(svg)))}`
}

/** fence 语言 → 图标（借道该语言的代表性扩展名）。与 shiki 白名单对齐。 */
const LANGUAGE_FILES: Record<string, string> = {
  python: 'py',
  typescript: 'ts',
  tsx: 'tsx',
  javascript: 'js',
  json: 'json',
  yaml: 'yaml',
  toml: 'toml',
  ini: 'ini',
  bash: 'sh',
  powershell: 'ps1',
  sql: 'sql',
  diff: 'diff',
  docker: '.dockerfile',
  html: 'html',
  css: 'css',
  rust: 'rs',
  c: 'c',
  cpp: 'cpp',
}

/** 路径/文件名 → data URI 图标，永远有默认兜底。 */
export function fileIconUrl(filePath: string): string {
  const data = iconData()
  const name = filePath.split(/[/\\]/).pop()?.toLowerCase()
  const fallback = dataUri(data.defaultIcon) ?? ''
  if (!name) return fallback

  const exact = dataUri(data.fileNames[name])
  if (exact) return exact

  // 最长后缀优先：setup.test.ts 先查 test.ts 再查 ts
  const parts = name.split('.')
  for (let i = 1; i < parts.length; i++) {
    const byExt = dataUri(data.fileExtensions[parts.slice(i).join('.')])
    if (byExt) return byExt
  }
  return fallback
}

/** fence 语言（已 resolveLanguage 归一）→ 图标。 */
export function languageIconUrl(language: string): string {
  const mapped = LANGUAGE_FILES[language]
  if (!mapped) return fileIconUrl('file')
  return fileIconUrl(mapped.startsWith('.') ? mapped.slice(1) : `code.${mapped}`)
}
