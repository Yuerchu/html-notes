import { BarChart } from '@yuerchu/ui/components/chart/chart'
import { SectionCard } from '../section-card'
import type { Section } from '../schema'

export function SecBarMonthly({ section }: { section: Extract<Section, { kind: 'bar-monthly' }> }) {
  return (
    <SectionCard title={section.title}>
      <BarChart
        data={section.data}
        x={section.x as never}
        series={section.series.map((s) => ({ key: s.key as never, label: s.label ?? s.key }))}
        stacked={section.stacked !== false}
        height={section.height ?? 280}
        aria-label={section.title ?? '柱状图'}
        showLegend={section.series.length > 1}
      />
    </SectionCard>
  )
}
