import { Avatar } from '@yuerchu/ui/components/avatar/avatar'
import { TitledBlock } from '../section-card'
import type { Section } from '../schema'

export function SecAvatars({ section }: { section: Extract<Section, { kind: 'avatars' }> }) {
  return (
    <TitledBlock title={section.title}>
      <ul className="nv-people">
        {section.people.map((p) => (
          <li key={p.name} className="nv-person">
            <Avatar name={p.name} size="sm" isDecorative />
            <span>{p.name}</span>
            {p.count !== undefined && <span className="nv-person__count">{p.count.toLocaleString()}</span>}
          </li>
        ))}
      </ul>
    </TitledBlock>
  )
}
