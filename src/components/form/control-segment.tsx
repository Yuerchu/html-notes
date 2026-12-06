import { Description, Label } from '@yuerchu/ui/components/field/field'
import { Segment, SegmentedControl } from '@yuerchu/ui/components/segmented-control/segmented-control'
import { useId } from 'react'
import type { EnumFormField } from '@/form/schema'
import type { FormControlProps } from './form'

/** kind=segment → SegmentedControl（ToggleButtonGroup，不是 RAC field——标签/说明手工排版） */
export function ControlSegment({ field, value, onChange }: FormControlProps) {
  const f = field as EnumFormField
  const labelId = useId()
  return (
    <div className="nv-form__field">
      <Label id={labelId} elementType="span">
        {f.label}
      </Label>
      <SegmentedControl
        aria-labelledby={labelId}
        selectedKey={value as string}
        onSelectionChange={(key) => onChange(String(key))}
      >
        {f.options.map((o) => (
          <Segment key={o.value} id={o.value}>
            {o.label}
          </Segment>
        ))}
      </SegmentedControl>
      {f.description !== undefined && <Description>{f.description}</Description>}
    </div>
  )
}
