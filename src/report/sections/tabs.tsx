import { NvTabs } from '@/components/tabs'
import { RenderSection } from '../render-section'
import type { Section } from '../schema'

export function SecTabs({ section }: { section: Extract<Section, { kind: 'tabs' }> }) {
  return (
    <NvTabs
      label="数据面板"
      tabs={section.tabs.map((tab) => ({
        label: tab.label,
        content: tab.sections.map((sub, j) => <RenderSection key={j} section={sub} />),
      }))}
    />
  )
}
