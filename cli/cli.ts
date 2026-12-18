import { spawn } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import YAML from 'yaml'
import { createHash } from 'node:crypto'
import { emptyPrerender, VIEWER_SCHEMA, type NotesFrontmatter, type Payload, type Prerender } from '@/runtime/directives'
import { validateReport, type ReportData } from '@/report/schema'
import { assemble, AssembleError, loadManifest } from './assemble'
import { deriveReport, entriesForNotes } from './features'
import { finalizeHtml, FinalizeError } from './finalize'
import { assetTotalBytes, createRenderers, loadIcons, preloadRenderers } from './prerender'
import { ASSET_TOTAL_WARN_BYTES } from '@/runtime/prerender'
import { formatCatalogIndex, formatComponentDetail, queryUiCatalog, UI_COMPONENT_COUNT } from './ui-search'
import { validateNotesSource, type MdFeatures } from './validate-notes'

/**
 * html-notes 薄 CLI：校验（fail-loud 第一道门禁）→ 预渲染（公式/Mermaid/图片）→
 * 装配预打包 chunk → 单文件 HTML。
 *
 * 用法:
 *   node cli.mjs notes    --in <notes.md>  --out <out.html> [--open]
 *   node cli.mjs report   --in <data.json> --out <out.html> [--open]
 *   node cli.mjs validate --in <file.md|.json>
 *   node cli.mjs extract  --in <out.html> [--out <src.md|.json>]   从产物无损还原源文件
 *   node cli.mjs icons    [关键词] [--limit N]                      搜索 :icon[…] 的图标名
 *   node cli.mjs --version
 *
 * 退出码: 0 成功 / 1 校验失败 / 2 环境错误（模板缺失、版本不符、参数错误）
 */

declare const __VERSION__: string
const VERSION = typeof __VERSION__ === 'string' ? __VERSION__ : 'dev'

const cliDir = path.dirname(fileURLToPath(import.meta.url))

const START = '<!--__PAYLOAD_START__-->'
const END = '<!--__PAYLOAD_END__-->'

function die(code: 1 | 2, message: string): never {
  process.stderr.write(`${message}\n`)
  process.exit(code)
}

function parseArgs(argv: string[]): {
  cmd: string
  inFile?: string
  outFile?: string
  template?: string
  dist?: string
  open: boolean
  limit?: string
  /** extract：内嵌页面文件已存在且内容不同时覆盖 */
  force: boolean
  /** 位置参数（目前只有 icons 的搜索关键词） */
  words: string[]
} {
  const [cmd, ...rest] = argv
  if (cmd === undefined) die(2, '缺少子命令。用法见 cli.mjs --help')
  const opts: {
    inFile?: string
    outFile?: string
    template?: string
    dist?: string
    open: boolean
    limit?: string
    force: boolean
    words: string[]
  } = { open: false, force: false, words: [] }
  for (let i = 0; i < rest.length; i++) {
    const a = rest[i]!
    if (a === '--in') opts.inFile = rest[++i]
    else if (a === '--out') opts.outFile = rest[++i]
    else if (a === '--template') opts.template = rest[++i]
    else if (a === '--dist') opts.dist = rest[++i]
    else if (a === '--limit') opts.limit = rest[++i]
    else if (a === '--open') opts.open = true
    else if (a === '--force') opts.force = true
    else if (a.startsWith('--')) die(2, `未知参数「${a}」`)
    else opts.words.push(a)
  }
  return { cmd, ...opts }
}

/** 注释体防提前闭合：正文里的 --> 会截断注释块 */
function commentSafe(text: string): string {
  return text.replaceAll('-->', '——>')
}

