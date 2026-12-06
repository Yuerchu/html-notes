// 重生 dev fixture 的预渲染快照：跑一遍 CLI（validate 路径即可填表），把 payload.prerender
// 写进 src/fixtures/notes.prerender.json。改 notes.md 里的公式/mermaid/图片后必须重跑，
// 否则 pnpm dev 会报「未预渲染」。
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { execFileSync } from 'node:child_process'
import { buildCli } from './build-cli.mjs'

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const cli = buildCli('temp/gen-fixture/cli.mjs')
const fixture = path.join(rootDir, 'src', 'fixtures', 'notes.md')
const out = path.join(rootDir, 'temp', 'gen-fixture', 'notes.html')

// 需要 chunk 库才能装配：优先 dist/lib（本地刚 build-lib），退回已 release 的 ~/.claude 目录
const distCandidates = [
  path.join(rootDir, 'dist', 'lib'),
  process.env.HTML_NOTES_DIST_DIR ?? path.join(process.env.HOME ?? process.env.USERPROFILE ?? '', '.claude', 'tools', 'html-notes'),
]
const dist = distCandidates.find((d) => fs.existsSync(path.join(d, 'manifest.json')))
if (!dist) throw new Error('找不到 chunk 库（先跑 node scripts/build-lib.mjs）')

execFileSync('node', [cli, 'notes', '--in', fixture, '--out', out, '--dist', dist], { stdio: ['ignore', 'ignore', 'inherit'] })
const html = fs.readFileSync(out, 'utf8')
const json = html.match(/id="__PAYLOAD__">([\s\S]*?)<\/script>/)?.[1]
if (!json) throw new Error('产物缺 __PAYLOAD__')
const payload = JSON.parse(json)
const target = path.join(rootDir, 'src', 'fixtures', 'notes.prerender.json')
fs.writeFileSync(target, `${JSON.stringify(payload.prerender, null, 2)}\n`)
const counts = Object.entries(payload.prerender).map(([k, v]) => `${k} ${Object.keys(v).length}`).join(' · ')
console.log(`[gen-fixture-prerender] 写入 ${path.relative(rootDir, target)}（${counts}）`)
