import { ListBoxItem } from '@yuerchu/ui/components/listbox/listbox'
import { Select } from '@yuerchu/ui/components/select/select'
import type { EnumFormField } from '@/form/schema'
import type { FormControlProps } from './form'

/** kind=select → Select（value 受控——selectedKey 在 react-stately 层已 deprecated） */
export function ControlSelect({ field, value, onChange }: FormControlProps) {
  const f = field as EnumFormField
  return (
    <Select
      label={f.label}
      description={f.description}
      value={value as string}
      onChange={(key) => {
        if (key !== null) onChange(String(key))
      }}
    >
      {f.options.map((o) => (
        <ListBoxItem key={o.value} id={o.value} textValue={o.label}>
          {o.label}
        </ListBoxItem>
      ))}
    </Select>
  )
}
