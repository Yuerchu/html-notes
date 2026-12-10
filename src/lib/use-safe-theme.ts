import { useCallback, useLayoutEffect, useState, useSyncExternalStore } from 'react'
import { getHostBridge } from './host'

/**
 * 主题切换（亮 / 暗两态）。sandbox iframe 无 allow-same-origin 时（Lark/飞书等 IM 的
 * 文件预览就是这种文档），碰 window.localStorage 属性本身即抛 SecurityError——所有
 * 存储访问都包 try/catch，不可用时主题仍可切换、仅不持久化。
 *
 * 优先级：用户手动切换 > 宿主桥接主题（window.__HTML_NOTES_HOST__.theme）> 系统 prefers-color-scheme。
 * 与 yuerchu-ui 的约定一致：选择写在 <html data-theme>，key 是 ui-theme。
 */

const STORAGE_KEY = 'ui-theme'
const PREFERS_DARK = '(prefers-color-scheme: dark)'

function storageGet(): string | null {
  try {
    return window.localStorage.getItem(STORAGE_KEY)
  } catch {
    return null
  }
}

function storageSet(value: string): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, value)
  } catch {
    // 沙箱/file:// 禁用存储——不持久化但不崩
  }
}

function subscribeAmbientTheme(callback: () => void): () => void {
  const hostTheme = getHostBridge()?.theme
  if (hostTheme) {
    return hostTheme.subscribe ? hostTheme.subscribe(() => callback()) : () => {}
  }
  const media = window.matchMedia(PREFERS_DARK)
  media.addEventListener('change', callback)
  return () => media.removeEventListener('change', callback)
}

function getAmbientTheme(): 'light' | 'dark' {
  const hostTheme = getHostBridge()?.theme
  if (hostTheme) {
    return hostTheme.current() === 'light' ? 'light' : 'dark'
  }
  return window.matchMedia(PREFERS_DARK).matches ? 'dark' : 'light'
}

export function useSafeTheme(): {
  resolvedTheme: 'light' | 'dark'
  setTheme: (next: 'light' | 'dark') => void
} {
  const hasHostTheme = Boolean(getHostBridge()?.theme)
  const [theme, setThemeState] = useState<string>(() => (hasHostTheme ? 'system' : (storageGet() ?? 'system')))
  const ambientTheme = useSyncExternalStore(subscribeAmbientTheme, getAmbientTheme)
  const resolvedTheme = theme === 'light' || theme === 'dark' ? theme : ambientTheme

  // 用户明确选过、或宿主显式驱动主题时写 data-theme（宿主主题可能独立于 OS prefers-color-scheme）
  useLayoutEffect(() => {
    if (theme === 'light' || theme === 'dark') {
      document.documentElement.dataset['theme'] = theme
    } else if (hasHostTheme) {
      document.documentElement.dataset['theme'] = ambientTheme
    }
  }, [theme, hasHostTheme, ambientTheme])

  const setTheme = useCallback((next: 'light' | 'dark') => {
    storageSet(next)
    setThemeState(next)
  }, [])

  return { resolvedTheme, setTheme }
}
