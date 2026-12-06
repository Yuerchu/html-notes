import { Heatmap } from '../heatmap'
import { SectionCard } from '../section-card'
import type { Section } from '../schema'

export function SecHeatmap({ section }: { section: Extract<Section, { kind: 'heatmap' }> }) {
  return (
    <SectionCard title={section.title}>
      <Heatmap days={section.days} />
    </SectionCard>
  )
}
