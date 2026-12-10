import { Badge } from '@yuerchu/ui/components/badge/badge'
import { useEffect, type ReactNode } from 'react'
import { getHostBridge } from '@/lib/host'
import type { DocKind, NoteArea, NotesFrontmatter } from '@/runtime/directives'
import { AskAi } from './ask-ai'
import { ReviewNotes, ReviewNotesToggle, useReviewAnnotations } from './review-notes'
import { TopBar } from './top-bar'

const AREA_LABEL: Record<NoteArea, string> = {
  frontend: '前端须知',
  backend: '后端须知',
  test: '测试须知',
  ops: '运维须知',
}

/** 顶栏的类别章；通用文档（doc）不打章 */
const KIND_LABEL: Record<Exclude<DocKind, 'notice'>, string | null> = {
  doc: null,
  explainer: '讲解',
  plan: '方案',
  review: '评审',
}

function kindLabel(fm: NotesFrontmatter): string | null {
  if (fm.kind === 'notice') return fm.type !== undefined ? AREA_LABEL[fm.type] : '须知'
  return KIND_LABEL[fm.kind]
}

/** 页面骨架：顶栏（类别章 + 标题 + 批注开关 + 问 AI + 搜索 + 主题）+ 正文 header + 批注容器 + 页脚。 */
export function PageShell({
  frontmatter,
  markdown,
  children,
}: {
  frontmatter: NotesFrontmatter
  /** 正文源文，供「问 AI」作提示词 */
  markdown: string
  children: ReactNode
}) {
  const label = kindLabel(frontmatter)
  const reviewState = useReviewAnnotations(frontmatter)

  useEffect(() => {
    const bridge = getHostBridge()
    if (!bridge?.onReady) return
    const viewerVersion =
      document.querySelector('meta[name="viewer-version"]')?.getAttribute('content') ?? undefined
    bridge.onReady({ viewerVersion, title: frontmatter.title })
  }, [frontmatter.title])

  return (
    <>
      <TopBar
        brand={label !== null ? <Badge tone="accent">{label}</Badge> : undefined}
        title={frontmatter.title}
        extra={
          <>
            <ReviewNotesToggle
              draftCount={reviewState.draftCount}
              totalCount={reviewState.totalCount}
              isOpen={reviewState.visible}
              onToggle={() => reviewState.setRailOpen((open) => !open)}
            />
            <AskAi
              title={frontmatter.title}
              topic={frontmatter.topic}
              summary={frontmatter.summary}
              markdown={markdown}
            />
          </>
        }
        contentWidth="prose"
      />
      <div className="nv-page" data-width="prose">
        <header className="nv-page__header">
          <h1 className="nv-page__title">{frontmatter.title}</h1>
          <div className="nv-page__meta">
            {frontmatter.mr !== undefined && <Badge>MR {frontmatter.mr}</Badge>}
            {frontmatter.commit !== undefined && (
              <Badge className="nv-mono">{frontmatter.commit.slice(0, 8)}</Badge>
            )}
            <Badge>{frontmatter.date}</Badge>
          </div>
        </header>
        <ReviewNotes frontmatter={frontmatter} state={reviewState}>
          {children}
        </ReviewNotes>
        <footer className="nv-page__footer">
          {frontmatter.topic} · 生成于 {frontmatter.date} · html-notes
        </footer>
      </div>
    </>
  )
}