function aiSummaryForNotes(
  fm: NotesFrontmatter,
  embeds: MdFeatures['embeds'] = [],
  demos: MdFeatures['demos'] = [],
  prerender?: Prerender,
): string {
  const lines: string[] = [
    'AI-READABLE SUMMARY (plain text, no HTML parsing needed)',
    '==========================================================',
    `Kind: ${fm.kind}${fm.type !== undefined ? ` (${fm.type})` : ''}`,
    `Date: ${fm.date}`,
    `Source: ${[fm.mr !== undefined ? `MR ${fm.mr}` : null, fm.commit !== undefined ? `commit ${fm.commit}` : null].filter(Boolean).join(' / ') || '(none)'}`,
    `Topic: ${fm.topic}`,
    `Title: ${fm.title}`,
    'Summary:',
    ...fm.summary.split('\n').map((l) => `  ${l}`),
  ]
  if (fm.changes && fm.changes.length > 0) {
    lines.push('Key changes:', ...fm.changes.map((c) => `- ${c}`))
  }
  if (fm.steps && fm.steps.length > 0) {
    lines.push('Migration steps:', ...fm.steps.map((s, i) => `${i + 1}. ${s}`))
  }
  if (embeds.length > 0) {
    // 内嵌页面原文不在 SOURCE 行范围内（文件形态存在 payload 里），extract 会把文件写回原路径
    lines.push('Embedded pages (interactive HTML, sandboxed; file-backed ones are restored by extract):')
    for (const e of embeds) {
      const file = e.src !== undefined ? prerender?.embeds[e.src] : undefined
      const where = e.src !== undefined ? e.src : 'inline'
      const size = file !== undefined ? `${file.bytes}B sha256:${file.sha256.slice(0, 12)}` : `${new TextEncoder().encode(e.html ?? '').length}B`
      lines.push(`- ${e.title} | ${where} | ${size}${e.summary !== undefined ? ` | ${e.summary}` : ''}`)
    }
  }
  if (demos.length > 0) {
    lines.push('Interactive component demos (@yuerchu/ui TSX; file-backed ones are restored by extract):')
    for (const d of demos) {
      const file = d.src !== undefined ? prerender?.demos[d.src] : prerender?.demos[`__inline__:${d.moduleId}`]
      const where = d.src !== undefined ? d.src : 'inline'
      const comps = file && file.components.length > 0 ? ` | ui:${file.components.join(',')}` : ''
      const size = file !== undefined ? ` | ${file.bytes}B` : ''
      lines.push(`- ${d.title} | ${where}${size}${comps}${d.summary !== undefined ? ` | ${d.summary}` : ''}`)
    }
  }
  lines.push('==========================================================')
  return `<!--\n${commentSafe(lines.join('\n'))}\n-->\n`
}

function aiSummaryForReport(data: ReportData): string {
  const { meta } = data
  const lines: string[] = [
    'AI-READABLE SUMMARY (plain text, no HTML parsing needed)',
    '==========================================================',
    'Type: report',
    `Title: ${meta.title}`,
    ...(meta.repo !== undefined ? [`Repo: ${meta.repo}`] : []),
    ...(meta.period ? [`Period: ${meta.period.since} ~ ${meta.period.until}`] : []),
    ...(meta.generated_at !== undefined ? [`Generated: ${meta.generated_at}`] : []),
    'Sections:',
    ...data.sections.map((s) => `- ${s.kind}${'title' in s && s.title !== undefined ? `: ${s.title}` : ''}`),
    '==========================================================',
  ]
  return `<!--\n${commentSafe(lines.join('\n'))}\n-->\n`
}

/** 旧 fat 模板逃生舱：只做 payload 注入，收尾与 chunk 路径共用 finalizeHtml */
function inject(templatePath: string, payload: Payload): string {
  if (!fs.existsSync(templatePath)) {
    die(2, `模板不存在: ${templatePath}\n（先在 viewer 仓库跑 pnpm release 产出模板）`)
  }
  const template = fs.readFileSync(templatePath, 'utf8')

  const versionMatch = template.match(/<meta name="viewer-version" content="([^"]+)"/)
  if (!versionMatch) die(2, '模板缺少 viewer-version meta——文件损坏或不是 html-notes 模板')
  if (versionMatch[1] !== VERSION) {
    die(
      2,
      `模板版本 ${versionMatch[1]} 与 CLI 版本 ${VERSION} 不符——CLI 与模板必须同一次 release 产出，请重跑 pnpm release`,
    )
  }

  const start = template.indexOf(START)
  const end = template.indexOf(END)
  if (start === -1 || end === -1 || end < start) {
    die(2, '模板缺少 payload 占位标记——文件损坏或已被手工改动')
  }

  // JSON 全量转义 `<`：一次杀死 </script>、<!-- 两类提前闭合（JSON 语义不变）
  const json = JSON.stringify(payload).replaceAll('<', '\\u003c')
  const block = `${START}\n    <script type="application/json" id="__PAYLOAD__">${json}</script>\n    ${END}`
  return template.slice(0, start) + block + template.slice(end + END.length)
}

