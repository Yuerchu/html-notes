import { Meter } from '@yuerchu/ui/components/meter/meter'
import { Stat } from '@yuerchu/ui/components/stat/stat'
import type { Section } from '../schema'

/** status 给出时把进度条整条染成对应语气（Meter 按阈值换色：阈值 0 = 始终命中） */
const STATUS_THRESHOLD = {
  success: {},
  warning: { warningAt: 0 },
  danger: { dangerAt: 0 },
} as const

export function SecKpiRow({ section }: { section: Extract<Section, { kind: 'kpi-row' }> }) {
  return (
    <div className="nv-kpi-row">
      {section.items.map((item) => (
        <div key={item.title} className="nv-kpi">
          <Stat label={item.title} value={item.value} description={item.sub} />
          {item.progress !== undefined && (
            <Meter
              aria-label={`${item.title}进度`}
              value={item.progress}
              showValueLabel={false}
              {...STATUS_THRESHOLD[item.status ?? 'success']}
            />
          )}
        </div>
      ))}
    </div>
  )
}
