import { LineChart } from '@yuerchu/ui/components/chart/chart'
import { SectionCard } from '../section-card'
import type { Section } from '../schema'

const PERCENT: Intl.NumberFormatOptions = { style: 'percent', maximumFractionDigits: 0 }
const percent = new Intl.NumberFormat('zh-CN', PERCENT)

/** 洛伦兹曲线：贡献集中度。对角线为绝对均衡参考线。 */
export function SecLorenz({ section }: { section: Extract<Section, { kind: 'lorenz' }> }) {
  const data = section.points.map((p) => ({ x: p.x, lorenz: p.y, equal: p.x }))
  return (
    <SectionCard title={section.title}>
      <LineChart
        data={data}
        x="x"
        series={[
          { key: 'lorenz', label: '实际分布' },
          { key: 'equal', label: '绝对均衡' },
        ]}
        formatX={(v) => percent.format(v)}
        valueFormat={PERCENT}
        yDomain={[0, 1]}
        height={260}
        aria-label={section.title ?? '洛伦兹曲线'}
        description={section.gini !== undefined ? `Gini 系数: ${section.gini.toFixed(3)}` : undefined}
      />
    </SectionCard>
  )
}
