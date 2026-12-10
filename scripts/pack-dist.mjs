// 预构建分发包：release 产物（编译后的 chunk 库 + CLI）+ LICENSE/NOTICE/README 打成 zip。
// 解压到任意目录即可直接运行 `node cli.mjs ...`（仅需 Node.js ≥ 22.18，零 node_modules）。
//
// 许可证：html-notes 与 @yuerchu/ui 均按 Apache-2.0 开源。
//
// 用法: pnpm release && pnpm pack:dist  → dist/html-notes-<version>.zip
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const version = JSON.parse(fs.readFileSync(path.join(rootDir, 'package.json'), 'utf8')).version
const libDir = path.join(rootDir, 'dist', 'lib')
const cliFile = path.join(rootDir, 'dist', 'cli.mjs')
const licenseFile = path.join(rootDir, 'LICENSE')

for (const f of [path.join(libDir, 'manifest.json'), cliFile, licenseFile]) {
  if (!fs.existsSync(f)) throw new Error(`缺少 ${f}——先跑 pnpm release`)
}
const manifest = JSON.parse(fs.readFileSync(path.join(libDir, 'manifest.json'), 'utf8'))
if (manifest.version !== version) {
  throw new Error(`manifest ${manifest.version} 与 package.json ${version} 不符，先 pnpm release`)
}

/* 1. 汇总全部 entry 所需的 chunk 与 css */
const keptChunks = new Set()
const keptCss = new Set()
for (const e of Object.values(manifest.entries)) {
  e.chunks.forEach((c) => keptChunks.add(c))
  e.css.forEach((c) => keptCss.add(c))
}

/* 2. staging 目录（平铺布局，解压到任意目录即用） */
const stageName = `html-notes-${version}`
const stage = path.join(rootDir, 'dist', stageName)
fs.rmSync(stage, { recursive: true, force: true })
for (const d of ['chunks', 'css']) fs.mkdirSync(path.join(stage, d), { recursive: true })

fs.copyFileSync(cliFile, path.join(stage, 'cli.mjs'))
fs.writeFileSync(path.join(stage, 'manifest.json'), JSON.stringify(manifest, null, 2))
fs.copyFileSync(path.join(libDir, 'shell.html'), path.join(stage, 'shell.html'))
for (const f of keptChunks) fs.copyFileSync(path.join(libDir, 'chunks', f), path.join(stage, 'chunks', f))
for (const f of keptCss) fs.copyFileSync(path.join(libDir, 'css', f), path.join(stage, 'css', f))
fs.copyFileSync(licenseFile, path.join(stage, 'LICENSE'))
for (const f of ['README.md', 'NOTICE.md']) {
  const text = fs.readFileSync(path.join(rootDir, 'scripts', 'dist-assets', f), 'utf8').replaceAll('{{version}}', version)
  fs.writeFileSync(path.join(stage, f), text)
}

/* 3. 自检：分发包里的库必须能装配三类样例（与 release 的 size-check 同源） */
const check = path.join(rootDir, 'temp', 'size-check')
const samples = [
  ['plain.md', 'notes'],
  ['code.md', 'notes'],
  ['report.json', 'report'],
]
for (const [file, cmd] of samples) {
  const out = path.join(rootDir, 'dist', `${stageName}-check-${file}.html`)
  execFileSync('node', [path.join(stage, 'cli.mjs'), cmd, '--in', path.join(check, file), '--out', out], {
    stdio: ['ignore', 'ignore', 'inherit'],
  })
  fs.rmSync(out)
}

/* 4. zip：Windows 用自带的 PowerShell Compress-Archive，其他系统用 zip */
const zip = path.join(rootDir, 'dist', `${stageName}.zip`)
fs.rmSync(zip, { force: true })
if (process.platform === 'win32') {
  execFileSync('powershell', [
    '-NoProfile',
    '-Command',
    `Compress-Archive -Path "${stage}\\*" -DestinationPath "${zip}" -CompressionLevel Optimal`,
  ])
} else {
  execFileSync('zip', ['-qr9', zip, '.'], { cwd: stage })
}

const sizeKB = (p) => Math.round(fs.statSync(p).size / 1024)
const chunksKB = Math.round([...keptChunks].reduce((s, f) => s + manifest.chunks[f].bytes, 0) / 1024)
console.log(
  `[pack-dist] ${zip}（${sizeKB(zip)}KB）\n` +
    `  entries ${Object.keys(manifest.entries).length} · chunks ${keptChunks.size}（${chunksKB}KB）· css ${keptCss.size} · cli ${sizeKB(cliFile)}KB\n` +
    `  三类样例经分发包装配自检通过`,
)

/* 5. Antigravity 预览插件分发包：plugins/antigravity → dist/html-notes-antigravity-plugin-<version>.zip */
const pluginSrcDir = path.join(rootDir, 'plugins', 'antigravity')
if (fs.existsSync(path.join(pluginSrcDir, 'plugin.json'))) {
  execFileSync('node', [path.join(rootDir, 'scripts', 'build-antigravity-plugin.mjs')], {
    cwd: rootDir,
    stdio: 'inherit',
  })
  const pluginStageName = `html-notes-antigravity-plugin-${version}`
  const pluginStage = path.join(rootDir, 'dist', pluginStageName)
  fs.rmSync(pluginStage, { recursive: true, force: true })
  for (const d of ['assets', 'dist']) fs.mkdirSync(path.join(pluginStage, d), { recursive: true })
  for (const f of ['plugin.json', 'mcp_config.json', 'server.mjs', 'README.md']) {
    fs.copyFileSync(path.join(pluginSrcDir, f), path.join(pluginStage, f))
  }
  fs.copyFileSync(path.join(pluginSrcDir, 'assets', 'logo.svg'), path.join(pluginStage, 'assets', 'logo.svg'))
  fs.copyFileSync(path.join(pluginSrcDir, 'dist', 'viewer.html'), path.join(pluginStage, 'dist', 'viewer.html'))
  fs.copyFileSync(licenseFile, path.join(pluginStage, 'LICENSE'))

  const pluginZip = path.join(rootDir, 'dist', `${pluginStageName}.zip`)
  fs.rmSync(pluginZip, { force: true })
  if (process.platform === 'win32') {
    execFileSync('powershell', [
      '-NoProfile',
      '-Command',
      `Compress-Archive -Path "${pluginStage}\\*" -DestinationPath "${pluginZip}" -CompressionLevel Optimal`,
    ])
  } else {
    execFileSync('zip', ['-qr9', pluginZip, '.'], { cwd: pluginStage })
  }
  console.log(`[pack-dist] ${pluginZip}（${sizeKB(pluginZip)}KB）`)
}
