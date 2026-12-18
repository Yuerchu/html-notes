import { createHash } from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { PLAIN, resolveLanguage } from '@/highlight/languages'
import type { Prerender } from '@/runtime/directives'
import type { PrerenderRenderers } from '@/runtime/mapper'
import { ASSET_MAX_BYTES, contentKey, IMAGE_EXT_MIME, dataUriBytes } from '@/runtime/prerender'

/**
 * CLI 侧预渲染器：公式（KaTeX → MathML）、Mermaid（beautiful-mermaid → SVG）、
 * 代码块（Shiki → 双主题 HTML + 单个 material 文件图标）、图片（本地文件 → data URI）。
 * 浏览器 chunk 一个字节都不带这些依赖（build-lib 断言）。
 *
 * katex / beautiful-mermaid(+elkjs 1.5MB) / shiki(+grammars) 走动态 import：esbuild 单文件打包时编译成惰性
 * __esm 初始化，只有源码里真出现对应语法才付执行成本。
 */

type KatexModule = typeof import('katex').default
type MermaidModule = typeof import('beautiful-mermaid')
type KeylineModule = typeof import('@/icons/keyline')
type ShikiModule = typeof import('@/highlight/shiki')
type FileIconModule = typeof import('@/highlight/file-icon')
type DemoCompileModule = typeof import('./demo-compile')

let katex: KatexModule | null = null
let mermaid: MermaidModule | null = null
let keyline: KeylineModule | null = null
let shiki: ShikiModule | null = null
let fileIcon: FileIconModule | null = null
let demoCompile: DemoCompileModule | null = null

