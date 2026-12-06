import { Description } from '@yuerchu/ui/components/field/field'
import { Slider } from '@yuerchu/ui/components/slider/slider'
import type { RangeFormField } from '@/form/schema'
import type { FormControlProps } from './form'

/** kind=slider → Slider（显示当前值；单位并进标签，说明手工排在下面） */
export function ControlSlider({ field, value, onChange }: FormControlProps) {
  const f = field as RangeFormField
  return (
    <div className="nv-form__field">
      <Slider
        label={f.unit !== undefined ? `${f.label}（${f.unit}）` : f.label}
        value={value as number}
        onChange={(v) => onChange(v)}
        minValue={f.min}
        maxValue={f.max}
        step={f.step ?? 1}
      />
      {f.description !== undefined && <Description>{f.description}</Description>}
    </div>
  )
}
