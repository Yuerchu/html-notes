import { ArrowUpRight, Quote, Send, Sparkles } from '@keyline-icons/react'
import { Button } from '@yuerchu/ui/components/button/button'
import { Menu, MenuItem, MenuTrigger } from '@yuerchu/ui/components/menu/menu'
import { announce } from '@yuerchu/ui/lib/announce'
import { copyText } from '@yuerchu/ui/lib/copy'
import { ChevronDownIcon, CopyIcon } from '@yuerchu/ui/lib/icons'
import { useEffect, useRef, useState } from 'react'
import type { Key } from 'react-aria-components'
import {
  getHostBridge,
  hasHostAi,
  hostLimits,
  isFramed,
  type HostAiAnnotationItem,
  type HostAiPayload,
} from '@/lib/host'

/**
 * 顶栏「问 AI」与跨组件共用的提示词构造器。
 * - 宿主注入了 `window.__HTML_NOTES_HOST__.ai` 时（如 Antigravity MCP App），
 *   隐藏无法在嵌入态打开的 Claude Code 本地协议项，改为宿主原生动作（引用到输入框 / 当前会话 / 新会话）。
 * - 普通浏览器 / 飞书预览下保持原有逻辑：file:// 走 `claude-cli://open?q=…` + 复制提示词。
 */

/** Claude Code 对 q 的上限（claude.exe 内的常量），留一点余量给换行规整 */
const CLAUDE_QUERY_MAX = 4900

export function fullPrompt(title: string, markdown: string): string {
  return `下面是一份文档《${title}》，先读完，然后等我提问。\n\n${markdown}`
}

/** file:///C:/a%20b/x.html → C:/a b/x.html；不是本地文件返回 null */
export function localPath(): string | null {
  if (typeof window === 'undefined' || window.location.protocol !== 'file:') return null
  return decodeURIComponent(window.location.pathname).replace(/^\/([A-Za-z]:)/, '$1')
}

/** 读取 finalizeHtml 写入的原文行号范围（如 "18-162"），缺省返回 null */
export function sourceLines(): string | null {
  if (typeof document === 'undefined') return null
  const value = document.querySelector('meta[name="source-lines"]')?.getAttribute('content')?.trim()
  return value !== undefined && /^\d+-\d+$/.test(value) ? value : null
}

function pathPrompt(title: string, summary: string, path: string, lines: string | null): string {
  const readHint =
    lines !== null
      ? `它是 html-notes 单文件 HTML，Markdown 原文位于第 ${lines} 行（后面是运行时代码，直接跳过）。\n` +
        `简单问题请先根据上方摘要回答；需要细节时直接按行号读取第 ${lines} 行即可。`
      : '它是 html-notes 单文件 HTML，第 1 行注释标明了 Markdown 原文所在行号（跳过后面的运行时代码）。\n' +
        '简单问题请先根据上方摘要回答；需要细节时先读第 1 行再按行号读取原文。'
  const header = `关于文档《${title}》\n文件：${path}\n\n摘要：\n`
  const footer = `\n\n${readHint}\n先读完摘要，等我提问。`
  const budget = Math.max(0, CLAUDE_QUERY_MAX - header.length - footer.length)
  const cleanSummary = summary.trim()
  const body = cleanSummary.length <= budget ? cleanSummary : `${cleanSummary.slice(0, Math.max(0, budget - 1))}…`
  return `${header}${body}${footer}`
}

export function buildDocumentHostPayload(title: string, topic: string, summary: string, markdown: string): HostAiPayload {
  const lines = sourceLines()
  const path = localPath()
  const headerLines = [`文档：《${title}》`]
  if (path !== null) headerLines.push(`文件：${path}`)
  if (lines !== null) headerLines.push(`Markdown 原文行号：第 ${lines} 行`)
  const body = summary.trim() ? `摘要：\n${summary.trim()}` : markdown.slice(0, 2000)
  return {
    kind: 'document',
    title,
    topic,
    prompt: `${headerLines.join('\n')}\n\n${body}\n\n请先了解这份文档，等我提问。`,
  }
}

