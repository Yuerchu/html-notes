import type { ReactNode } from 'react'
import type { ICON_VARIANTS } from '@/runtime/directives'

type IconVariant = (typeof ICON_VARIANTS)[number]

/**
 * `:icon[circle-check]{v=success}` → 行内 SVG。
 *
 * svg 由 CLI 从 @keyline-icons 预渲染（浏览器侧不带图标库），尺寸 1em、stroke
 * currentColor，所以跟着所在文字的字号与颜色走。name 作为无障碍标签：图标在
 * 须知里常替代 emoji 承载语义（成功/风险），不能一律 aria-hidden。
 */
export function XIcon({ v = 'default', name, svg }: { v?: IconVariant; name: string; svg: string }) {
  return (
    <span
      className="x-icon"
      // 色档 → 文字色（index.base.css）；default 不写，继承正文色（图标 stroke 是 currentColor）
      data-tone={v === 'default' ? undefined : v}
      role="img"
      aria-label={name}
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  )
}

/**
 * 容器（tldr / good / bad / step）的图标位：写了 icon= 就用预渲染的那份，
 * 否则用组件自带的默认图标。fallback 由各容器按 variant 传入。
 */
export function SlotIcon({
  iconSvg,
  fallback,
  className,
}: {
  iconSvg?: string
  fallback: ReactNode
  className?: string
}) {
  const cls = className !== undefined ? `x-icon ${className}` : 'x-icon'
  if (iconSvg === undefined || iconSvg === '') {
    return <span className={cls}>{fallback}</span>
  }
  return <span aria-hidden className={cls} dangerouslySetInnerHTML={{ __html: iconSvg }} />
}
