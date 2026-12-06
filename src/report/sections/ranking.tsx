import { SectionCard } from '../section-card'
import type { Section } from '../schema'

/** 横向条形排行：类目多/名字长时比纵向柱状可读。自绘，零图表库依赖。 */
export function SecRanking({ section }: { section: Extract<Section, { kind: 'ranking' }> }) {
  const max = Math.max(...section.items.map((i) => i.value), 1)
  return (
    <SectionCard title={section.title}>
      <ol className="nv-ranking">
        {section.items.map((item) => (
          <li key={item.label} className="nv-ranking__row">
            <span className="nv-ranking__label">{item.label}</span>
            <span className="nv-ranking__track" aria-hidden>
              <span className="nv-ranking__bar" style={{ width: `${(item.value / max) * 100}%` }} />
            </span>
            <span className="nv-ranking__value">{item.value.toLocaleString()}</span>
          </li>
        ))}
      </ol>
    </SectionCard>
  )
}
