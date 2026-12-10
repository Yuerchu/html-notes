import { Check, Copy, MessageSquare, Quote, Send, X } from '@keyline-icons/react'
import { AnnotatedDocument, type Annotation, type TextQuote } from '@yuerchu/ui/components/annotated-document/annotated-document'
import { Badge } from '@yuerchu/ui/components/badge/badge'
import { Button } from '@yuerchu/ui/components/button/button'
import { announce } from '@yuerchu/ui/lib/announce'
import { copyText } from '@yuerchu/ui/lib/copy'
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import {
  getHostBridge,
  hasHostAi,
  readStorage,
  writeStorage,
  type HostAiAnnotationItem,
} from '@/lib/host'
import { storageScope, type NotesFrontmatter } from '@/runtime/directives'
import {
  buildAnnotationsAuthorMarkdown,
  buildAnnotationsHostPayload,
  buildSelectionHostPayload,
} from './ask-ai'
import './review-notes.css'

/**
 * 审阅批注层（基于上游 AnnotatedDocument）：
 * - 平时 0 批注时收起批注栏，不占宽屏正文空间、不抢右侧目录；
 * - 划词即弹「添加批注」（在 AGY 等 harness 下旁边还提供一键「引用到 <宿主>」）；
 * - 批注草稿持久化在 localStorage（沙箱安全读写），支持单条或批量分流：
 *   「发给 AI / 引用到输入框」与「复制给作者（纯 Markdown 引文 + 批注）」。
 */

interface StoredAnnotation {
  id: string
  quote: TextQuote
  body: string
  section?: string
  state: 'draft' | 'submitted'
}

function loadAnnotations(storageKey: string): StoredAnnotation[] {
  const raw = readStorage(storageKey)
  if (!raw) return []
  try {
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.filter(
      (item): item is StoredAnnotation =>
        item &&
        typeof item === 'object' &&
        typeof item.id === 'string' &&
        typeof item.body === 'string' &&
        item.quote &&
        typeof item.quote.exact === 'string',
    )
  } catch {
    return []
  }
}

/** 顺着 DOM 向上/向前找选区或引文所在的最近章节标题（h2 / h3 / h4） */
function findSectionForNode(root: HTMLElement | null, target: Node | null): string | undefined {
  if (!root || !target) return undefined
  const headings = Array.from(root.querySelectorAll<HTMLElement>('h2, h3, h4'))
  let last: string | undefined
  for (const h of headings) {
    const rel = h.compareDocumentPosition(target)
    if (rel & Node.DOCUMENT_POSITION_FOLLOWING || h.contains(target)) {
      const text = h.textContent?.trim()
      if (text) last = text
    } else {
      break
    }
  }
  return last
}

function findSectionFromSelection(root: HTMLElement | null): string | undefined {
  const sel = document.getSelection()
  if (!sel || sel.rangeCount === 0) return undefined
  return findSectionForNode(root, sel.getRangeAt(0).startContainer)
}

export function useReviewAnnotations(frontmatter: NotesFrontmatter) {
  const storageKey = `${storageScope(frontmatter)}-annotations`
  const [items, setItems] = useState<StoredAnnotation[]>(() => loadAnnotations(storageKey))
  const [railOpen, setRailOpen] = useState(false)
  const [drafting, setDrafting] = useState(false)

  const persist = useCallback(
    (updater: (prev: StoredAnnotation[]) => StoredAnnotation[]) => {
      setItems((prev) => {
        const next = updater(prev)
        writeStorage(storageKey, JSON.stringify(next))
        return next
      })
    },
    [storageKey],
  )

  const draftCount = items.filter((a) => a.state === 'draft').length
  const visible = railOpen || drafting

  useEffect(() => {
    if (visible) {
      document.documentElement.dataset['nvRailOpen'] = 'true'
    } else {
      delete document.documentElement.dataset['nvRailOpen']
    }
    return () => {
      delete document.documentElement.dataset['nvRailOpen']
    }
  }, [visible])

  return {
    items,
    draftCount,
    totalCount: items.length,
    visible,
    railOpen,
    setRailOpen,
    setDrafting,
    persist,
  }
}

export function ReviewNotesToggle({
  draftCount,
  totalCount,
  isOpen,
  onToggle,
}: {
  draftCount: number
  totalCount: number
  isOpen: boolean
  onToggle: () => void
}) {
  const count = draftCount > 0 ? draftCount : totalCount
  return (
    <Button
      variant={isOpen ? 'secondary' : 'ghost'}
      size="sm"
      icon={<MessageSquare size={16} />}
      onPress={onToggle}
      aria-pressed={isOpen}
    >
      批注
      {count > 0 && (
        <Badge size="sm" tone={draftCount > 0 ? 'accent' : 'neutral'} className="nv-review-toggle__badge">
          {count}
        </Badge>
      )}
    </Button>
  )
}