function openFile(file: string): void {
  // Windows 下 explorer 会按默认程序打开；detach 后 CLI 立即退出
  spawn('explorer', [path.resolve(file)], { detached: true, stdio: 'ignore' }).unref()
}

function reportIssues(errors: string[], warnings: string[]): void {
  for (const w of warnings) process.stderr.write(`[警告] ${w}\n`)
  for (const e of errors) process.stderr.write(`[错误] ${e}\n`)
}

interface OutputOpts {
  outFile?: string
  open: boolean
  /** 旧 fat 模板逃生舱（--template）；缺省走 chunk 装配 */
  template?: string
  distDir: string
}

interface OutputMeta {
  aiSummary: string
  source: { text: string; mime: 'text/markdown' | 'application/json' }
  title: string
  description: string
  embedFiles?: number
  demoFiles?: number
}

/** 抽出 prerender.demos 里编译好的 System.register chunk，并把不该进 __PAYLOAD__ 的 compiled 与内联占位清掉 */
function detachCompiledDemos(prerender: Prerender): { extraChunks: string[]; demoFiles: number } {
  const extraChunks: string[] = []
  const seenModules = new Set<string>()
  const cleaned: Prerender['demos'] = {}
  let demoFiles = 0
  for (const [key, item] of Object.entries(prerender.demos)) {
    if (item.compiled !== undefined && !seenModules.has(item.moduleId)) {
      seenModules.add(item.moduleId)
      extraChunks.push(item.compiled)
    }
    if (!key.startsWith('__inline__:')) {
      const { compiled: _c, ...rest } = item
      cleaned[key] = rest
      demoFiles += 1
    }
  }
  prerender.demos = cleaned
  return { extraChunks, demoFiles }
}

function writeOut(
  payload: Payload,
  meta: OutputMeta,
  entries: Set<string>,
  opts: OutputOpts,
  extraChunks: string[] = [],
): void {
  if (opts.outFile === undefined) {
    process.stderr.write('校验通过（validate-only，未指定 --out）\n')
    return
  }
  let html: string
  if (opts.template !== undefined) {
    if (extraChunks.length > 0) {
      die(2, '包含 ::demo / :::demo 的文档仅支持默认按需装配模式，不支持 --template 旧模板')
    }
    html = inject(opts.template, payload)
  } else {
    try {
      const manifest = loadManifest(opts.distDir, VERSION)
      html = assemble({ distDir: opts.distDir, manifest, payload, entries, extraChunks })
      process.stderr.write(`装配 entries: ${[...entries].sort().join(', ')}\n`)
    } catch (e) {
      if (e instanceof AssembleError) die(2, e.message)
      throw e
    }
  }
  try {
    html = finalizeHtml({ html, version: VERSION, ...meta })
  } catch (e) {
    if (e instanceof FinalizeError) die(2, e.message)
    throw e
  }
  fs.mkdirSync(path.dirname(path.resolve(opts.outFile)), { recursive: true })
  fs.writeFileSync(opts.outFile, html)
  const kb = Math.round(fs.statSync(opts.outFile).size / 1024)
  process.stderr.write(`已生成 ${opts.outFile}（${kb}KB）\n`)
  if (opts.open) openFile(opts.outFile)
}

