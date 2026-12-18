import { Badge, type BadgeProps } from '@yuerchu/ui/components/badge/badge'
import { Kbd } from '@yuerchu/ui/components/kbd/kbd'
import type { ReactNode } from 'react'
import type { BADGE_VARIANTS } from '@/runtime/directives'

type BadgeVariant = (typeof BADGE_VARIANTS)[number]

/** 变体 → yuerchu-ui Badge 语气。info 在 yuerchu-ui 里就是中性灰，与 default 同档。 */
const TONE: Record<BadgeVariant, NonNullable<BadgeProps['tone']>> = {
  default: 'neutral',
  success: 'success',
  danger: 'danger',
  warning: 'warning',
  accent: 'accent',
  info: 'neutral',
}

/** `:badge[文本]{v=success}` → Badge。可出现在任意行内位置（表格单元格、段落）。 */
export function XBadge({ v = 'default', children }: { v?: BadgeVariant; children?: ReactNode }) {
  return (
    <Badge size="sm" tone={TONE[v]}>
      {children}
    </Badge>
  )
}

/** `:num[1,234]{v=1234}` → 显示文本与排序值分离；排序提取时优先读 data-sort-value。 */
export function XNum({ v, children }: { v: string; children?: ReactNode }) {
  return (
    <span data-sort-value={v} style={{ fontVariantNumeric: 'tabular-nums' }}>
      {children}
    </span>
  )
}

/** `:kbd[Cmd+K]` / `:kbd[Esc]` → @yuerchu/ui Kbd 按键标签。按 `+` 拆分组合键。 */
export function XKbd({ children }: { children?: ReactNode }) {
  const text = typeof children === 'string' ? children.trim() : ''
  if (text.includes('+') && text !== '+') {
    const keys = text
      .split('+')
      .map((k) => k.trim())
      .filter(Boolean)
    if (keys.length > 1) return <Kbd keys={keys} />
  }
  return <Kbd>{children}</Kbd>
}
