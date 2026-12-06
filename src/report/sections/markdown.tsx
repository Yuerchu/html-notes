import { NotesMarkdown } from '@/runtime/markdown'
import type { Section } from '../schema'

/** 报表里的 markdown escape hatch——deps 上拉 notes-base（CLI 推导会递归该 markdown）。 */
export function SecMarkdown({ section }: { section: Extract<Section, { kind: 'markdown' }> }) {
  return <NotesMarkdown markdown={section.markdown} />
}
