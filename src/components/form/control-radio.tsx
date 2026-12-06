import { Radio, RadioGroup } from '@yuerchu/ui/components/radio-group/radio-group'
import type { EnumFormField } from '@/form/schema'
import type { FormControlProps } from './form'

/** kind=radio → RadioGroup（value 受控） */
export function ControlRadio({ field, value, onChange }: FormControlProps) {
  const f = field as EnumFormField
  return (
    <RadioGroup
      label={f.label}
      description={f.description}
      value={value as string}
      onChange={(v: string) => onChange(v)}
      orientation="horizontal"
    >
      {f.options.map((o) => (
        <Radio key={o.value} value={o.value}>
          {o.label}
        </Radio>
      ))}
    </RadioGroup>
  )
}
