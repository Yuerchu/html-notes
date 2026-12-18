// release：chunk 库 + 过渡期 fat 模板 + 打包 CLI → 拷入输出目录（默认 ~/.claude/tools/html-notes/）。
// CLI / manifest / shell 三者同版本号（package.json version），任一不符 CLI exit 2。
import { execSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { buildCli } from './build-cli.mjs'

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const pkg = JSON.parse(fs.readFileSync(path.join(rootDir, 'package.json'), 'utf8'))
const version = pkg.version

// 0. 沙箱与 CSP 兼容门禁：产物会被 IM 文件预览装进 sandbox（无 allow-same-origin）iframe
//    与禁止 'unsafe-eval' 的严格 CSP WebView（2026-08-27 Lark 桌面端 localStorage 事故；
//    2026-12-07 Lark 移动端 new Function 被 CSP 拦截导致 :::form 所有字段误报 JS 保留字）。
//    约束：
//    - src 内禁止 import 上游 useTheme（用 @/lib/use-safe-theme）；
//    - localStorage 只允许出现在下列白名单文件（每处访问须 try/catch）；
//    - src 内禁止任何动态代码求值（new Function / Function() / eval()）。
const STORAGE_ALLOWED = new Set(['src/lib/use-safe-theme.ts', 'src/components/checklist.tsx', 'src/lib/host.ts'])
function* walkSrc(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name)
    if (e.isDirectory()) yield* walkSrc(p)
    else if (/\.(ts|tsx)$/.test(e.name)) yield p
  }
}
/** 剥离注释与字符串字面量，避免文案/正则常量里的 eval/Function 误报 */
function stripCommentsAndStrings(code) {
  return code.replace(
    /\/\*[\s\S]*?\*\/|\/\/[^\n]*|'(?:\\.|[^'\\\n])*'|"(?:\\.|[^"\\\n])*"|`(?:\\.|[^`\\])*`/g,
    ' ',
  )
}
{
  const violations = []
  for (const file of walkSrc(path.join(rootDir, 'src'))) {
    const rel = path.relative(rootDir, file).replaceAll('\\', '/')
    const code = fs.readFileSync(file, 'utf8')
    const stripped = stripCommentsAndStrings(code)
    if (/\buseTheme\b/.test(code) && rel !== 'src/lib/use-safe-theme.ts') {
      violations.push(`${rel}: 引用了上游 useTheme——沙箱 iframe 下裸 localStorage 会炸，改用 @/lib/use-safe-theme`)
    }
    // 只匹配代码形态的属性访问（localStorage. / localStorage[），注释里提及不算
    if (/localStorage\s*[.[]/.test(stripped) && !STORAGE_ALLOWED.has(rel)) {
      violations.push(`${rel}: 出现 localStorage 访问——沙箱兼容访问只允许在 ${[...STORAGE_ALLOWED].join(', ')}（须 try/catch）`)
    }
    if (/\bnew\s+Function\s*\(|(?<![\w.$])(?:Function|eval)\s*\(/.test(stripped)) {
      violations.push(`${rel}: 出现 eval / Function 动态求值——Lark 移动端等禁用 unsafe-eval 的 CSP WebView 会直接抛 EvalError`)
    }
  }
  if (violations.length > 0) {
    for (const v of violations) console.error(`[release] 沙箱兼容门禁: ${v}`)
    process.exit(1)
  }
}
console.log('[release] 表单表达式与 CSP 无 eval 回归测试…')
execSync('node scripts/test-form-expr.mjs', { cwd: rootDir, stdio: 'inherit' })

// 1. 过渡期 fat 模板（先建——vite build 会清空 dist/，必须在 chunk 库之前跑；
//    S5 对照回归全绿后删除本步与 --template）
const indexHtml = path.join(rootDir, 'index.html')
const html = fs.readFileSync(indexHtml, 'utf8')
const stamped = html.replace(/<meta name="viewer-version" content="[^"]*"/, `<meta name="viewer-version" content="${version}"`)
if (stamped !== html) fs.writeFileSync(indexHtml, stamped)
console.log(`[release] v${version} 构建 fat 模板（过渡期）…`)
execSync('pnpm build', { cwd: rootDir, stdio: 'inherit' })

// 2. chunk 库（组件 css 收集 / base.css / icons.json / manifest / shell）
console.log('[release] 构建 chunk 库…')
execSync('node scripts/build-lib.mjs', { cwd: rootDir, stdio: 'inherit' })

// 3. 打包 CLI（esbuild 单文件 ESM，零 node_modules；命令在 build-cli.mjs 与 fixture 脚本共用）
console.log('[release] 打包 CLI…')
buildCli('dist/cli.mjs')

// 4. 拷入输出目录（默认 ~/.claude/tools/html-notes/，可用 HTML_NOTES_DIST_DIR 覆盖）
const dest = process.env.HTML_NOTES_DIST_DIR ?? path.join(os.homedir(), '.claude', 'tools', 'html-notes')
fs.rmSync(path.join(dest, 'chunks'), { recursive: true, force: true })
fs.rmSync(path.join(dest, 'css'), { recursive: true, force: true })
for (const d of ['chunks', 'css', 'templates']) {
  fs.mkdirSync(path.join(dest, d), { recursive: true })
}
const libDir = path.join(rootDir, 'dist', 'lib')
for (const f of fs.readdirSync(path.join(libDir, 'chunks'))) {
  fs.copyFileSync(path.join(libDir, 'chunks', f), path.join(dest, 'chunks', f))
}
for (const f of fs.readdirSync(path.join(libDir, 'css'))) {
  fs.copyFileSync(path.join(libDir, 'css', f), path.join(dest, 'css', f))
}
fs.copyFileSync(path.join(libDir, 'manifest.json'), path.join(dest, 'manifest.json'))
fs.copyFileSync(path.join(libDir, 'shell.html'), path.join(dest, 'shell.html'))
fs.copyFileSync(path.join(rootDir, 'dist', 'index.html'), path.join(dest, 'templates', 'viewer.html'))
fs.copyFileSync(path.join(rootDir, 'dist', 'cli.mjs'), path.join(dest, 'cli.mjs'))

// 5. 拷贝完整性复核（sha256 对 manifest）
const manifest = JSON.parse(fs.readFileSync(path.join(dest, 'manifest.json'), 'utf8'))
for (const [file, meta] of Object.entries(manifest.chunks)) {
  const sha = createHash('sha256').update(fs.readFileSync(path.join(dest, 'chunks', file))).digest('hex')
  if (sha !== meta.sha256) {
    console.error(`[release] 拷贝后校验失败: chunks/${file}`)
    process.exit(1)
  }
}

// 6. 体积断言：三个场景样例经装配后的产物必须显著小于 fat 模板（超线 = 剥离机制退化）
const sizeKB = (p) => Math.round(fs.statSync(p).size / 1024)
const checkDir = path.join(rootDir, 'temp', 'size-check')
fs.rmSync(checkDir, { recursive: true, force: true })
fs.mkdirSync(checkDir, { recursive: true })
fs.writeFileSync(
  path.join(checkDir, 'plain.md'),
  '---\ntype: doc\ntitle: t\ntopic: size-check-plain\ndate: 2026-01-01\nsummary: s\n---\n\n## A\n\ntext\n',
)
fs.copyFileSync(path.join(rootDir, 'src', 'fixtures', 'notes.md'), path.join(checkDir, 'code.md'))
// fixture 引用 ./sample.png 与 ./demo.html（图片、内嵌页面都相对 md 目录解析）
for (const f of ['sample.png', 'demo.html']) {
  fs.copyFileSync(path.join(rootDir, 'src', 'fixtures', f), path.join(checkDir, f))
}
fs.writeFileSync(
  path.join(checkDir, 'report.json'),
  JSON.stringify({
    schema_version: 1,
    meta: { title: 't' },
    sections: [
      { kind: 'kpi-row', items: [{ title: 'a', value: 1 }] },
      { kind: 'bar-monthly', data: [{ m: '1', v: 1 }], x: 'm', series: [{ key: 'v' }] },
      { kind: 'lorenz', points: [{ x: 0, y: 0 }, { x: 1, y: 1 }] },
      { kind: 'heatmap', days: [{ date: '2026-01-01', count: 1 }] },
    ],
  }),
)
const LIMITS = [
  ['plain.md', 'notes', 1638],
  ['code.md', 'notes', 2048],
  ['report.json', 'report', 2458],
]
const fatKB = sizeKB(path.join(dest, 'templates', 'viewer.html'))
for (const [file, cmd, limitKB] of LIMITS) {
  const out = path.join(checkDir, `${file}.html`)
  execSync(`node "${path.join(dest, 'cli.mjs')}" ${cmd} --in "${path.join(checkDir, file)}" --out "${out}"`, {
    cwd: rootDir,
    stdio: ['ignore', 'ignore', 'inherit'],
  })
  const kb = sizeKB(out)
  if (kb > fatKB) {
    console.error(`[release] 体积断言失败: ${file} 装配产物 ${kb}KB 超过 fat 模板 ${fatKB}KB——剥离机制失效`)
    process.exit(1)
  }
  if (kb > limitKB) console.warn(`[release] 警告: ${file} 装配产物 ${kb}KB 超过预警线 ${limitKB}KB`)
  console.log(`[release]   体积: ${file} → ${kb}KB（预警线 ${limitKB}KB）`)
}
const chunksKB = fs
  .readdirSync(path.join(dest, 'chunks'))
  .reduce((s, f) => s + fs.statSync(path.join(dest, 'chunks', f)).size, 0)
console.log('[release] ::demo / 正文组件族与门禁回归测试…')
execSync('node scripts/test-demo.mjs', { cwd: rootDir, stdio: 'inherit' })
console.log(`[release] 完成: ${dest}`)
console.log(
  `[release]   cli.mjs ${sizeKB(path.join(dest, 'cli.mjs'))}KB · shell ${sizeKB(path.join(dest, 'shell.html'))}KB · ` +
    `chunks ${Math.round(chunksKB / 1024)}KB(${Object.keys(manifest.chunks).length} 个) · fat 模板 ${sizeKB(path.join(dest, 'templates', 'viewer.html'))}KB · v${version}`,
)