const MERMAID_FENCE_RE = /`{3,}\s*mermaid\b/i
/** 行内 `:icon[…]` 或容器的 `icon=` 覆盖 */
const ICON_RE = /:icon\[|\bicon=/
/** `::demo[…]` 或 `:::demo` 交互组件演示 */
const DEMO_RE = /:{2,3}demo\b/
/** 任意代码块（围栏或 4 空格缩进；同时兼容 markdown 原文与 report JSON 里转义后的字符串） */
const CODE_BLOCK_RE = /`{3,}|~{3,}|(?:^|\n|\\n)(?: {4}|\t)\S/
const CODE_LANG_RE = /(?:`{3,}|~{3,})[ \t]*([A-Za-z0-9_+#.-]+)/g

function detectCodeLanguages(source: string): Set<string> {
  const langs = new Set<string>()
  for (const m of source.matchAll(CODE_LANG_RE)) {
    const resolved = resolveLanguage(m[1])
    if (resolved !== PLAIN) langs.add(resolved)
  }
  return langs
}

export async function preloadRenderers(source: string): Promise<void> {
  if (katex === null && source.includes('$')) katex = (await import('katex')).default
  if (mermaid === null && MERMAID_FENCE_RE.test(source)) mermaid = await import('beautiful-mermaid')
  if (keyline === null && (ICON_RE.test(source) || DEMO_RE.test(source))) keyline = await import('@/icons/keyline')
  if (demoCompile === null && DEMO_RE.test(source)) demoCompile = await import('./demo-compile')
  if (CODE_BLOCK_RE.test(source)) {
    shiki ??= await import('@/highlight/shiki')
    fileIcon ??= await import('@/highlight/file-icon')
    await shiki.ensureHighlighter(detectCodeLanguages(source))
  }
}

/** icons 子命令用：不经 markdown 也要能加载图标表 */
export async function loadIcons(): Promise<KeylineModule> {
  keyline ??= await import('@/icons/keyline')
  return keyline
}

/** 图标名口径：kebab-case（codegen 保证表里的键全长这样） */
const ICON_NAME_RE = /^[a-z0-9]+(-[a-z0-9]+)*$/

/**
 * 颜色全部传 CSS 变量（beautiful-mermaid 原生支持，派生色走 color-mix），主题切换零重渲染。
 * token 名对应 yuerchu-ui tokens.css 的语义色（亮暗两套，随 <html data-theme> / 系统偏好切换）。font 只接受单个字体名（库会自行加引号），
 * 字体栈由 base css 的 .x-mermaid svg text 覆盖。
 */
const MERMAID_THEME = {
  bg: 'var(--surface)',
  fg: 'var(--text)',
  line: 'var(--text-secondary)',
  accent: 'var(--accent)',
  muted: 'var(--text-secondary)',
  surface: 'var(--surface-muted)',
  border: 'var(--border-strong)',
  transparent: true,
  font: 'PingFang SC',
}

/** 库会往 <style> 里塞 Google Fonts 的 @import——产物零外部请求，整行删掉并断言无残留 */
const FONT_IMPORT_RE = /^\s*@import\s+url\([^)]*\)\s*;?\s*$/gm
const EXTERNAL_URL_RE = /url\(\s*['"]?https?:/i

export function createRenderers(baseDir: string, warnings: string[]): PrerenderRenderers {
  return {
    math(tex, display) {
      if (katex === null) throw new Error('内部错误: katex 未预加载（preloadRenderers 未调用）')
      return katex.renderToString(tex, {
        output: 'mathml',
        displayMode: display,
        throwOnError: true,
        strict: (code: string, msg: string) => {
          warnings.push(`KaTeX ${code}: ${msg}（公式「${tex}」）`)
          return 'ignore'
        },
      })
    },
    mermaid(text) {
      if (mermaid === null) throw new Error('内部错误: beautiful-mermaid 未预加载（preloadRenderers 未调用）')
      // 库要求首行就是图头（%% 整行注释放在最前会被判 Invalid header）；注释在 mermaid 语义里无意义，渲染前剥掉
      const stripped = text
        .split(/\r?\n/)
        .filter((l) => !l.trim().startsWith('%%'))
        .join('\n')
      const svg = mermaid.renderMermaidSVG(stripped, MERMAID_THEME).replace(FONT_IMPORT_RE, '')
      if (EXTERNAL_URL_RE.test(svg)) {
        throw new Error('渲染结果含外部资源引用（url(http…)），与零外部请求原则冲突——请反馈给 html-notes 维护者')
      }
      return svg
    },
    asset(url) {
      let decoded = url
      try {
        decoded = decodeURIComponent(url)
      } catch {
        // 非法百分号编码就按原样当路径
      }
      const abs = path.resolve(baseDir, decoded)
      if (!fs.existsSync(abs) || !fs.statSync(abs).isFile()) {
        throw new Error(`不存在（相对 ${baseDir} 解析为 ${abs}）`)
      }
      const ext = path.extname(abs).slice(1).toLowerCase()
      const mime = IMAGE_EXT_MIME[ext]
      if (mime === undefined) {
        throw new Error(`格式「.${ext}」不支持，支持: ${Object.keys(IMAGE_EXT_MIME).join(' ')}`)
      }
      const bytes = fs.statSync(abs).size
      if (bytes > ASSET_MAX_BYTES) {
        throw new Error(
          `${(bytes / 1024 / 1024).toFixed(1)}MB 超过 ${ASSET_MAX_BYTES / 1024 / 1024}MB 上限——请压缩或裁剪后再内联`,
        )
      }
      const dataUri = `data:${mime};base64,${fs.readFileSync(abs).toString('base64')}`
      return { dataUri, bytes }
    },
    embedFile(src) {
      let decoded = src
      try {
        decoded = decodeURIComponent(src)
      } catch {
        // 非法百分号编码就按原样当路径
      }
      const abs = path.resolve(baseDir, decoded)
      if (!fs.existsSync(abs) || !fs.statSync(abs).isFile()) {
        throw new Error(`不存在（相对 ${baseDir} 解析为 ${abs}）`)
      }
      const ext = path.extname(abs).toLowerCase()
      if (ext !== '.html' && ext !== '.htm') throw new Error(`不是 .html 文件（实际「${ext || '无扩展名'}」）`)
      const buf = fs.readFileSync(abs)
      let html: string
      try {
        html = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(buf)
      } catch {
        throw new Error('不是 UTF-8 编码——请另存为 UTF-8')
      }
      // 原文逐字保存（含 BOM），extract 才能按 sha256 写回同一份字节；BOM 在生成 srcdoc 时再去掉
      return { html, bytes: buf.length, sha256: createHash('sha256').update(buf).digest('hex') }
    },
    demoFile(src) {
      if (demoCompile === null) throw new Error('内部错误: demo-compile 未预加载（preloadRenderers 未调用）')
      let decoded = src
      try {
        decoded = decodeURIComponent(src)
      } catch {
        // 原样当路径
      }
      const abs = path.resolve(baseDir, decoded)
      if (!fs.existsSync(abs) || !fs.statSync(abs).isFile()) {
        throw new Error(`不存在（相对 ${baseDir} 解析为 ${abs}）`)
      }
      const ext = path.extname(abs).toLowerCase()
      if (ext !== '.tsx' && ext !== '.jsx') throw new Error(`不是 .tsx / .jsx 文件（实际「${ext || '无扩展名'}」）`)
      const buf = fs.readFileSync(abs)
      let tsx: string
      try {
        tsx = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(buf)
      } catch {
        throw new Error('不是 UTF-8 编码——请另存为 UTF-8')
      }
      const moduleId = `demo-${contentKey('demo', tsx)}`
      const res = demoCompile.compileDemoTsx(tsx, moduleId)
      return {
        tsx,
        bytes: buf.length,
        sha256: createHash('sha256').update(buf).digest('hex'),
        ...res,
      }
    },
    demoInline(tsx, moduleId) {
      if (demoCompile === null) throw new Error('内部错误: demo-compile 未预加载（preloadRenderers 未调用）')
      const res = demoCompile.compileDemoTsx(tsx, moduleId)
      const buf = Buffer.from(tsx, 'utf8')
      return {
        tsx,
        bytes: buf.length,
        sha256: createHash('sha256').update(buf).digest('hex'),
        ...res,
      }
    },
    icon(name) {
      if (keyline === null) throw new Error('内部错误: 图标表未预加载（preloadRenderers 未调用）')
      if (!ICON_NAME_RE.test(name)) {
        throw new Error(
          `图标名「${name}」非法：只能是小写字母、数字与单个连字符（如 circle-check）。${keyline.iconSuggestion(name)}`,
        )
      }
      if (!keyline.hasIcon(name)) {
        throw new Error(`图标「${name}」不存在。${keyline.iconSuggestion(name)}`)
      }
      return keyline.iconSvg(name)
    },
    code(code, language, meta, title) {
      if (shiki === null || fileIcon === null) {
        throw new Error('内部错误: shiki 未预加载（preloadRenderers 未调用）')
      }
      const html = shiki.highlightCode(code, language, meta)
      const icon = fileIcon.resolveCodeIcon(language, title) ?? undefined
      return { html, icon }
    },
  }
}

export function assetTotalBytes(p: Prerender): number {
  return Object.values(p.assets).reduce((s, uri) => s + dataUriBytes(uri), 0)
}
