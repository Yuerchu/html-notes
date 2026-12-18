import { Card } from '@yuerchu/ui/components/card/card'
import { Stat } from '@yuerchu/ui/components/stat/stat'
import { useMemo } from 'react'
import type { StatItemData } from '@/runtime/map-prose'
import './stats.css'

/** `:::stats{cols=3}` + Markdown 列表 → @yuerchu/ui Stat 指标卡栅格（2 或 3 列）。 */
export function XStats({ cols = '3', items = '[]' }: { cols?: '2' | '3'; items?: string }) {
  const list = useMemo(() => JSON.parse(items) as StatItemData[], [items])
  return (
    <div className="nv-stats" data-cols={cols}>
      {list.map((item, i) => (
        <Card key={i} className="nv-stats__card">
          <Stat
            label={item.label}
            value={item.value}
            delta={item.delta}
            positiveIs={item.positiveIs}
            description={item.description}
          />
        </Card>
      ))}
    </div>
  )
}
