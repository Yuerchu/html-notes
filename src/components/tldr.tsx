import { CircleMinus, CirclePlus, Info, RefreshCw, TriangleAlert } from '@keyline-icons/react'
import { Badge, type BadgeProps } from '@yuerchu/ui/components/badge/badge'
import { Card } from '@yuerchu/ui/components/card/card'
import type { ComponentType, ReactNode } from 'react'
import { SlotIcon } from '@/components/icon'
import type { TLDR_VARIANTS } from '@/runtime/directives'
import './tldr.css'

type TldrVariant = (typeof TLDR_VARIANTS)[number]

// 图标按变体语义固定（作者可用 icon= 换成任意 keyline 图标）。直接 import 组件而不是
// 走预渲染表：这几个是常驻的固定集合，tree-shaking 后每个约 200B，进 dir-tldr chunk。
const VARIANT_META: Record<
  TldrVariant,
  { label: string; tone: NonNullable<BadgeProps['tone']>; icon: ComponentType<{ size?: number }> }
> = {
  added: { label: '新增', tone: 'success', icon: CirclePlus },
  removed: { label: '移除', tone: 'danger', icon: CircleMinus },
  changed: { label: '变更', tone: 'warning', icon: RefreshCw },
  risk: { label: '风险', tone: 'danger', icon: TriangleAlert },
  // yuerchu-ui 的 info 是中性灰
  info: { label: '说明', tone: 'neutral', icon: Info },
}

/** `:::tldr{variant=added title="..." icon=rocket}` → 卡片 + 变体图标 + 徽章。 */
export function XTldr({
  variant,
  title,
  'data-icon-svg': iconSvg,
  children,
}: {
  variant: TldrVariant
  title?: string
  'data-icon-svg'?: string
  children?: ReactNode
}) {
  const meta = VARIANT_META[variant]
  const Icon = meta.icon
  return (
    <Card
      className="nv-tldr"
      data-tone={meta.tone}
      heading={
        title !== undefined ? (
          <span className="nv-tldr__title">
            <SlotIcon iconSvg={iconSvg} fallback={<Icon size={18} />} className="nv-tldr__icon" />
            {title}
          </span>
        ) : undefined
      }
      actions={<Badge tone={meta.tone}>{meta.label}</Badge>}
    >
      <div className="nv-flow">{children}</div>
    </Card>
  )
}

/** `::::cards` → TL;DR 双列栅格（最多 2 列，标题含长标识符时建议直接写全宽 `:::tldr`）。 */
export function XCards({ cols = '2', children }: { cols?: '2'; children?: ReactNode }) {
  return (
    <div className="nv-cards" data-cols={cols}>
      {children}
    </div>
  )
}
