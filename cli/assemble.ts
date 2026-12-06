import { createHash } from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { VIEWER_SCHEMA, type Payload } from '@/runtime/directives'
import { escapeInline } from './finalize'

/**
 * chunk 装配器：shell.html + manifest 选件 → 单文件 HTML。纯字符串操作，零构建工具。
 * 所有异常都走 AssembleError（cli.ts 接成 exit 2）——环境/资产问题，不是文档问题。
 * 产物收尾（索引行 / SOURCE 块 / title）由 finalize.ts 统一做，本函数返回纯文档。
 */

export class AssembleError extends Error {}

interface Manifest {
  version: string
  viewer_schema: number
  loader: string
  entries: Record<string, { chunks: string[]; css: string[] }>
  chunks: Record<string, { bytes: number; sha256: string }>
}

function fail(message: string): never {
  throw new AssembleError(message)
}

export function loadManifest(distDir: string, cliVersion: string): Manifest {
  const file = path.join(distDir, 'manifest.json')
  if (!fs.existsSync(file)) {
    fail(`manifest 不存在: ${file}\n（先在 viewer 仓库跑 pnpm release 产出 chunk 库）`)
  }
  let manifest: Manifest
  try {
    manifest = JSON.parse(fs.readFileSync(file, 'utf8')) as Manifest
  } catch (e) {
    fail(`manifest 解析失败: ${e instanceof Error ? e.message : String(e)}`)
  }
  if (manifest.version !== cliVersion) {
    fail(
      `chunk 库版本 ${manifest.version} 与 CLI 版本 ${cliVersion} 不符——两者必须同一次 release 产出，请重跑 pnpm release`,
    )
  }
  if (manifest.viewer_schema !== VIEWER_SCHEMA) {
    fail(`chunk 库 viewer_schema v${manifest.viewer_schema} 与 CLI 的 v${VIEWER_SCHEMA} 不符——请重跑 pnpm release`)
  }
  return manifest
}

export function assemble(opts: {
  distDir: string
  manifest: Manifest
  payload: Payload
  /** entry 名集合（不含 boot，内部统一追加） */
  entries: Set<string>
  includeIcons: boolean
}): string {
  const { distDir, manifest, payload, includeIcons } = opts
  const entryNames = [...opts.entries, 'boot']

  // 1. entry → chunk/css 并集（fail-loud：漏 entry 绝不静默装出缺组件的文件）
  const chunkFiles = new Set<string>()
  const cssFiles = new Set<string>()
  for (const name of entryNames) {
    const entry = manifest.entries[name]
    if (!entry) fail(`entry「${name}」不在 manifest 中——CLI 与 chunk 库不同批，请重跑 pnpm release`)
    entry.chunks.forEach((c) => chunkFiles.add(c))
    entry.css.forEach((c) => cssFiles.add(c))
  }

  // 2. 读 chunk + sha256 校验 + 命名 + 转义
  const blocks: string[] = []
  for (const file of [...chunkFiles].sort()) {
    const meta = manifest.chunks[file]
    if (!meta) fail(`chunk「${file}」不在 manifest.chunks 中——库损坏`)
    const p = path.join(distDir, 'chunks', file)
    if (!fs.existsSync(p)) fail(`chunk 文件缺失: ${p}`)
    const buf = fs.readFileSync(p)
    const sha = createHash('sha256').update(buf).digest('hex')
    if (sha !== meta.sha256) fail(`chunk「${file}」sha256 不符——文件被改动或拷贝不完整，请重跑 pnpm release`)
    let code = buf.toString('utf8')
    const idx = code.indexOf('System.register(')
    if (idx === -1) fail(`chunk「${file}」不是 system 格式——库损坏`)
    code = `${code.slice(0, idx)}System.register(${JSON.stringify(`nv:${file}`)}, ${code.slice(idx + 'System.register('.length)}`
    blocks.push(`<script>\n${escapeInline(code)}\n</script>`)
  }

  // 3. 组件 css（每份自带 @layer components）。顺序：yuerchu-ui 的（ui-*）在前、本项目的（nv-*）
  // 在后——nv 样式有同优先级覆盖库样式的写法（.nv-tldr 改 .ui-card 的 gap），靠后出现才生效；
  // 组内保持 manifest 给的模块执行顺序（依赖在前）
  const cssOrdered = [...cssFiles].filter((f) => f.startsWith('ui-')).concat([...cssFiles].filter((f) => !f.startsWith('ui-')))
  const cssParts: string[] = []
  for (const file of cssOrdered) {
    const p = path.join(distDir, 'css', file)
    if (!fs.existsSync(p)) fail(`样式文件缺失: ${p}`)
    cssParts.push(fs.readFileSync(p, 'utf8'))
  }
  const componentCss = cssParts.length > 0 ? `<style>${escapeInline(cssParts.join('\n'))}</style>` : ''

  // 4. shell 模板 + 标记替换
  const shellPath = path.join(distDir, 'shell.html')
  if (!fs.existsSync(shellPath)) fail(`shell 模板缺失: ${shellPath}`)
  const shell = fs.readFileSync(shellPath, 'utf8')
  const shellVersion = shell.match(/<meta name="viewer-version" content="([^"]+)"/)?.[1]
  if (shellVersion !== manifest.version) {
    fail(`shell 版本 ${shellVersion} 与 manifest 版本 ${manifest.version} 不符——资产不同批，请重跑 pnpm release`)
  }

  const START = '<!--__PAYLOAD_START__-->'
  const END = '<!--__PAYLOAD_END__-->'
  const start = shell.indexOf(START)
  const end = shell.indexOf(END)
  if (start === -1 || end === -1 || end < start) fail('shell 缺少 payload 占位标记——文件损坏')

  const payloadJson = JSON.stringify(payload).replaceAll('<', '\\u003c')
  const payloadBlock = `${START}\n    <script type="application/json" id="__PAYLOAD__">${payloadJson}</script>\n    ${END}`

  let iconsBlock = ''
  if (includeIcons) {
    const iconsPath = path.join(distDir, 'assets', 'icons.json')
    if (!fs.existsSync(iconsPath)) fail(`图标数据缺失: ${iconsPath}`)
    const iconsJson = fs.readFileSync(iconsPath, 'utf8').replaceAll('<', '\\u003c')
    iconsBlock = `<script type="application/json" id="__ICONS__">${iconsJson}</script>`
  }

  // 装配 entry 的 chunk 文件名列表（boot 由 glue 最后 import，不进 entries 数组）
  const entryFiles = entryNames
    .filter((n) => n !== 'boot')
    .map((n) => `${n.replace('/', '-')}.js`)

  let html = shell.slice(0, start) + payloadBlock + shell.slice(end + END.length)
  const replaceOnce = (marker: string, value: string): void => {
    if (!html.includes(marker)) fail(`shell 缺少标记 ${marker}——文件损坏`)
    // 函数形式：value 里的 $&/$'/$` 等 replace 特殊模式不得展开（minified JS 全是 $）
    html = html.replace(marker, () => value)
  }
  replaceOnce('<!--__COMPONENT_CSS__-->', componentCss)
  replaceOnce('<!--__ICONS__-->', iconsBlock)
  replaceOnce('<!--__CHUNKS__-->', blocks.join('\n'))
  replaceOnce('/*__ENTRIES__*/[]', JSON.stringify(entryFiles))

  return html
}
