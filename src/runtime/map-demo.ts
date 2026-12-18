import type { DemoFile } from './directives'
import { contentKey } from './prerender'

/**
 * :::demo（内联小片段 TSX）与 ::demo[标题]{src="./demo.tsx"}（推荐：外置 TSX 文件）的 mapper 特判（0.10.0）。
 * CLI 与浏览器 runtime 共用：
 * - CLI 侧：读取 .tsx / fence → 调用 render.demo 编译为 SystemJS chunk，按 import 自动推导 ui-* entries
 * - 浏览器侧：校验属性与 prerender 存在性，把 moduleId 写入 hProperties，由 XDemo 经 System.import 挂载
 */

interface Position {
  start: { line: number; column: number }
}

interface Node {
  type: string
  lang?: string | null
  value?: string
  position?: Position
  attributes?: Record<string, string | null | undefined>
  data?: { hName?: string; hProperties?: Record<string, unknown>; hChildren?: unknown[] }
  children?: Node[]
}

export interface DemoCompiledResult {
  /** 原始 .tsx 源码（外置文件形态用于 extract 无损还原） */
  tsx: string
  bytes: number
  sha256: string
  /** 编译后的 System.register("nv:<moduleId>.js", …) 代码 */
  compiled: string
  /** 本 demo 所需的 SystemJS entries（rt-react / rt-jsx / ui-*） */
  entries: string[]
  /** 本 demo 用到的 @yuerchu/ui 组件 slug 列表 */
  components: string[]
  warnings: string[]
}

interface DemoOptions {
  prerender: { demos: Record<string, DemoFile> }
  render?: {
    demoFile(src: string, moduleIdHint?: string): DemoCompiledResult
    demoInline(tsx: string, moduleId: string): DemoCompiledResult
  }
}

const PROTOCOL_URL_RE = /^[a-z][a-z0-9+.-]*:/i
const ABSOLUTE_PATH_RE = /^([/\\]|[a-zA-Z]:[/\\])/
const INLINE_LINES_WARN = 80

function at(node: Node, message: string): string {
  const line = node.position?.start.line
  return line !== undefined ? `第 ${line} 行: ${message}` : message
}

/**
 * label 有值 = 叶子形态 `::demo[标题]{src="./demo.tsx" summary="…"}`；
 * undefined = 容器形态 `:::demo{title="…" summary="…"}` + ```tsx 代码块。
 */
