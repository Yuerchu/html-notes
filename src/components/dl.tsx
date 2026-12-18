import { DescriptionItem, DescriptionList } from '@yuerchu/ui/components/description-list/description-list'
import type { ReactNode } from 'react'
import type { DL_LAYOUTS, DL_VARIANTS } from '@/runtime/directives'

type DlLayout = (typeof DL_LAYOUTS)[number]
type DlVariant = (typeof DL_VARIANTS)[number]

/** `:::dl{layout=horizontal variant=bordered cols=2}` → @yuerchu/ui DescriptionList。 */
export function XDl({
  layout = 'horizontal',
  variant = 'bordered',
  cols = '2',
  children,
}: {
  layout?: DlLayout
  variant?: DlVariant
  cols?: '1' | '2' | '3'
  children?: ReactNode
}) {
  const columns = Number(cols) as 1 | 2 | 3
  return (
    <DescriptionList layout={layout} variant={variant} columns={columns}>
      {children}
    </DescriptionList>
  )
}

export function XDlItem({ label, children }: { label: string; children?: ReactNode }) {
  return <DescriptionItem label={label}>{children}</DescriptionItem>
}
