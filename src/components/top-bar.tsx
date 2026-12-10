import { Moon, Sun } from '@keyline-icons/react'
import { Button } from '@yuerchu/ui/components/button/button'
import type { ReactNode } from 'react'
import { getHostBridge } from '@/lib/host'
import { useSafeTheme } from '@/lib/use-safe-theme'
import { SearchCommand } from './search-command'
import './top-bar.css'

/**
 * 顶栏（notes / report 共用）：sticky —— 品牌位 + 紧凑标题 + 搜索 + 主题切换。
 * 属于页面壳的一部分（不做 entry），随 notes-base / report-base 闭包装配。
 * 主题切换只走 use-safe-theme（沙箱 iframe 下裸 localStorage 会炸，release 有门禁）。
 */

export interface TopBarProps {
  /** 左侧品牌位：notes 放文档类别徽章（通用文档省略），report 放 repo 徽章 */
  brand?: ReactNode
  /** 上下文标题（单行省略） */
  title: string
  /** 搜索左侧的额外操作（notes 放「问 AI」） */
  extra?: ReactNode
  /** 与正文容器宽度对齐 */
  contentWidth: 'prose' | 'wide'
}

function ThemeToggle() {
  const { resolvedTheme, setTheme } = useSafeTheme()
  if (getHostBridge()?.ui?.hideThemeToggle) return null
  const dark = resolvedTheme === 'dark'
  return (
    <Button
      variant="ghost"
      size="sm"
      aria-label={dark ? '切换到浅色主题' : '切换到深色主题'}
      icon={dark ? <Sun size={16} /> : <Moon size={16} />}
      onPress={() => setTheme(dark ? 'light' : 'dark')}
    />
  )
}

export function TopBar({ brand, title, extra, contentWidth }: TopBarProps) {
  return (
    <header className="nv-topbar nv-print-hidden" aria-label="页面工具栏">
      <div className="nv-topbar__inner" data-width={contentWidth}>
        {brand !== undefined && brand !== null && <div className="nv-topbar__brand">{brand}</div>}
        <span className="nv-topbar__title">{title}</span>
        <div className="nv-topbar__actions">
          {extra}
          <SearchCommand />
          <ThemeToggle />
        </div>
      </div>
    </header>
  )
}
