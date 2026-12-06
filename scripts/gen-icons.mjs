// 从 material-icon-theme 反推 viewer 用得到的图标子集，codegen 成内联模块。
// 单文件模板不能像 meridian 那样把 1200 个 SVG 留在磁盘按需加载——glob 全量会
// 全部变 data URI 内联好几 MB，所以只取语言白名单 + 常见文件名对应的 ~40 个。
// 产物：src/highlight/icons.generated.ts（进版本控制，改本文件后重跑）。
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const pkgDir = path.join(rootDir, 'node_modules', 'material-icon-theme')
const manifest = JSON.parse(fs.readFileSync(path.join(pkgDir, 'dist', 'material-icons.json'), 'utf8'))

// fence 语言 → 代表性文件名（与 src/highlight/file-icon.ts 的 LANGUAGE_FILES 对齐；
// 值以点开头表示按完整文件名查 manifest.fileNames）
const LANGUAGE_FILES = {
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

// 语言之外常出现在 title="..." 里的精确文件名
const EXTRA_FILE_NAMES = [
  'dockerfile',
  'docker-compose.yml',
  'package.json',
  'pyproject.toml',
  'pnpm-lock.yaml',
  'uv.lock',
  '.env',
  '.gitignore',
  'readme.md',
  'makefile',
]
// 语言映射之外仍希望按扩展名命中的
const EXTRA_EXTENSIONS = ['md', 'txt', 'vue', 'svg', 'lock', 'log', 'xml', 'csv']

/** manifest 查询：文件名 → icon id（精确名优先，其次最长后缀）。 */
function iconIdFor(fileName) {
  const name = fileName.toLowerCase()
  if (manifest.fileNames[name]) return manifest.fileNames[name]
  const parts = name.split('.')
  for (let i = 1; i < parts.length; i++) {
    const id = manifest.fileExtensions[parts.slice(i).join('.')]
    if (id) return id
  }
  return manifest.file
}

/** 计算图标子集数据（build-lib.mjs 复用同一份口径产 icons.json）。 */
export function buildIconData() {
  return { fileNames, fileExtensions, defaultIcon, iconSvg: icons }
}

const wanted = new Map() // key(fileNames/fileExtensions 的键) -> iconId
for (const file of Object.values(LANGUAGE_FILES)) {
  const probe = file.startsWith('.') ? file.slice(1) : `code.${file}`
  const id = iconIdFor(probe)
  if (file.startsWith('.')) wanted.set(`name:${file.slice(1)}`, id)
  else wanted.set(`ext:${file}`, id)
}
for (const n of EXTRA_FILE_NAMES) wanted.set(`name:${n}`, iconIdFor(n))
for (const e of EXTRA_EXTENSIONS) wanted.set(`ext:${e}`, iconIdFor(`code.${e}`))
const defaultId = manifest.file
wanted.set('default:', defaultId)

const svgById = new Map()
for (const id of new Set(wanted.values())) {
  const iconPath = manifest.iconDefinitions[id]?.iconPath
  if (!iconPath) continue
  const svgFile = path.join(pkgDir, 'icons', path.basename(iconPath))
  svgById.set(id, fs.readFileSync(svgFile, 'utf8').replace(/\r?\n\s*/g, ' ').trim())
}

const fileNames = {}
const fileExtensions = {}
let defaultIcon = ''
for (const [key, id] of wanted) {
  const svg = svgById.get(id)
  if (!svg) continue
  if (key.startsWith('name:')) fileNames[key.slice(5)] = id
  else if (key.startsWith('ext:')) fileExtensions[key.slice(4)] = id
  else defaultIcon = id
}
const icons = Object.fromEntries(svgById)

const out = `// 由 scripts/gen-icons.mjs 生成，勿手改；调整子集改脚本后重跑。
// 图标来自 material-icon-theme（MIT），按 VS Code manifest 规则查询。
export const FILE_NAMES: Record<string, string> = ${JSON.stringify(fileNames, null, 2)}

export const FILE_EXTENSIONS: Record<string, string> = ${JSON.stringify(fileExtensions, null, 2)}

export const DEFAULT_ICON = ${JSON.stringify(defaultIcon)}

export const ICON_SVG: Record<string, string> = ${JSON.stringify(icons, null, 2)}
`
const outFile = path.join(rootDir, 'src', 'highlight', 'icons.generated.ts')
fs.mkdirSync(path.dirname(outFile), { recursive: true })
fs.writeFileSync(outFile, out)
console.log(
  `icons.generated.ts: ${Object.keys(fileNames).length} names, ${Object.keys(fileExtensions).length} exts, ${svgById.size} svgs, ${Math.round(out.length / 1024)}KB`,
)
