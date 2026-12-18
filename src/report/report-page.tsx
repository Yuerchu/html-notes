import { Badge } from '@yuerchu/ui/components/badge/badge'
import { useEffect } from 'react'
import { TopBar } from '@/components/top-bar'
import { getWidget } from '@/lib/registry'
import type { Payload } from '@/runtime/directives'
import { PrerenderProvider } from '@/runtime/prerender-context'
import { RenderSection } from './render-section'
import { validateReport, type ReportData } from './schema'

/**
 * 报表页框架（report-base entry 注册为 report 模式渲染根）。
 * 本模块不 import 任何 section 渲染器——它们各自是 sec-<kind> entry。
 * 顶栏（标题 + 搜索 + 主题切换）与 notes 共用 TopBar。
 */

function ReportPage({ data }: { data: ReportData }) {
  const { meta } = data
  return (
    <>
      <TopBar
        brand={meta.repo !== undefined ? <Badge tone="accent" className="nv-mono">{meta.repo}</Badge> : undefined}
        title={meta.title}
        contentWidth="wide"
      />
      <div className="nv-page" data-width="wide">
        <header className="nv-page__header">
          <h1 className="nv-page__title">{meta.title}</h1>
          <div className="nv-page__meta">
            {meta.period && (
              <Badge>
                {meta.period.since} ~ {meta.period.until}
              </Badge>
            )}
            {(meta.badges ?? []).map((b) => (
              <Badge key={b}>{b}</Badge>
            ))}
          </div>
        </header>
        <main className="nv-page__main">
          {data.sections.map((s, i) => (
            <RenderSection key={i} section={s} />
          ))}
        </main>
        <footer className="nv-page__footer">
          {meta.generated_at !== undefined ? `生成于 ${meta.generated_at} · ` : ''}html-notes
        </footer>
      </div>
    </>
  )
}

/** report 模式渲染根：运行时 validate 兜底（CLI 已拦第一道）+ 页面。 */
export function ReportRoot({ payload }: { payload: Payload }) {
  if (payload.mode !== 'report') throw new Error('ReportRoot 只接受 report payload')
  const errors = validateReport(payload.data)
  const data = payload.data as ReportData
  useEffect(() => {
    if (errors.length === 0) document.title = data.meta.title
  }, [errors.length, data])
  if (errors.length > 0) {
    throw new Error(errors.join('\n'))
  }
  const Toast = getWidget('toast')
  return (
    <PrerenderProvider value={payload.prerender}>
      <ReportPage data={data} />
      {Toast !== undefined && <Toast />}
    </PrerenderProvider>
  )
}
