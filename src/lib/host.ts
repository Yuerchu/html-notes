import type { HtmlNotesHostBridge } from './host-bridge'

export type { HostAiAnnotationItem, HostAiPayload, HtmlNotesHostBridge } from './host-bridge'

/**
 * 宿主环境桥接与已知限制（0.7.0 起；0.10.0 新增通用宿主桥接契约 `window.__HTML_NOTES_HOST__`）。
 *
 * html-notes 的产物可能运行在：
 * 1. 普通浏览器（file:// / https://）
 * 2. IM 文件预览沙箱（如飞书预览：外部 iframe 被 CSP 拦、window.open/download 无效、localStorage 抛 SecurityError）
 * 3. AI harness 宿主（如 Antigravity MCP App、VS Code / Zed Webview 等），通过注入 `window.__HTML_NOTES_HOST__`
 *    声明宿主名称、环境限制、主题同步以及原生 AI 对话/上下文引用能力，无需在文档内硬编码任何特定产品。
 */

export interface HostLimits {
  /** 宿主名，用在提示文案里（如「飞书预览」「Antigravity」）；null = 普通浏览器 / 未知宿主 */
  name: string | null
  /** 能否嵌入外部网页 iframe */
  externalFrames: boolean
  /** 能否打开新窗口 / 外部链接 */
  popups: boolean
}

const BROWSER: HostLimits = { name: null, externalFrames: true, popups: true }

/** 读取宿主注入的桥接对象；不存在或版本不匹配时返回 null */
export function getHostBridge(): HtmlNotesHostBridge | null {
  if (typeof window === 'undefined') return null
  const candidate = window.__HTML_NOTES_HOST__
  if (!candidate || typeof candidate !== 'object' || candidate.version !== 1 || typeof candidate.name !== 'string') {
    return null
  }
  return candidate
}

/** 宿主是否至少暴露了一项原生 AI 能力 */
export function hasHostAi(bridge: HtmlNotesHostBridge | null): boolean {
  const ai = bridge?.ai
  return Boolean(ai && (ai.attachContext || ai.sendPrompt || ai.askInNewChat))
}

export function isFramed(): boolean {
  try {
    return window.self !== window.top
  } catch {
    return true
  }
}

export function hostLimits(): HostLimits {
  const bridge = getHostBridge()
  if (bridge !== null) {
    return {
      name: bridge.name,
      externalFrames: bridge.limits?.externalFrames ?? false,
      popups: bridge.limits?.popups ?? false,
    }
  }
  if (typeof navigator === 'undefined') return BROWSER
  // 飞书桌面端 UA 带 `Lark/<版本>`；国内版也可能带 Feishu
  if (/\bLark\/|\bFeishu\b/i.test(navigator.userAgent)) {
    return { name: '飞书预览', externalFrames: false, popups: false }
  }
  return BROWSER
}

/** 本页能否持久化（localStorage 可写）。飞书预览等沙箱里会抛错 */
export function canPersist(): boolean {
  try {
    const k = '__nv_probe__'
    window.localStorage.setItem(k, '1')
    window.localStorage.removeItem(k)
    return true
  } catch {
    return false
  }
}

/** 沙箱安全读 localStorage；不可用时静默返回 null */
export function readStorage(key: string): string | null {
  try {
    return window.localStorage.getItem(key)
  } catch {
    return null
  }
}

/** 沙箱安全写 localStorage；不可用时静默跳过 */
export function writeStorage(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value)
  } catch {
    // 沙箱/file:// 禁用存储——不持久化但不崩
  }
}

/** 给读者的「换个地方看」说明：宿主自己的下载或外链按钮是唯一出路 */
export function openInBrowserHint(host: HostLimits): string {
  const bridge = getHostBridge()
  if (bridge?.openExternal) {
    return `点${bridge.name}预览工具条的「浏览器」按钮，用系统默认浏览器打开就能看。`
  }
  return host.name === '飞书预览'
    ? '点飞书右上角的「下载」（或「用其他应用打开」）把这个文件存下来，用浏览器打开就能看。'
    : '把这个文件下载下来，用浏览器打开就能看。'
}
