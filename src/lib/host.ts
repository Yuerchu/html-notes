/**
 * 宿主环境的已知限制（0.7.0）。html-notes 的产物常在 IM 的文件预览里打开，那里是带 CSP 的沙箱：
 *
 * 飞书预览实测（2026-11-07，Lark/8.1.17，Chrome 147）：
 * - 外部网页 iframe 被 `frame-src` 拦（ERR_BLOCKED_BY_CSP），页面能收到 securitypolicyviolation 事件
 * - window.open、target=_blank 链接、<a download> 全部没有反应
 * - localStorage 抛 SecurityError；srcdoc 沙箱 iframe（内嵌 HTML）正常
 *
 * UA 只用来「提前说明」（还没点就告诉读者这里不行）；真正判断被拦靠 CSP 事件（组件里），
 * 存储可不可用直接试（不看 UA），这样没见过的宿主（钉钉、企业微信…）也能兜住。
 */

export interface HostLimits {
  /** 宿主名，用在提示文案里（如「飞书预览」）；null = 普通浏览器 / 未知宿主 */
  name: string | null
  /** 能否嵌入外部网页 iframe */
  externalFrames: boolean
  /** 能否打开新窗口 / 外部链接 */
  popups: boolean
}

const BROWSER: HostLimits = { name: null, externalFrames: true, popups: true }

export function hostLimits(): HostLimits {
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

/** 给读者的「换个地方看」说明：宿主自己的下载按钮是唯一出路（页面里触发下载在飞书里没反应） */
export function openInBrowserHint(host: HostLimits): string {
  return host.name === '飞书预览'
    ? '点飞书右上角的「下载」（或「用其他应用打开」）把这个文件存下来，用浏览器打开就能看。'
    : '把这个文件下载下来，用浏览器打开就能看。'
}