export function ReviewNotes({
  frontmatter,
  state,
  children,
}: {
  frontmatter: NotesFrontmatter
  state: ReturnType<typeof useReviewAnnotations>
  children: ReactNode
}) {
  const bridge = getHostBridge()
  const hostAiReady = hasHostAi(bridge)
  const hostName = bridge?.name ?? 'AI'
  const wrapRef = useRef<HTMLDivElement>(null)
  const [statusFlash, setStatusFlash] = useState<string | null>(null)
  const flashTimer = useRef<number | undefined>(undefined)
  useEffect(() => () => window.clearTimeout(flashTimer.current), [])

  const flash = (msg: string, politeness: 'polite' | 'assertive' = 'polite') => {
    window.clearTimeout(flashTimer.current)
    setStatusFlash(msg)
    flashTimer.current = window.setTimeout(() => setStatusFlash(null), 2000)
    announce(msg, politeness)
  }

  const { items, draftCount, visible, setRailOpen, setDrafting, persist } = state

  const annotations: Annotation[] = items.map((item) => ({
    id: item.id,
    quote: item.quote,
    body: item.body,
    state: item.state,
    author: item.section ? <span className="nv-review-section">{item.section}</span> : undefined,
  }))

  const toHostItems = (list: StoredAnnotation[]): HostAiAnnotationItem[] =>
    list.map((a) => ({ quote: a.quote.exact, section: a.section, body: a.body }))

  const targetBatch = draftCount > 0 ? items.filter((a) => a.state === 'draft') : items

  const handleAdd = (quote: TextQuote, body: string) => {
    const section = findSectionFromSelection(wrapRef.current)
    const entry: StoredAnnotation = {
      id: `ann-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      quote,
      body,
      section,
      state: 'draft',
    }
    persist((prev) => [...prev, entry])
    setRailOpen(true)
  }

  const handleEdit = (id: string, body: string) => {
    persist((prev) => prev.map((a) => (a.id === id ? { ...a, body } : a)))
  }

  const handleRemove = (id: string) => {
    persist((prev) => prev.filter((a) => a.id !== id))
  }

  const markSubmitted = (ids: string[]) => {
    const idSet = new Set(ids)
    persist((prev) => prev.map((a) => (idSet.has(a.id) ? { ...a, state: 'submitted' } : a)))
  }

  const sendBatchToHost = (mode: 'send' | 'attach', batch: StoredAnnotation[]) => {
    if (batch.length === 0) return
    const payload = buildAnnotationsHostPayload(frontmatter.title, frontmatter.topic, toHostItems(batch))
    if (mode === 'send' && bridge?.ai?.sendPrompt) {
      Promise.resolve(bridge.ai.sendPrompt(payload)).then(
        () => {
          markSubmitted(batch.map((a) => a.id))
          flash(`已发送 ${batch.length} 条批注给 ${hostName}`)
        },
        () => flash(`发送到 ${hostName} 失败`, 'assertive'),
      )
      return
    }
    if (mode === 'attach' && bridge?.ai?.attachContext) {
      Promise.resolve(bridge.ai.attachContext(payload)).then(
        () => flash(`已将 ${batch.length} 条批注引用到 ${hostName} 输入框`),
        () => flash(`引用到 ${hostName} 失败`, 'assertive'),
      )
      return
    }
    copyText(payload.prompt).then(
      () => flash(`已复制 ${batch.length} 条 AI 批注提示词`),
      () => flash('复制失败', 'assertive'),
    )
  }

  const copyBatchForAuthor = (batch: StoredAnnotation[]) => {
    if (batch.length === 0) return
    const md = buildAnnotationsAuthorMarkdown(frontmatter.title, toHostItems(batch))
    copyText(md).then(
      () => flash(`已复制 ${batch.length} 条批注，可直接发给作者`),
      () => flash('复制失败', 'assertive'),
    )
  }

  const handleSingleAi = (id: string) => {
    const target = items.find((a) => a.id === id)
    if (!target) return
    const payload = buildSelectionHostPayload(
      frontmatter.title,
      frontmatter.topic,
      target.quote.exact,
      target.section,
      target.body,
    )
    if (bridge?.ai?.sendPrompt) {
      Promise.resolve(bridge.ai.sendPrompt(payload)).then(
        () => {
          markSubmitted([target.id])
          flash(`已将该条批注发给 ${hostName}`)
        },
        () => flash(`发送到 ${hostName} 失败`, 'assertive'),
      )
      return
    }
    if (bridge?.ai?.attachContext) {
      Promise.resolve(bridge.ai.attachContext(payload)).then(
        () => flash(`已引用到 ${hostName} 输入框`),
        () => flash(`引用到 ${hostName} 失败`, 'assertive'),
      )
      return
    }
    copyText(payload.prompt).then(
      () => flash('已复制该条 AI 提示词'),
      () => flash('复制失败', 'assertive'),
    )
  }

  const handleSingleAuthorCopy = (id: string) => {
    const target = items.find((a) => a.id === id)
    if (!target) return
    const md = buildAnnotationsAuthorMarkdown(frontmatter.title, toHostItems([target]))
    copyText(md).then(
      () => flash('已复制该条批注给作者'),
      () => flash('复制失败', 'assertive'),
    )
  }

  const railHeader = (
    <div className="nv-review-header">
      <div className="nv-review-header__title">
        <span>批注</span>
        {items.length > 0 && (
          <Badge size="sm" tone={draftCount > 0 ? 'accent' : 'neutral'}>
            {draftCount > 0 ? `${draftCount} 待发` : `${items.length} 条`}
          </Badge>
        )}
      </div>
      <div className="nv-review-header__actions">
        {items.length > 0 && (
          <Button
            size="sm"
            variant="ghost"
            onPress={() => {
              persist(() => [])
              flash('已清空全部批注')
            }}
          >
            清空
          </Button>
        )}
        <Button
          size="sm"
          variant="ghost"
          icon={<X size={14} />}
          aria-label="收起批注栏"
          onPress={() => setRailOpen(false)}
        />
      </div>
    </div>
  )

  const railFooter =
    items.length > 0 ? (
      <div className="nv-review-footer">
        {statusFlash && (
          <p className="nv-review-footer__status">
            <Check size={14} aria-hidden />
            <span>{statusFlash}</span>
          </p>
        )}
        <div className="nv-review-footer__primary">
          {hostAiReady && bridge?.ai?.sendPrompt && (
            <Button
              size="sm"
              icon={<Send size={14} />}
              onPress={() => sendBatchToHost('send', targetBatch)}
            >
              发给 {hostName}（{targetBatch.length}）
            </Button>
          )}
          {hostAiReady && bridge?.ai?.attachContext && (
            <Button
              size="sm"
              variant={bridge.ai.sendPrompt ? 'secondary' : 'primary'}
              icon={<Quote size={14} />}
              onPress={() => sendBatchToHost('attach', targetBatch)}
            >
              引用到输入框（{targetBatch.length}）
            </Button>
          )}
          {!hostAiReady && (
            <Button
              size="sm"
              icon={<Send size={14} />}
              onPress={() => sendBatchToHost('send', targetBatch)}
            >
              复制给 AI（{targetBatch.length}）
            </Button>
          )}
          <Button
            size="sm"
            variant="secondary"
            icon={<Copy size={14} />}
            onPress={() => copyBatchForAuthor(targetBatch)}
          >
            复制给作者（{targetBatch.length}）
          </Button>
        </div>
      </div>
    ) : statusFlash ? (
      <p className="nv-review-footer__status">
        <Check size={14} aria-hidden />
        <span>{statusFlash}</span>
      </p>
    ) : null

  return (
    <div ref={wrapRef} className="nv-review-wrap">
      <AnnotatedDocument
        className="nv-annotated"
        aria-label={frontmatter.title}
        annotations={annotations}
        onAdd={handleAdd}
        onEdit={handleEdit}
        onRemove={handleRemove}
        onDraftChange={(isDrafting) => {
          setDrafting(isDrafting)
          if (isDrafting) setRailOpen(true)
        }}
        selectionActions={
          bridge?.ai?.attachContext
            ? (quote, { clearSelection }) => (
                <Button
                  size="sm"
                  variant="secondary"
                  icon={<Quote size={14} />}
                  onPress={() => {
                    const section = findSectionFromSelection(wrapRef.current)
                    const payload = buildSelectionHostPayload(frontmatter.title, frontmatter.topic, quote.exact, section)
                    Promise.resolve(bridge.ai?.attachContext?.(payload)).then(
                      () => {
                        clearSelection()
                        flash(`已引用选段到 ${hostName} 输入框`)
                      },
                      () => flash(`引用到 ${hostName} 失败`, 'assertive'),
                    )
                  }}
                >
                  引用到 {hostName}
                </Button>
              )
            : undefined
        }
        annotationActions={(annotation) => (
          <>
            <Button
              size="sm"
              variant="ghost"
              onPress={() => handleSingleAi(annotation.id)}
            >
              {hostAiReady ? `问 ${hostName}` : '问 AI'}
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onPress={() => handleSingleAuthorCopy(annotation.id)}
            >
              复制给作者
            </Button>
          </>
        )}
        railHeader={railHeader}
        railFooter={railFooter}
      >
        <main className="nv-page__main nv-prose">{children}</main>
      </AnnotatedDocument>
      {visible && (
        <div
          className="nv-review-backdrop nv-print-hidden"
          aria-hidden="true"
          onClick={() => setRailOpen(false)}
        />
      )}
    </div>
  )
}
