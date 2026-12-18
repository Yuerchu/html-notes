import { Timeline } from '@yuerchu/ui/components/timeline/timeline'
import { useMemo } from 'react'
import type { TimelineItemData } from '@/runtime/map-prose'

/** `:::timeline{grouped=true}` + Markdown 列表 → @yuerchu/ui Timeline。 */
export function XTimeline({ grouped = 'true', items = '[]' }: { grouped?: 'true' | 'false'; items?: string }) {
  const parsed = useMemo(
    () =>
      (JSON.parse(items) as TimelineItemData[]).map((it) => ({
        id: it.id,
        time: new Date(it.time),
        dateOnly: it.dateOnly,
        title: it.title,
        description: it.description,
        tone: it.tone,
      })),
    [items],
  )
  return <Timeline items={parsed} groupByDay={grouped !== 'false'} />
}
