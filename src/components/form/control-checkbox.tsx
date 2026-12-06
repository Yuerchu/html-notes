import { Checkbox, CheckboxGroup } from '@yuerchu/ui/components/checkbox/checkbox'
import type { MultiFormField } from '@/form/schema'
import type { FormControlProps } from './form'

/** kind=checkbox-multi → CheckboxGroup（value: string[]）；组内 Checkbox 用 value 不用 isSelected */
export function ControlCheckbox({ field, value, onChange }: FormControlProps) {
  const f = field as MultiFormField
  return (
    <CheckboxGroup
      label={f.label}
      description={f.description}
      value={value as string[]}
      onChange={(v: string[]) => onChange(v)}
    >
      {f.options.map((o) => (
        <Checkbox key={o.value} value={o.value}>
          {o.label}
        </Checkbox>
      ))}
    </CheckboxGroup>
  )
}
