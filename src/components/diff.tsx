import { DiffView } from '@yuerchu/ui/components/diff-view/diff-view'
import type { DIFF_LAYOUTS } from '@/runtime/directives'

type DiffLayout = (typeof DIFF_LAYOUTS)[number]

/** `:::diff{title="config.yaml" layout=split}` + ```diff 代码块 → @yuerchu/ui DiffView。 */
export function XDiff({
  title,
  layout = 'unified',
  oldText = '',
  newText = '',
}: {
  title?: string
  layout?: DiffLayout
  oldText?: string
  newText?: string
}) {
  return <DiffView oldText={oldText} newText={newText} filename={title} layout={layout} />
}