export function buildSelectionHostPayload(
  title: string,
  topic: string,
  selection: string,
  section?: string,
  question?: string,
): HostAiPayload {
  const loc = section ? `《${title}》 / ${section}` : `《${title}》`
  const quoted = selection
    .trim()
    .split('\n')
    .map((line) => `> ${line}`)
    .join('\n')
  const prompt = question
    ? `关于文档 ${loc} 中的这段内容：\n\n${quoted}\n\n我的问题/意见：\n${question.trim()}`
    : `引用自文档 ${loc}：\n\n${quoted}`
  return {
    kind: 'selection',
    title,
    topic,
    selection: selection.trim(),
    section,
    question: question?.trim(),
    prompt,
  }
}

export function buildAnnotationsAuthorMarkdown(title: string, items: HostAiAnnotationItem[]): string {
  const blocks = items.map((item, idx) => {
    const heading = item.section ? `### ${idx + 1}. ${item.section}` : `### ${idx + 1}.`
    const quoted = item.quote
      .trim()
      .split('\n')
      .map((line) => `> ${line}`)
      .join('\n')
    return `${heading}\n\n${quoted}\n\n${item.body.trim()}`
  })
  return `## 关于《${title}》的反馈（共 ${items.length} 条）\n\n${blocks.join('\n\n')}`
}

export function buildAnnotationsHostPayload(
  title: string,
  topic: string,
  items: HostAiAnnotationItem[],
): HostAiPayload {
  const path = localPath()
  const lines = sourceLines()
  const header = [`关于文档《${title}》的批注（共 ${items.length} 条）：`]
  if (path !== null) header.push(`文件：${path}${lines !== null ? `（Markdown 原文第 ${lines} 行）` : ''}`)
  const body = items
    .map((item, idx) => {
      const loc = item.section ? `（章节：${item.section}）` : ''
      const quoted = item.quote
        .trim()
        .split('\n')
        .map((line) => `> ${line}`)
        .join('\n')
      return `${idx + 1}. ${loc}\n${quoted}\n\n意见/疑问：${item.body.trim()}`
    })
    .join('\n\n')
  return {
    kind: 'annotations',
    title,
    topic,
    annotations: items,
    prompt: `${header.join('\n')}\n\n${body}\n\n请逐条回应或根据以上意见修订。`,
  }
}

type Plan =
  | { kind: 'path'; prompt: string; lines: string | null }
  | { kind: 'full'; prompt: string }
  | { kind: 'none'; reason: string }

function claudePlan(title: string, summary: string, markdown: string): Plan {
  // 飞书预览不一定是 iframe，但实测外部跳转全无反应（src/lib/host.ts）——两种都判
  const host = hostLimits()
  if (!host.popups) return { kind: 'none', reason: `${host.name ?? '当前宿主'}里打不开本机应用，请下载后用浏览器打开` }
  if (isFramed()) return { kind: 'none', reason: '嵌入预览里打不开本机应用，请用浏览器打开文件' }
  const path = localPath()
  if (path !== null) {
    const lines = sourceLines()
    return { kind: 'path', prompt: pathPrompt(title, summary, path, lines), lines }
  }
  const full = fullPrompt(title, markdown)
  if (full.length <= CLAUDE_QUERY_MAX) return { kind: 'full', prompt: full }
  return { kind: 'none', reason: '正文太长，请用「复制提示词」' }
}

