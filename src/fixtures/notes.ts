import raw from './notes.md?raw'
// CLI 预渲染结果快照（公式/Mermaid/图片）：改 notes.md 后跑 pnpm gen:fixture-prerender 重生
import prerenderRaw from './notes.prerender.json?raw'
import {
  emptyPrerender,
  VIEWER_SCHEMA,
  type NotesFrontmatter,
  type Payload,
  type Prerender,
} from '@/runtime/directives'

/**
 * DEV fixture：把 notes.md 顶替进占位模板。
 * 生产链路的 frontmatter 由 CLI 用真 YAML 解析；这里只需要够解析 fixture
 * 自己（单行 key: value），刻意不引入浏览器端 yaml 依赖。
 */
function splitFrontmatter(text: string): { frontmatter: NotesFrontmatter; markdown: string } {
  const m = text.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n/)
  if (!m) throw new Error('fixture 缺 frontmatter')
  const fields: Record<string, string> = {}
  for (const line of m[1]!.split(/\r?\n/)) {
    const kv = line.match(/^(\w+):\s*(.*)$/)
    if (kv) fields[kv[1]!] = kv[2]!.replace(/^"(.*)"$/, '$1')
  }
  return {
    frontmatter: fields as unknown as NotesFrontmatter,
    markdown: text.slice(m[0].length),
  }
}

const { frontmatter, markdown } = splitFrontmatter(raw)

export const fixturePayload: Payload = {
  mode: 'notes',
  viewer_schema: VIEWER_SCHEMA,
  frontmatter,
  markdown,
  // 旧快照可能缺新表（如 embeds），补上空表
  prerender: { ...emptyPrerender(), ...(JSON.parse(prerenderRaw) as Partial<Prerender>) },
}
