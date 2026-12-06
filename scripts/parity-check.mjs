// S5 对照：同一 fixture 分别经 fat 模板注入与 chunk 装配产两份 HTML 到 temp/parity/，
// 静态断言（payload/AI 摘要一致）在本脚本；DOM/交互对照由 Playwright（MCP 或手动）
// 对两份产物跑同一套检查清单（见 README「对照回归」）。
import { execSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const dest = process.env.HTML_NOTES_DIST_DIR ?? path.join(os.homedir(), '.claude', 'tools', 'html-notes')
const outDir = path.join(rootDir, 'temp', 'parity')
fs.rmSync(outDir, { recursive: true, force: true })
fs.mkdirSync(outDir, { recursive: true })

const cli = path.join(dest, 'cli.mjs')
const fixture = path.join(rootDir, 'src', 'fixtures', 'notes.md')

execSync(`node "${cli}" notes --in "${fixture}" --out "${path.join(outDir, 'assembled.html')}"`, {
  stdio: ['ignore', 'ignore', 'inherit'],
})
execSync(
  `node "${cli}" notes --in "${fixture}" --out "${path.join(outDir, 'fat.html')}" --template "${path.join(dest, 'templates', 'viewer.html')}"`,
  { stdio: ['ignore', 'ignore', 'inherit'] },
)

const read = (f) => fs.readFileSync(path.join(outDir, f), 'utf8')
const assembled = read('assembled.html')
const fat = read('fat.html')

const payloadOf = (html) => html.match(/id="__PAYLOAD__">([\s\S]*?)<\/script>/)?.[1]
// 第 1 行是索引注释（含行号，两条路径 head 长度不同故必然不等），从第 2 行起截首个注释块
const summaryOf = (html) => {
  const s = html.indexOf('\n') + 1
  return html.slice(s, html.indexOf('-->', s) + 3)
}
const sourceOf = (html) => html.match(/id="__SOURCE__">\n([\s\S]*?)\n<\/script>/)?.[1]

let failed = false
if (payloadOf(assembled) !== payloadOf(fat)) {
  console.error('[parity] FAIL: 两份产物 payload 不一致')
  failed = true
}
if (summaryOf(assembled) !== summaryOf(fat)) {
  console.error('[parity] FAIL: AI-READABLE 摘要不一致')
  failed = true
}
if (sourceOf(assembled) === undefined || sourceOf(assembled) !== sourceOf(fat)) {
  console.error('[parity] FAIL: __SOURCE__ 源码块缺失或不一致')
  failed = true
}
if (!failed) {
  console.log(
    `[parity] 静态断言通过。产物: ${outDir}\n` +
      `  assembled ${Math.round(assembled.length / 1024)}KB vs fat ${Math.round(fat.length / 1024)}KB\n` +
      '  DOM/交互对照: 用 Playwright 对两份产物各跑一遍——h2 数量、tabs 切换、checklist 勾选\n' +
      '  +localStorage key、表格排序(:num 数值)、shiki/图标、暗色切换、零外部请求。',
  )
}
process.exit(failed ? 1 : 0)