export function AskAi({
  title,
  topic,
  summary,
  markdown,
}: {
  title: string
  topic: string
  summary: string
  markdown: string
}) {
  const bridge = getHostBridge()
  const [feedback, setFeedback] = useState<string | null>(null)
  const timer = useRef<number | undefined>(undefined)
  useEffect(() => () => window.clearTimeout(timer.current), [])

  if (bridge?.ui?.hideAskAi) return null

  const flash = (label: string, liveMsg: string, politeness: 'polite' | 'assertive' = 'polite') => {
    window.clearTimeout(timer.current)
    setFeedback(label)
    timer.current = window.setTimeout(() => setFeedback(null), 1800)
    announce(liveMsg, politeness)
  }

  const hostAiReady = hasHostAi(bridge)
  const plan = hostAiReady ? null : claudePlan(title, summary, markdown)

  const onAction = (key: Key) => {
    if (key === 'copy') {
      copyText(fullPrompt(title, markdown)).then(
        () => flash('已复制', '提示词已复制'),
        () => announce('复制提示词失败', 'assertive'),
      )
      return
    }
    if (bridge?.ai) {
      const payload = buildDocumentHostPayload(title, topic, summary, markdown)
      if (key === 'host-attach' && bridge.ai.attachContext) {
        Promise.resolve(bridge.ai.attachContext(payload)).then(
          () => flash('已引用', `已引用到 ${bridge.name} 输入框`),
          () => announce(`引用到 ${bridge.name} 失败`, 'assertive'),
        )
        return
      }
      if (key === 'host-send' && bridge.ai.sendPrompt) {
        Promise.resolve(bridge.ai.sendPrompt(payload)).then(
          () => flash('已发送', `已发送到 ${bridge.name} 当前会话`),
          () => announce(`发送到 ${bridge.name} 失败`, 'assertive'),
        )
        return
      }
      if (key === 'host-new' && bridge.ai.askInNewChat) {
        Promise.resolve(bridge.ai.askInNewChat(payload)).then(
          () => flash('已新开', `已在 ${bridge.name} 新会话中打开`),
          () => announce(`在 ${bridge.name} 新开会话失败`, 'assertive'),
        )
        return
      }
    }
    if (key === 'claude' && plan && plan.kind !== 'none') {
      window.location.href = `claude-cli://open?q=${encodeURIComponent(plan.prompt)}`
    }
  }

  return (
    <MenuTrigger>
      <Button variant="ghost" size="sm" icon={<Sparkles size={16} />} iconRight={<ChevronDownIcon />}>
        {feedback ?? '问 AI'}
      </Button>
      <Menu onAction={onAction} placement="bottom end">
        {hostAiReady && bridge?.ai ? (
          <>
            {bridge.ai.attachContext && (
              <MenuItem
                id="host-attach"
                icon={<Quote size={16} />}
                description={`挂到 ${bridge.name} 输入框上下文，补充问题后再发`}
              >
                引用文档到 {bridge.name}
              </MenuItem>
            )}
            {bridge.ai.sendPrompt && (
              <MenuItem
                id="host-send"
                icon={<Send size={16} />}
                description={`把文档摘要发到当前 ${bridge.name} 会话`}
              >
                在当前会话中提问
              </MenuItem>
            )}
            {bridge.ai.askInNewChat && (
              <MenuItem
                id="host-new"
                icon={<ArrowUpRight size={16} />}
                description={`新开后台会话，不打断当前对话`}
              >
                在 {bridge.name} 新会话中提问
              </MenuItem>
            )}
          </>
        ) : (
          <MenuItem
            id="claude"
            icon={<Sparkles size={16} />}
            isDisabled={!plan || plan.kind === 'none'}
            description={
              plan?.kind === 'path'
                ? plan.lines !== null
                  ? `传摘要与路径（原文第 ${plan.lines} 行），按需直读不灌全文`
                  : '传摘要与文件路径，按需读取原文'
                : plan?.kind === 'full'
                  ? '整篇正文作为提示词，回车后发送'
                  : (plan?.reason ?? '')
            }
          >
            在 Claude Code 中提问
          </MenuItem>
        )}
        <MenuItem id="copy" icon={<CopyIcon />} description="复制整篇正文，粘贴给 Codex、ChatGPT 等">
          复制提示词
        </MenuItem>
      </Menu>
    </MenuTrigger>
  )
}
