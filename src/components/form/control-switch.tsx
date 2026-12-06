import { Switch } from '@yuerchu/ui/components/switch/switch'
import type { SwitchFormField } from '@/form/schema'
import type { FormControlProps } from './form'

/** kind=switch → Switch（isSelected 受控） */
export function ControlSwitch({ field, value, onChange }: FormControlProps) {
  const f = field as SwitchFormField
  return (
    <Switch isSelected={value as boolean} onChange={(v: boolean) => onChange(v)} description={f.description}>
      {f.label}
    </Switch>
  )
}
