import { Card } from '@yuerchu/ui/components/card/card'
import type { ReactNode } from 'react'
import './report.css'

/** 报表 section 通用卡片壳（带可选标题）。 */
export function SectionCard({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <Card className="nv-section-card" heading={title} headingLevel={2}>
      {children}
    </Card>
  )
}

/** 不入卡片但要标题的 section（表格/头像墙）。 */
export function TitledBlock({ title, children }: { title?: string; children: ReactNode }) {
  if (title === undefined) return <>{children}</>
  return (
    <div className="nv-titled">
      <h2 className="nv-titled__heading">{title}</h2>
      {children}
    </div>
  )
}
