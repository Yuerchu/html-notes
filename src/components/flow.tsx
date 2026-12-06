import { ArrowRight } from '@keyline-icons/react'
import { Children, isValidElement, type ReactNode } from 'react'
import { SlotIcon } from '@/components/icon'
import './flow.css'

/**
 * `:::flow` + 内嵌 `::step[标签]{sub="副标题" icon=database}` → 数据流图。
 * 桌面横排箭头；640px 以下竖排、箭头旋转 90°。
 */
export function XFlow({ children }: { children?: ReactNode }) {
  const steps = Children.toArray(children).filter((c) => isValidElement(c) && c.type === XStep)
  return (
    <div className="nv-flow-chart">
      {steps.map((step, i) => (
        <div key={i} className="nv-flow-chart__cell">
          {i > 0 && (
            <span aria-hidden className="nv-flow-chart__arrow">
              <ArrowRight size={16} />
            </span>
          )}
          <div className="nv-flow-chart__step">{step}</div>
        </div>
      ))}
    </div>
  )
}

export function XStep({
  sub,
  'data-icon-svg': iconSvg,
  children,
}: {
  sub?: string
  'data-icon-svg'?: string
  children?: ReactNode
}) {
  return (
    <div className="nv-step">
      {iconSvg !== undefined && <SlotIcon iconSvg={iconSvg} fallback={null} className="nv-step__icon" />}
      <div className="nv-step__text">
        <div className="nv-step__label">{children}</div>
        {sub !== undefined && <div className="nv-step__sub">{sub}</div>}
      </div>
    </div>
  )
}
