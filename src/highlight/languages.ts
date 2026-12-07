/**
 * fence 语言白名单与别名——shiki 装配（浏览器）与 CLI 校验共享的轻量模块。
 * 注意：这里只有字符串，不 import 任何 grammar（CLI bundle 不能背上 shiki）。
 * 新增语言：本文件加 id + src/highlight/shiki.ts 加对应静态 import +
 * scripts/gen-icons.mjs 的 LANGUAGE_FILES 加图标映射后重跑。
 */

export const GRAMMAR_IDS = [
  'bash',
  'c',
  'cpp',
  'css',
  'diff',
  'docker',
  'html',
  'ini',
  'javascript',
  'json',
  'powershell',
  'python',
  'rust',
  'sql',
  'toml',
  'tsx',
  'typescript',
  'yaml',
] as const

export type GrammarId = (typeof GRAMMAR_IDS)[number]

export const ALIASES: Record<string, string> = {
  ts: 'typescript',
  js: 'javascript',
  mjs: 'javascript',
  cjs: 'javascript',
  jsx: 'tsx',
  py: 'python',
  rs: 'rust',
  'c++': 'cpp',
  h: 'c',
  hpp: 'cpp',
  sh: 'bash',
  shell: 'bash',
  zsh: 'bash',
  console: 'bash',
  ps1: 'powershell',
  pwsh: 'powershell',
  yml: 'yaml',
  dockerfile: 'docker',
  htm: 'html',
  vue: 'html',
  xml: 'html',
  patch: 'diff',
  scss: 'css',
  less: 'css',
}

export const PLAIN = 'plaintext'

/** fence 标签 → grammar id；白名单外一律 PLAIN。 */
export function resolveLanguage(label: string | null | undefined): string {
  if (!label) return PLAIN
  const key = label.toLowerCase()
  const id = ALIASES[key] ?? key
  return (GRAMMAR_IDS as readonly string[]).includes(id) ? id : PLAIN
}
