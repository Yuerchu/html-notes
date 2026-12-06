import type { ReactNode } from 'react'
import './steps.css'

/**
 * `:::steps`（内含有序/无序列表）→ 带序号竖排步骤。
 * 直接给内部列表换观感：序号圆点 + 连接线，不改列表语义。
 * （yuerchu-ui 的 Steps 是「当前进行到第几步」的进度指示，语义不同，不用它。）
 */
export function XSteps({ children }: { children?: ReactNode }) {
  return <div className="x-steps">{children}</div>
}