async function runNotes(inFile: string, opts: OutputOpts): Promise<void> {
  const source = fs.readFileSync(inFile, 'utf8')
  await preloadRenderers(source)
  const renderWarnings: string[] = []
  const render = createRenderers(path.dirname(path.resolve(inFile)), renderWarnings)
  const { errors, warnings, frontmatter, markdown, features, prerender } = validateNotesSource(source, { render })
  const total = assetTotalBytes(prerender)
  if (total > ASSET_TOTAL_WARN_BYTES) {
    warnings.push(`内联图片合计 ${(total / 1024 / 1024).toFixed(1)}MB（建议 ≤ 4MB），产物会明显变大`)
  }
  reportIssues(errors, [...warnings, ...renderWarnings])
  if (errors.length > 0 || frontmatter === null) {
    die(1, `校验未通过（${errors.length} 个错误）——修改 markdown 后重试，不要手改 HTML`)
  }
  const aiSummary = aiSummaryForNotes(frontmatter, features.embeds, features.demos, prerender)
  const { extraChunks, demoFiles } = detachCompiledDemos(prerender)
  const payload: Payload = { mode: 'notes', viewer_schema: VIEWER_SCHEMA, frontmatter, markdown, prerender }
  writeOut(
    payload,
    {
      aiSummary,
      embedFiles: Object.keys(prerender.embeds).length,
      demoFiles,
      source: { text: source, mime: 'text/markdown' },
      title: frontmatter.title,
      description: frontmatter.summary,
    },
    entriesForNotes(features),
    opts,
    extraChunks,
  )
}

async function runReport(inFile: string, opts: OutputOpts): Promise<void> {
  const source = fs.readFileSync(inFile, 'utf8')
  let data: unknown
  try {
    data = JSON.parse(source)
  } catch (e) {
    die(1, `JSON 解析失败: ${e instanceof Error ? e.message : String(e)}`)
  }
  const errors = validateReport(data)
  await preloadRenderers(source)
  const renderWarnings: string[] = []
  const render = createRenderers(path.dirname(path.resolve(inFile)), renderWarnings)
  const prerender = emptyPrerender()
  // JSON 结构通过才递归推导（嵌入 markdown 的 directive 校验也在这一步）
  const derivation = errors.length === 0 ? deriveReport(data as ReportData, { prerender, render }) : null
  const allErrors = [...errors, ...(derivation?.errors ?? [])]
  reportIssues(allErrors, [...(derivation?.warnings ?? []), ...renderWarnings])
  if (allErrors.length > 0 || derivation === null) {
    die(1, `校验未通过（${allErrors.length} 个错误）`)
  }
  const report = data as ReportData
  const { extraChunks, demoFiles } = detachCompiledDemos(prerender)
  const payload: Payload = { mode: 'report', viewer_schema: VIEWER_SCHEMA, data, prerender }
  const period = report.meta.period ? ` ${report.meta.period.since} ~ ${report.meta.period.until}` : ''
  writeOut(
    payload,
    {
      aiSummary: aiSummaryForReport(report),
      embedFiles: Object.keys(prerender.embeds).length,
      demoFiles,
      source: { text: source, mime: 'application/json' },
      title: report.meta.title,
      description: `${report.meta.title}${period}`,
    },
    derivation.entries,
    opts,
    extraChunks,
  )
}

