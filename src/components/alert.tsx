import { Alert } from '@yuerchu/ui/components/alert/alert'
import type { ReactNode } from 'react'
import type { ALERT_TONES } from '@/runtime/directives'

type AlertTone = (typeof ALERT_TONES)[number]

/** `:::alert{tone=warning title="…"}` → @yuerchu/ui Alert 区域提示框。 */
export function XAlert({
  tone = 'neutral',
  title,
  children,
}: {
  tone?: AlertTone
  title?: string
  children?: ReactNode
}) {
  return (
    <Alert tone={tone} heading={title}>
      <div className="nv-flow">{children}</div>
    </Alert>
  )
}
