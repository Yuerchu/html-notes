import { Component, StrictMode, type ComponentType, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { I18nProvider } from 'react-aria-components'
import { getMode } from '@/lib/registry'
import type { Payload } from '@/runtime/directives'
import { readPayload } from '@/runtime/payload'

/**
 * 生产 boot：payload 读取 + 模式分发（经 registry）+ 错误兜底。
 * 本模块**不得** import 任何 notes/report 具体实现——那会把全部组件拉进 boot chunk，
 * notes-base / report-base entry 负责注册各自的渲染根。
 */

export function ErrorCard({ title, detail }: { title: string; detail: string }) {
  return (
    <div className="nv-error">
      <div className="nv-error__card">
        <h1 className="nv-error__title">{title}</h1>
        <pre className="nv-error__detail">{detail}</pre>
      </div>
    </div>
  )
}

/** 渲染期 fail-loud（directive 校验兜底 / 装配缺组件）→ 面向读者的错误页。 */
class RenderBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null }
  static getDerivedStateFromError(error: Error) {
    return { error }
  }
  render() {
    if (this.state.error) {
      return (
        <ErrorCard
          title="这份文件生成时存在问题"
          detail={
            '请联系发送者用 html-notes CLI 重新生成（正常流程下 CLI 会在生成前拦住以下错误）：\n\n' +
            this.state.error.message
          }
        />
      )
    }
    return this.props.children
  }
}

function App({ payload }: { payload: Payload }) {
  if (payload.mode === 'placeholder') {
    return (
      <ErrorCard
        title="模板未注入内容"
        detail={'这是 viewer 外壳，不含正文。\n请通过 html-notes CLI 注入 markdown 或报表 JSON 后再打开。'}
      />
    )
  }
  const Root = getMode(payload.mode) as ComponentType<{ payload: Payload }>
  return (
    <RenderBoundary>
      <Root payload={payload} />
    </RenderBoundary>
  )
}

/** 入口。dev 包装（main.tsx）可传 fixtures 顶替的 payload。 */
export function mount(payloadOverride?: Payload): void {
  let payload: Payload
  let bootError: Error | null = null
  try {
    payload = payloadOverride ?? readPayload()
  } catch (e) {
    payload = { mode: 'placeholder' }
    bootError = e instanceof Error ? e : new Error(String(e))
  }
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      {/* 组件文案（yuerchu-ui 的 useStrings）与 React Aria 的数字/日期格式跟着这里的语言走。
          不用 UIProvider：它带 ToastRegion，页面里没有 toast，白背一个组件 */}
      <I18nProvider locale={document.documentElement.lang || 'zh-CN'}>
        {bootError ? (
          <ErrorCard title="payload 读取失败" detail={bootError.message} />
        ) : (
          <App payload={payload} />
        )}
      </I18nProvider>
    </StrictMode>,
  )
}
