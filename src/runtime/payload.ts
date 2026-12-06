import { VIEWER_SCHEMA, type Payload } from './directives'

/** 从占位块读 payload。模板未注入 → placeholder；损坏/版本不符 → throw（错误页兜住）。 */
export function readPayload(): Payload {
  const el = document.getElementById('__PAYLOAD__')
  if (!el?.textContent) throw new Error('payload 占位块缺失——模板文件损坏')
  const parsed = JSON.parse(el.textContent) as Payload
  if (parsed.mode === 'placeholder') return parsed
  if (parsed.mode !== 'notes' && parsed.mode !== 'report') {
    throw new Error(`未知 payload mode: ${(parsed as { mode: string }).mode}`)
  }
  if (parsed.viewer_schema !== VIEWER_SCHEMA) {
    throw new Error(
      `payload schema v${parsed.viewer_schema} 与模板支持的 v${VIEWER_SCHEMA} 不符——请用配套版本的 CLI 重新生成`,
    )
  }
  return parsed
}
