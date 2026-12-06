import { NumberField } from '@yuerchu/ui/components/number-field/number-field'
import type { RangeFormField } from '@/form/schema'
import type { FormControlProps } from './form'

/** kind=number → NumberField（commitBehavior=snap 钳制回 [min,max]；清空输入产生 NaN，忽略不上抛） */
export function ControlNumber({ field, value, onChange }: FormControlProps) {
  const f = field as RangeFormField
  return (
    <NumberField
      label={f.label}
      description={f.description}
      suffix={f.unit}
      value={value as number}
      onChange={(v: number) => {
        if (!Number.isNaN(v)) onChange(v)
      }}
      minValue={f.min}
      maxValue={f.max}
      step={f.step ?? 1}
      commitBehavior="snap"
    />
  )
}
