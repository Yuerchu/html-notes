import { Maximize2, Minimize, RotateCcw, TriangleAlert } from '@keyline-icons/react'
import { Button } from '@yuerchu/ui/components/button/button'
import { Component, type ComponentType, type ReactNode, useEffect, useState } from 'react'
import { getDemo } from '@/lib/registry'
import './demo.css'

/**
 * React 组件交互演示（`::demo[标题]{src="./demo.tsx"}` / `:::demo`），0.10.0。
 *
 * 与 `:::embed`（沙箱 iframe 嵌任意原生 HTML）不同，`::demo` 是 CLI 预编译的受控 React 组件：
 * - 共享外层唯一的 React / React Aria / `@yuerchu/ui` 与主题 token（零重复体积、弹窗/下拉不被裁切）
 * - 独立 `<DemoErrorBoundary>` 故障隔离：作者脚本运行时异常只影响该框，不拖垮整篇文档
 * - 页内全屏（Esc 退出），与 `XEmbed` 视觉和交互保持一致
 */

interface SystemLoader {
  import(id: string): Promise<{ default?: ComponentType }>
}

const loadedCache = new Map<string, ComponentType>()

class DemoErrorBoundary extends Component<
  { title: string; resetKey: number; onReset: () => void; children: ReactNode },
  { error: Error | null }
> {
  state = { error: null as Error | null }

  static getDerivedStateFromError(error: Error) {
    return { error }
  }

  componentDidUpdate(prevProps: { resetKey: number }) {
    if (prevProps.resetKey !== this.props.resetKey && this.state.error !== null) {
      this.setState({ error: null })
    }
  }

  render() {
    if (this.state.error) {
      return (
        <div className="nv-demo__error" role="alert">
          <div className="nv-demo__error-head">
            <TriangleAlert size={16} aria-hidden />
            <strong>演示「{this.props.title}」运行出错</strong>
          </div>
          <pre className="nv-demo__error-detail">{this.state.error.message}</pre>
          <Button size="sm" variant="secondary" icon={<RotateCcw size={14} />} onPress={this.props.onReset}>
            重置演示
          </Button>
        </div>
      )
    }
    return this.props.children
  }
}

export function XDemo({
  title,
  summary,
  moduleId,
  maxHeight,
}: {
  title?: string
  summary?: string
  moduleId: string
  maxHeight?: string
}) {
  const label = title ?? '交互组件演示'
  const [full, setFull] = useState(false)
  const [resetKey, setResetKey] = useState(0)
  const [Comp, setComp] = useState<ComponentType | null>(() => getDemo(moduleId) ?? loadedCache.get(moduleId) ?? null)
  const [loadError, setLoadError] = useState<string | null>(null)

  useEffect(() => {
    const pre = getDemo(moduleId) ?? loadedCache.get(moduleId)
    if (pre) {
      setComp(() => pre)
      setLoadError(null)
      return
    }
    const sys = (window as unknown as { System?: SystemLoader }).System
    if (!sys || typeof sys.import !== 'function') {
      setLoadError('当前渲染模式缺少 SystemJS 模块加载器（交互组件演示仅支持默认按需装配产物，不支持 --template 逃生舱）')
      return
    }
    let cancelled = false
    sys
      .import(`nv:${moduleId}.js`)
      .then((mod) => {
        if (cancelled) return
        if (typeof mod?.default !== 'function') {
          setLoadError(`演示模块 ${moduleId} 未导出默认 React 组件`)
          return
        }
        const fn = mod.default
        loadedCache.set(moduleId, fn)
        setComp(() => fn)
      })
      .catch((e: unknown) => {
        if (cancelled) return
        setLoadError(e instanceof Error ? e.message : String(e))
      })
    return () => {
      cancelled = true
    }
  }, [moduleId])

  // 页内全屏：Esc 退出，锁定底层滚动
  useEffect(() => {
    if (!full) return
    const onKey = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') setFull(false)
    }
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = prevOverflow
      window.removeEventListener('keydown', onKey)
    }
  }, [full])

  const stageStyle = !full && maxHeight !== undefined ? { maxHeight: Number(maxHeight), overflowY: 'auto' as const } : undefined

  return (
    <figure className="nv-demo" data-fullscreen={full || undefined}>
      <figcaption className="nv-demo__bar nv-print-hidden">
        <span className="nv-demo__title">{label}</span>
        <span className="nv-demo__actions">
          <Button
            size="sm"
            variant="ghost"
            icon={<RotateCcw size={14} />}
            onPress={() => setResetKey((k) => k + 1)}
          >
            重置
          </Button>
          <Button
            size="sm"
            variant="ghost"
            icon={full ? <Minimize size={14} /> : <Maximize2 size={14} />}
            onPress={() => setFull((v) => !v)}
          >
            {full ? '退出全屏' : '全屏'}
          </Button>
        </span>
      </figcaption>
      <div className="nv-demo__stage" style={stageStyle}>
        {loadError !== null ? (
          <div className="nv-demo__error" role="alert">
            <div className="nv-demo__error-head">
              <TriangleAlert size={16} aria-hidden />
              <strong>演示加载失败</strong>
            </div>
            <pre className="nv-demo__error-detail">{loadError}</pre>
          </div>
        ) : Comp !== null ? (
          <DemoErrorBoundary title={label} resetKey={resetKey} onReset={() => setResetKey((k) => k + 1)}>
            <Comp key={resetKey} />
          </DemoErrorBoundary>
        ) : (
          <div className="nv-demo__loading">正在加载交互演示…</div>
        )}
      </div>
      <div className="nv-demo__print">
        <strong>{label}</strong>
        {summary !== undefined && <span>{summary}</span>}
        <span className="nv-demo__print-note">交互组件演示，打印稿不含</span>
      </div>
    </figure>
  )
}