export function mapDemo(
  node: Node,
  label: string | undefined,
  opts: DemoOptions,
  errors: string[],
  warnings: string[],
): void {
  const attrs = node.attributes ?? {}
  const leaf = label !== undefined
  const name = leaf ? '::demo' : ':::demo'

  const maxHeightRaw = attrs['maxHeight']
  let maxHeight: string | undefined
  if (maxHeightRaw !== undefined && maxHeightRaw !== null && maxHeightRaw !== '') {
    const n = Number(maxHeightRaw)
    if (!Number.isInteger(n) || n < 160 || n > 2400) {
      errors.push(at(node, `${name} 的 maxHeight 必须是 160–2400 之间的整数（像素），实际「${maxHeightRaw}」`))
      return
    }
    maxHeight = String(n)
  }

  let title: string
  let src: string | undefined
  let moduleId: string

  if (leaf) {
    title = label.trim()
    if (title === '') {
      errors.push(at(node, '::demo 缺少标题，写成 ::demo[标题]{src="./demo.tsx" summary="…"}'))
      return
    }
    if (attrs['title'] !== undefined) {
      errors.push(at(node, '::demo 的标题写在方括号里（::demo[标题]{src=…}），不要再写 title 属性'))
      return
    }
    src = (attrs['src'] ?? '').trim()
    if (src === '') {
      errors.push(at(node, '::demo 缺少 src：::demo[标题]{src="./demo.tsx"}（相对 md 文件的路径）。小片段可用 :::demo 容器'))
      return
    }
    if (PROTOCOL_URL_RE.test(src)) {
      errors.push(at(node, `::demo 的 src「${src}」是网址——::demo 只加载本地 .tsx/.jsx 文件`))
      return
    }
    if (ABSOLUTE_PATH_RE.test(src)) {
      errors.push(at(node, `::demo 的 src「${src}」是绝对路径——请用相对 md 文件的路径（如 ./demo.tsx）`))
      return
    }

    let file = opts.prerender.demos[src]
    if (file === undefined) {
      if (!opts.render) {
        errors.push(at(node, `::demo「${src}」未预编译，请联系发送者用配套 CLI 重新生成`))
        return
      }
      let compiled: DemoCompiledResult
      try {
        compiled = opts.render.demoFile(src)
      } catch (e) {
        errors.push(at(node, `::demo「${src}」：${e instanceof Error ? e.message : String(e)}`))
        return
      }
      for (const w of compiled.warnings) warnings.push(at(node, `::demo「${src}」：${w}`))
      moduleId = `demo-${contentKey('demo', compiled.tsx)}`
      file = {
        tsx: compiled.tsx,
        bytes: compiled.bytes,
        sha256: compiled.sha256,
        moduleId,
        entries: compiled.entries,
        components: compiled.components,
        compiled: compiled.compiled,
      }
      opts.prerender.demos[src] = file
    } else {
      moduleId = file.moduleId
    }
  } else {
    if (attrs['src'] !== undefined) {
      errors.push(at(node, ':::demo 容器里直接写 tsx/jsx 代码块，不用 src；引用文件请用 ::demo[标题]{src="./demo.tsx"}'))
      return
    }
    title = (attrs['title'] ?? '').trim() || '交互组件演示'
    const children = node.children ?? []
    const fence = children.find((c) => c.type === 'code')
    const extras = children.filter((c) => c !== fence)
    if (fence === undefined) {
      errors.push(at(node, ':::demo 内必须包含一个 ```tsx 或 ```jsx 代码块（较大交互原型请拆到独立 .tsx 文件用 ::demo[标题]{src="./demo.tsx"}）'))
      return
    }
    const lang = (fence.lang ?? '').toLowerCase()
    if (lang !== 'tsx' && lang !== 'jsx') {
      errors.push(at(fence, `:::demo 内的代码块语言必须是 tsx 或 jsx，实际「${fence.lang ?? '(无)'}」`))
      return
    }
    if (extras.length > 0) {
      errors.push(at(extras[0]!, ':::demo 内只允许恰好一个 tsx/jsx 代码块，不允许其他内容（说明文字写在容器外）'))
      return
    }
    const tsx = fence.value ?? ''
    if (tsx.trim() === '') {
      errors.push(at(fence, ':::demo 的代码块是空的'))
      return
    }
    const lines = tsx.split('\n').length
    if (lines > INLINE_LINES_WARN) {
      warnings.push(
        at(
          fence,
          `内联 :::demo 有 ${lines} 行（建议 ≤ ${INLINE_LINES_WARN} 行），为了未编译时 Markdown 可读性，建议拆成独立文件改用 ::demo[${title}]{src="./demo.tsx"}`,
        ),
      )
    }
    moduleId = `demo-${contentKey('demo', tsx)}`
    const inlineKey = `__inline__:${moduleId}`
    if (opts.prerender.demos[inlineKey] === undefined && opts.render) {
      let compiled: DemoCompiledResult
      try {
        compiled = opts.render.demoInline(tsx, moduleId)
      } catch (e) {
        errors.push(at(fence, `:::demo：${e instanceof Error ? e.message : String(e)}`))
        return
      }
      for (const w of compiled.warnings) warnings.push(at(fence, `:::demo：${w}`))
      opts.prerender.demos[inlineKey] = {
        tsx: '',
        bytes: compiled.bytes,
        sha256: compiled.sha256,
        moduleId,
        entries: compiled.entries,
        components: compiled.components,
        compiled: compiled.compiled,
      }
    }
  }

  const summary = attrs['summary']?.trim() || undefined
  if (summary === undefined) {
    warnings.push(at(node, `${name} 建议补上 summary="…" 属性，方便未编译阅读源码、打印稿与 AI 摘要直接了解演示用途`))
  }

  node.data = {
    hName: 'x-demo',
    hProperties: {
      title,
      summary,
      moduleId,
      ...(src !== undefined ? { src } : {}),
      ...(maxHeight !== undefined ? { maxHeight } : {}),
    },
    hChildren: [],
  }
  node.children = []
}
