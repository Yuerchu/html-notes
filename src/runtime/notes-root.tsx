import { useEffect } from 'react'
import { PageShell } from '@/components/page-shell'
import { getWidget } from '@/lib/registry'
import type { Payload } from './directives'
import { NotesMarkdown } from './markdown'
import { NotesProvider } from './notes-context'
import { PrerenderProvider } from './prerender-context'

/** notes 模式渲染根（由 notes-base entry 注册到 registry）。 */
export function NotesRoot({ payload }: { payload: Payload }) {
  if (payload.mode !== 'notes') throw new Error('NotesRoot 只接受 notes payload')
  const { frontmatter, markdown, prerender } = payload
  useEffect(() => {
    document.title = frontmatter.title
  }, [frontmatter.title])
  // 页面级可选部件（目录 / ToastRegion）：CLI 按需装配，缺省即不渲染
  const Toc = getWidget('toc')
  const Toast = getWidget('toast')
  return (
    <NotesProvider value={frontmatter}>
      <PrerenderProvider value={prerender}>
        <PageShell frontmatter={frontmatter} markdown={markdown}>
          <NotesMarkdown markdown={markdown} />
        </PageShell>
        {Toc !== undefined && <Toc />}
        {Toast !== undefined && <Toast />}
      </PrerenderProvider>
    </NotesProvider>
  )
}