/** 从产物的 __PAYLOAD__ JSON 无损还原源文件（只读操作，兼容 schema v1 产物） */
function runExtract(inFile: string, outFile: string | undefined, force: boolean): void {
  const html = fs.readFileSync(inFile, 'utf8')
  const m = html.match(/id="__PAYLOAD__">([\s\S]*?)<\/script>/)
  if (!m) die(2, '文件里没有 __PAYLOAD__ 数据块——不是 html-notes 产物或已损坏')
  let payload: Payload
  try {
    payload = JSON.parse(m[1]!) as Payload
  } catch (e) {
    die(2, `payload JSON 解析失败: ${e instanceof Error ? e.message : String(e)}`)
  }
  if (payload.mode === 'placeholder') die(1, '模板未注入内容（placeholder），没有可还原的源文件')
  let text: string
  let ext: string
  if (payload.mode === 'notes') {
    const fm = Object.fromEntries(Object.entries(payload.frontmatter).filter(([, v]) => v !== undefined))
    text = `---\n${YAML.stringify(fm)}---\n${payload.markdown}`
    ext = '.md'
  } else if (payload.mode === 'report') {
    text = `${JSON.stringify(payload.data, null, 2)}\n`
    ext = '.json'
  } else {
    die(2, `未知 payload mode: ${(payload as { mode: string }).mode}`)
  }
  if (outFile === undefined) {
    process.stdout.write(text)
    const nEmbed = Object.keys(payload.prerender?.embeds ?? {}).length
    const nDemo = Object.keys(payload.prerender?.demos ?? {}).length
    if (nEmbed > 0 || nDemo > 0) {
      process.stderr.write(
        `[提示] 产物里有 ${nEmbed} 个内嵌页面、${nDemo} 个交互组件文件，输出到 stdout 时不还原；加 --out 才会写回\n`,
      )
    }
    return
  }
  if (!outFile.endsWith(ext)) process.stderr.write(`[警告] 该产物的源文件类型是 ${ext}，输出文件名后缀不符\n`)
  // 附带文件（embeds .html + demos .tsx）：先全部校验能不能写，再一起落盘——不留下半套
  const attached: Array<{ kind: string; src: string; content: string; sha256: string }> = [
    ...Object.entries(payload.prerender?.embeds ?? {}).map(([src, f]) => ({
      kind: '内嵌页面',
      src,
      content: f.html,
      sha256: f.sha256,
    })),
    ...Object.entries(payload.prerender?.demos ?? {}).map(([src, f]) => ({
      kind: '交互组件',
      src,
      content: f.tsx,
      sha256: f.sha256,
    })),
  ]
  const baseDir = path.dirname(path.resolve(outFile))
  const plan: { target: string; content: string; src: string; kind: string }[] = []
  for (const file of attached) {
    let decoded = file.src
    try {
      decoded = decodeURIComponent(file.src)
    } catch {
      // 原样当路径
    }
    const target = path.resolve(baseDir, decoded)
    if (path.relative(baseDir, target).startsWith('..')) {
      die(2, `${file.kind}「${file.src}」在输出目录之外（${target}）——请把 --out 放到与原 md 相同的目录层级后重试`)
    }
    const bytes = Buffer.from(file.content, 'utf8')
    if (createHash('sha256').update(bytes).digest('hex') !== file.sha256) {
      die(2, `${file.kind}「${file.src}」的内容与记录的 sha256 不符——产物被改动或损坏`)
    }
    if (fs.existsSync(target) && !fs.readFileSync(target).equals(bytes) && !force) {
      die(1, `${file.kind}「${file.src}」的目标文件已存在且内容不同：${target}\n不会覆盖；确认要覆盖请加 --force`)
    }
    plan.push({ target, content: file.content, src: file.src, kind: file.kind })
  }
  fs.mkdirSync(baseDir, { recursive: true })
  fs.writeFileSync(outFile, text)
  for (const p of plan) {
    fs.mkdirSync(path.dirname(p.target), { recursive: true })
    fs.writeFileSync(p.target, p.content)
  }
  process.stderr.write(
    `已还原 ${outFile}（${payload.mode}，viewer_schema v${payload.viewer_schema}）` +
      (plan.length > 0 ? `，附带文件 ${plan.length} 个: ${plan.map((p) => p.src).join(', ')}` : '') +
      '\n',
  )
}

/**
 * `icons [关键词]`：查 `:icon[…]` 能用的图标名。1000 个名字不可能背下来也放不进 skill，
 * 写错名字时 notes/validate 会给近似建议，这里是主动查询的入口。
 */
async function runIcons(words: string[], limitRaw: string | undefined): Promise<void> {
  const { ICON_COUNT, searchIcons } = await loadIcons()
  const limit = limitRaw === undefined ? 20 : Number.parseInt(limitRaw, 10)
  if (!Number.isInteger(limit) || limit <= 0) die(2, `--limit 必须是正整数，实际「${limitRaw}」`)
  if (words.length === 0) {
    process.stdout.write(
      `共 ${ICON_COUNT} 个图标（@keyline-icons，stroke 风格）。\n` +
        '用法: cli.mjs icons <关键词> [--limit N]，例如 icons check / icons arrow right\n' +
        '写法: 正文里 :icon[circle-check]{v=success}；容器上 :::tldr{variant=risk icon=flame}\n',
    )
    return
  }
  const query = words.join(' ')
  const hits = searchIcons(query, limit)
  if (hits.length === 0) {
    die(1, `没有匹配「${query}」的图标（共 ${ICON_COUNT} 个）——换个英文关键词试试，如 check / alert / arrow / file`)
  }
  process.stdout.write(`${hits.map((n) => `:icon[${n}]`).join('\n')}\n`)
  process.stderr.write(`${hits.length} 个匹配「${query}」${hits.length === limit ? `（--limit ${limit} 截断）` : ''}\n`)
}

