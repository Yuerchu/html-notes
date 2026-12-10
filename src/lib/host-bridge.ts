/**
 * 通用宿主桥接契约 `window.__HTML_NOTES_HOST__`（v1）。
 *
 * 由 notes-viewer 与各外部宿主插件（如 plugins/antigravity）共同引用，保证双端类型单一真相源。
 * 宿主在挂载 html-notes 文档脚本前将实现挂到 `window.__HTML_NOTES_HOST__` 即可：
 * - 普通浏览器 / 飞书预览中该对象不存在，文档退回独立运行模式；
 * - 任何 AI harness（Antigravity、Claude Desktop、VS Code / Zed Webview 等）只需实现自己支持的能力子集。
 */

export interface HostAiAnnotationItem {
  /** 被批注的原文引文 */
  quote: string
  /** 引文所在的最近章节标题（如有） */
  section?: string
  /** 批注/问题正文 */
  body: string
}

export interface HostAiPayload {
  /** 动作粒度：整篇文档 / 单条划词 / 批量批注审阅 */
  kind: 'document' | 'selection' | 'annotations'
  /** 文档标题 */
  title: string
  /** 文档 topic */
  topic?: string
  /** 单条划词或单条批注的原文引文 */
  selection?: string
  /** 引文所在的最近章节标题（如有） */
  section?: string
  /** 用户提问或单条批注内容 */
  question?: string
  /** 批量批注明细（kind === 'annotations' 时提供） */
  annotations?: HostAiAnnotationItem[]
  /** 现成拼装好的完整提示词，宿主可直接透传，也可按结构化字段二次格式化 */
  prompt: string
}

export interface HtmlNotesHostBridge {
  /** 协议版本，用于向前兼容 */
  version: 1
  /** 宿主展示名，如 "Antigravity" / "Claude" / "VS Code" */
  name: string
  /** 宿主环境能力声明（覆盖 UA 猜测） */
  limits?: {
    externalFrames?: boolean
    popups?: boolean
  }
  /** 宿主可选 UI 开关 */
  ui?: {
    hideAskAi?: boolean
    hideThemeToggle?: boolean
  }
  /** 宿主主题同步（缺省退回本地偏好与 prefers-color-scheme） */
  theme?: {
    current: () => 'light' | 'dark'
    subscribe?: (cb: (theme: 'light' | 'dark') => void) => () => void
  }
  /** 宿主原生 AI 对话能力：提供哪项就暴露对应交互 */
  ai?: {
    /** 附加到宿主输入框上下文，不立即发送（如 Antigravity 的 updateModelContext） */
    attachContext?: (payload: HostAiPayload) => Promise<void> | void
    /** 直接发送到当前会话（如 Antigravity 的 sendMessage） */
    sendPrompt?: (payload: HostAiPayload) => Promise<void> | void
    /** 在新会话中提问（可选，如 Antigravity 的 target: 'new'） */
    askInNewChat?: (payload: HostAiPayload) => Promise<void> | void
  }
  /** 在系统默认浏览器打开文档（可选） */
  openExternal?: () => Promise<void> | void
  /** 文档挂载完成并识别到桥接时调用，宿主可据此关闭自身的通用兜底 UI */
  onReady?: (meta: { viewerVersion?: string; title?: string }) => void
}

declare global {
  interface Window {
    __HTML_NOTES_HOST__?: HtmlNotesHostBridge
  }
}
