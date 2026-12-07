import { DEFAULT_ICON, FILE_EXTENSIONS, FILE_NAMES, ICON_SVG } from './icons.generated'

/**
 * Material Icon Theme 文件图标解析（仅 CLI 侧使用）：按 VS Code 规则查出单个 icon ID 与
 * base64 data URI，写入 payload.prerender.codeIcons（同文档去重）。
 * 浏览器侧不打包 icons.generated，也不再内联全量 #__ICONS__ 数据块（build-lib 有断言）。
 */

/** fence 语言 → 代表性文件名（借道扩展名/文件名查图标）。与 src/highlight/languages.ts 白名单对齐。 */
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

function toDataUri(iconId: string | undefined): { id: string; dataUri: string } | null {
  if (!iconId) return null
  const svg = ICON_SVG[iconId]
  if (!svg) return null
  return {
    id: iconId,
    dataUri: `data:image/svg+xml;base64,${Buffer.from(svg, 'utf8').toString('base64')}`,
  }
}

function resolveByFilePath(filePath: string): { id: string; dataUri: string } | null {
  const name = filePath.split(/[/\\]/).pop()?.toLowerCase()
  const fallback = toDataUri(DEFAULT_ICON)
  if (!name) return fallback

  const exact = toDataUri(FILE_NAMES[name])
  if (exact) return exact

  // 最长后缀优先：setup.test.ts 先查 test.ts 再查 ts
  const parts = name.split('.')
  for (let i = 1; i < parts.length; i++) {
    const byExt = toDataUri(FILE_EXTENSIONS[parts.slice(i).join('.')])
    if (byExt) return byExt
  }
  return fallback
}

/** 根据 fence 语言（已 resolveLanguage 归一）与可选 title 解析单个图标。 */
export function resolveCodeIcon(language: string, title?: string): { id: string; dataUri: string } | null {
  if (title !== undefined) return resolveByFilePath(title)
  const mapped = LANGUAGE_FILES[language]
  if (!mapped) return resolveByFilePath('file')
  return resolveByFilePath(mapped.startsWith('.') ? mapped.slice(1) : `code.${mapped}`)
}
