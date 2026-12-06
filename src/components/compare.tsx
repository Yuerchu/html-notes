import { CircleCheck, CircleX } from '@keyline-icons/react'
import { Card } from '@yuerchu/ui/components/card/card'
import type { ReactNode } from 'react'
import { SlotIcon } from '@/components/icon'
import './compare.css'

/** `:::compare` + 内嵌 `:::good` / `:::bad` → 正确/错误双卡片对比。 */
export function XCompare({ children }: { children?: ReactNode }) {
  return <div className="nv-compare">{children}</div>
}

function CompareCard({
  mark,
  iconSvg,
  tone,
  title,
  children,
}: {
  mark: ReactNode
  iconSvg?: string
  tone: 'success' | 'danger'
  title: string
  children?: ReactNode
}) {
  return (
    <Card
      className="nv-compare__card"
      data-tone={tone}
      heading={
        <span className="nv-compare__title">
          <SlotIcon iconSvg={iconSvg} fallback={mark} />
          {title}
        </span>
      }
    >
      <div className="nv-flow">{children}</div>
    </Card>
  )
}

interface CompareCardProps {
  title?: string
  'data-icon-svg'?: string
  children?: ReactNode
}

export function XGood({ title = '正确', 'data-icon-svg': iconSvg, children }: CompareCardProps) {
  return (
    <CompareCard mark={<CircleCheck size={18} />} iconSvg={iconSvg} tone="success" title={title}>
      {children}
    </CompareCard>
  )
}

export function XBad({ title = '错误', 'data-icon-svg': iconSvg, children }: CompareCardProps) {
  return (
    <CompareCard mark={<CircleX size={18} />} iconSvg={iconSvg} tone="danger" title={title}>
      {children}
    </CompareCard>
  )
}
