// 打包 CLI（esbuild 单文件 ESM，零 node_modules）。release.mjs 与 gen-fixture-prerender.mjs 共用。
// katex / beautiful-mermaid(+elkjs) 随 CLI 打包（约 +3.5MB，Node 侧无所谓）；浏览器 chunk 不带。
import { execSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

export function buildCli(outFile = 'dist/cli.mjs') {
  const version = JSON.parse(fs.readFileSync(path.join(rootDir, 'package.json'), 'utf8')).version
  execSync(
    [
      'pnpm exec esbuild cli/cli.ts',
      '--bundle',
      '--format=esm',
      '--platform=node',
      '--target=node22',
      `--outfile=${outFile}`,
      `--define:__VERSION__='"${version}"'`,
      // yaml 等 CJS 依赖打进 ESM bundle 后的 require shim
      `"--banner:js=import { createRequire as __cr } from 'node:module'; const require = __cr(import.meta.url);"`,
      '--alias:@=./src',
      '--log-level=warning',
    ].join(' '),
    { cwd: rootDir, stdio: 'inherit', shell: true },
  )
  return path.join(rootDir, outFile)
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  buildCli(process.argv[2])
}
