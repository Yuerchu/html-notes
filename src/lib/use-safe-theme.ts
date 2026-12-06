import { useCallback, useLayoutEffect, useState, useSyncExternalStore } from 'react'

/**
 * 主题切换（亮 / 暗两态）。sandbox iframe 无 allow-same-origin 时（Lark/飞书等 IM 的
 * 文件预览就是这种文档），碰 window.localStorage 属性本身即抛 SecurityError——所有
 * 存储访问都包 try/catch，不可用时主题仍可切换、仅不持久化。
 *
 * 与 yuerchu-ui 的约定一致：选择写在 <html data-theme>，key 是 ui-theme；没有存储值时
 * 不写属性，交给 tokens.css 的 prefers-color-scheme 媒体查询。index.html 的防闪烁
 * IIFE 用同一个 key。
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

function subscribeSystem(callback: () => void): () => void {
  const media = window.matchMedia(PREFERS_DARK)
  media.addEventListener('change', callback)
  return () => media.removeEventListener('change', callback)
}

function getSystemTheme(): 'light' | 'dark' {
  return window.matchMedia(PREFERS_DARK).matches ? 'dark' : 'light'
}

export function useSafeTheme(): {
  resolvedTheme: 'light' | 'dark'
  setTheme: (next: 'light' | 'dark') => void
} {
  const [theme, setThemeState] = useState<string>(() => storageGet() ?? 'system')
  const systemTheme = useSyncExternalStore(subscribeSystem, getSystemTheme)
  const resolvedTheme = theme === 'light' || theme === 'dark' ? theme : systemTheme

  // 用户明确选过才写属性；跟随系统时不写（媒体查询负责）
  useLayoutEffect(() => {
    if (theme === 'light' || theme === 'dark') document.documentElement.dataset['theme'] = theme
  }, [theme])

  const setTheme = useCallback((next: 'light' | 'dark') => {
    storageSet(next)
    setThemeState(next)
  }, [])

  return { resolvedTheme, setTheme }
}
