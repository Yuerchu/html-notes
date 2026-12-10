// 构建 Antigravity MCP App 插件单文件前端：plugins/antigravity/src/viewer.tsx → plugins/antigravity/dist/viewer.html。
// - 将 @yuerchu/ui 与插件样式打包成一份 CSS，改写 :root 为 :host/.hp-root 以便在 Shadow Root 内原生生效；
// - 与被预览的目标 HTML 文档完全隔离（零样式串扰，零外部依赖）。
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const pluginDir = path.join(rootDir, 'plugins', 'antigravity')
const entry = path.join(pluginDir, 'src', 'viewer.tsx')
const distDir = path.join(pluginDir, 'dist')
const pkg = JSON.parse(fs.readFileSync(path.join(rootDir, 'package.json'), 'utf8'))

fs.mkdirSync(distDir, { recursive: true })

// 同步版本号到 plugin.json 与 server.mjs
const pluginManifestPath = path.join(pluginDir, 'plugin.json')
const pluginManifest = JSON.parse(fs.readFileSync(pluginManifestPath, 'utf8'))
if (pluginManifest.version !== pkg.version) {
  pluginManifest.version = pkg.version
  fs.writeFileSync(pluginManifestPath, JSON.stringify(pluginManifest, null, 2) + '\n', 'utf8')
}

const res = await build({
  entryPoints: [entry],
  bundle: true,
  minify: true,
  format: 'iife',
  jsx: 'automatic',
  target: ['chrome120'],
  platform: 'browser',
  outdir: distDir,
  entryNames: '_bundle',
  write: false,
  define: {
    'process.env.NODE_ENV': '"production"',
  },
  plugins: [
    {
      name: 'nv-alias-and-strip-pinyin',
      setup(b) {
        b.onResolve({ filter: /^@\// }, (args) => ({
          path: path.join(rootDir, 'src', args.path.slice(2)),
        }))
        // 避免把 yuerchu-ui 的动态 pinyin-pro 字典带进单文件包
        b.onLoad({ filter: /[\\/]@yuerchu[\\/]ui[\\/]src[\\/]lib[\\/]pinyin\.ts$/ }, () => ({
          contents: 'export async function loadPinyin(){return {match:()=>null}}',
          loader: 'ts',
        }))
      },
    },
  ],
})

const jsFile = res.outputFiles.find((f) => f.path.endsWith('.js'))
const cssFile = res.outputFiles.find((f) => f.path.endsWith('.css'))
if (!jsFile) throw new Error('[build-plugin] 未产出 JS bundle')

/**
 * 将 @yuerchu/ui tokens.css 里的 :root 选择器改写为 Shadow Root 兼容形态，
 * 使 light / dark 主题变量与语义 token 在 Shadow DOM 内 100% 生效。
 */
function rewriteCssForShadowDom(rawCss) {
  return rawCss
    .replace(/:root\[data-theme=(["']?)dark\1\]/g, ':host([data-theme="dark"]),.hp-root[data-theme="dark"]')
    .replace(/:root\[data-theme=(["']?)light\1\]/g, ':host([data-theme="light"]),.hp-root[data-theme="light"]')
    .replace(
      /:root:not\(\[data-theme=(["']?)light\1\]\)/g,
      ':host(:not([data-theme="light"])),.hp-root:not([data-theme="light"])',
    )
    .replace(/:root\b/g, ':host,.hp-root')
}

const css = rewriteCssForShadowDom(cssFile?.text ?? '').replace(/<\/script/gi, '<\\/script')
const js = jsFile.text.replace(/<\/script/gi, '<\\/script')

const html = `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>HTML Notes Preview</title>
<style>html,body{margin:0;padding:0;width:100%;height:100%;}</style>
<script type="text/css" id="__HP_SHADOW_CSS__">${css}</script>
</head>
<body>
<script>${js}</script>
</body>
</html>
`

const outPath = path.join(distDir, 'viewer.html')
fs.writeFileSync(outPath, html, 'utf8')
console.log(
  `[build-plugin] ${outPath} (${Math.round(Buffer.byteLength(html, 'utf8') / 1024)}KB · css ${Math.round(Buffer.byteLength(css, 'utf8') / 1024)}KB · js ${Math.round(Buffer.byteLength(js, 'utf8') / 1024)}KB)`,
)

// 门禁：校验所有 MCP 工具全限定名 `mcp_<plugin>_<server>_<tool>` 满足 Antigravity 64 字符规则
// （超长会被宿主静默丢进 disabledTools，导致前端调用全部报失败）
const mcpConfig = JSON.parse(fs.readFileSync(path.join(pluginDir, 'mcp_config.json'), 'utf8'))
const serverKeys = Object.keys(mcpConfig.mcpServers ?? {})
if (serverKeys.length === 0) throw new Error('[build-plugin] mcp_config.json 未声明 mcpServers')
const probeInput =
  JSON.stringify({
    jsonrpc: '2.0',
    id: 1,
    method: 'initialize',
    params: { protocolVersion: '2025-03-26', capabilities: {}, clientInfo: { name: 'gate', version: '0.0.0' } },
  }) +
  '\n' +
  JSON.stringify({ jsonrpc: '2.0', id: 2, method: 'tools/list' }) +
  '\n'
const probeOut = execFileSync('node', [path.join(pluginDir, 'server.mjs')], {
  input: probeInput,
  encoding: 'utf8',
})
const toolsResp = probeOut
  .trim()
  .split('\n')
  .map((line) => JSON.parse(line))
  .find((m) => m.id === 2)
const tools = toolsResp?.result?.tools ?? []
if (tools.length === 0) throw new Error('[build-plugin] server.mjs tools/list 返回空')
const FULL_NAME_RE = /^[a-zA-Z0-9_-]{1,64}$/
for (const serverKey of serverKeys) {
  for (const tool of tools) {
    const fullName = `mcp_${pluginManifest.name}_${serverKey}_${tool.name}`
    if (!FULL_NAME_RE.test(fullName)) {
      throw new Error(
        `[build-plugin] MCP 工具全名超长或含非法字符（${fullName.length}/64）：${fullName}——缩短 plugin/server/tool 名称`,
      )
    }
  }
}
console.log(
  `[build-plugin] MCP 工具名门禁通过（${tools.map((t) => `${t.name}:${`mcp_${pluginManifest.name}_${serverKeys[0]}_${t.name}`.length}/64`).join(', ')}）`,
)