/** `ui [关键词|组件名]`：查询 `::demo` 可用的 `@yuerchu/ui` 白名单组件与 props 契约。 */
function runUi(words: string[], limitRaw: string | undefined): void {
  const limit = limitRaw === undefined ? 15 : Number.parseInt(limitRaw, 10)
  if (!Number.isInteger(limit) || limit <= 0) die(2, `--limit 必须是正整数，实际「${limitRaw}」`)
  if (words.length === 0) {
    process.stdout.write(`${formatCatalogIndex()}\n`)
    return
  }
  const query = words.join(' ')
  const { exact, matches } = queryUiCatalog(query, limit)
  if (exact) {
    process.stdout.write(`${formatComponentDetail(exact)}\n`)
    return
  }
  if (matches.length === 0) {
    die(1, `没有匹配「${query}」的 @yuerchu/ui 白名单组件（共 ${UI_COMPONENT_COUNT} 个）——运行 \`cli.mjs ui\` 查看全部`)
  }
  if (matches.length === 1) {
    process.stdout.write(`${formatComponentDetail(matches[0]!)}\n`)
    return
  }
  const lines = matches.map(
    (m) => `${m.slug.padEnd(20)} [${m.category}] ${m.exports.map((e) => e.name).join(', ')}\n  ${m.summary}`,
  )
  process.stdout.write(`${lines.join('\n')}\n`)
  process.stderr.write(`${matches.length} 个匹配「${query}」——指定具体组件名可查看完整 props\n`)
}

const args = parseArgs(process.argv.slice(2))

if (args.cmd === '--version' || args.cmd === 'version') {
  process.stdout.write(`html-notes CLI ${VERSION} (viewer_schema v${VIEWER_SCHEMA})\n`)
  process.exit(0)
}
if (args.cmd === '--help' || args.cmd === 'help') {
  process.stdout.write(
    'html-notes CLI\n' +
      '  notes    --in <notes.md>  --out <out.html> [--open]   markdown 须知 → 单文件 HTML\n' +
      '  report   --in <data.json> --out <out.html> [--open]   报表 JSON → 单文件 HTML\n' +
      '  validate --in <file>                                  只校验不产出\n' +
      '  extract  --in <out.html> [--out <src.md|.json>] [--force]  从产物无损还原源文件（缺 --out 写 stdout；附带 .html/.tsx 写回原相对路径，已存在且不同需 --force）\n' +
      '  icons    [关键词] [--limit N]                         搜索 :icon[…] 可用的图标名\n' +
      '  ui       [组件名|关键词] [--limit N]                  查询 ::demo 可用的 @yuerchu/ui 白名单组件与 props\n' +
      '  --dist <dir>      chunk 库目录（默认 = cli.mjs 所在目录）\n' +
      '  --template <html> 旧 fat 模板逃生舱\n' +
      '  --version\n',
  )
  process.exit(0)
}

if (args.cmd === 'icons') {
  await runIcons(args.words, args.limit)
  process.exit(0)
}

if (args.cmd === 'ui') {
  runUi(args.words, args.limit)
  process.exit(0)
}

if (args.inFile === undefined) die(2, '缺少 --in')
const outputOpts: OutputOpts = {
  outFile: args.outFile,
  open: args.open,
  template: args.template,
  distDir: args.dist ?? cliDir,
}

switch (args.cmd) {
  case 'notes':
    await runNotes(args.inFile, outputOpts)
    break
  case 'report':
    await runReport(args.inFile, outputOpts)
    break
  case 'validate':
    if (args.inFile.endsWith('.md')) await runNotes(args.inFile, { ...outputOpts, outFile: undefined })
    else await runReport(args.inFile, { ...outputOpts, outFile: undefined })
    break
  case 'extract':
    runExtract(args.inFile, args.outFile, args.force)
    break
  default:
    die(2, `未知子命令「${args.cmd}」。合法: notes | report | validate | extract | icons | ui | --version`)
}
