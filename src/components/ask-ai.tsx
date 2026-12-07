import { Sparkles } from '@keyline-icons/react'
import { Button } from '@yuerchu/ui/components/button/button'
import { Menu, MenuItem, MenuTrigger } from '@yuerchu/ui/components/menu/menu'
import { announce } from '@yuerchu/ui/lib/announce'
import { copyText } from '@yuerchu/ui/lib/copy'
import { ChevronDownIcon, CopyIcon } from '@yuerchu/ui/lib/icons'
import { useEffect, useRef, useState } from 'react'
import type { Key } from 'react-aria-components'
import { hostLimits } from '@/lib/host'

/**
 * 顶栏「问 AI」：把文档交给用户自己的 AI。
 * - Claude Code 注册了 claude-cli:// 协议（`claude-cli://open?q=…`，q 上限 5000 字符）。
 *   本地 file:// 打开时，直接传「摘要 + 本机路径 + 原文行号（读 meta[name=source-lines]）」：
 *   简单问题看摘要即可回答，需要细节时 Claude 直接按行号读原文，不灌全文也不必跑 extract。
 *   非本地打开（如 HTTP）则退回传正文（超长时提示用「复制提示词」）。
 * - 复制提示词：复制整篇 Markdown，用于粘贴给无法读取本机路径的网页版 AI / Codex / ChatGPT。
 * - IM 文件预览（飞书 UA、沙箱 iframe）里导航不到自定义协议，只留复制。
 */

/** Claude Code 对 q 的上限（claude.exe 内的常量），留一点余量给换行规整 */
const CLAUDE_QUERY_MAX = 4900

function fullPrompt(title: string, markdown: string): string {
  return `下面是一份文档《${title}》，先读完，然后等我提问。\n\n${markdown}`
}

/** file:///C:/a%20b/x.html → C:/a b/x.html；不是本地文件返回 null */
function localPath(): string | null {
  if (window.location.protocol !== 'file:') return null
  return decodeURIComponent(window.location.pathname).replace(/^\/([A-Za-z]:)/, '$1')
}

/** 读取 finalizeHtml 写入的原文行号范围（如 "18-162"），缺省返回 null */
function sourceLines(): string | null {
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

function isFramed(): boolean {
  try {
    return window.self !== window.top
  } catch {
    return true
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

export function AskAi({ title, summary, markdown }: { title: string; summary: string; markdown: string }) {
  const [copied, setCopied] = useState(false)
  const timer = useRef<number | undefined>(undefined)
  useEffect(() => () => window.clearTimeout(timer.current), [])
  const plan = claudePlan(title, summary, markdown)

  const onAction = (key: Key) => {
    if (key === 'claude' && plan.kind !== 'none') {
      window.location.href = `claude-cli://open?q=${encodeURIComponent(plan.prompt)}`
      return
    }
    if (key === 'copy') {
      copyText(fullPrompt(title, markdown)).then(
        () => {
          window.clearTimeout(timer.current)
          setCopied(true)
          timer.current = window.setTimeout(() => setCopied(false), 1600)
          announce('提示词已复制')
        },
        () => announce('复制提示词失败', 'assertive'),
      )
    }
  }

  return (
    <MenuTrigger>
      <Button variant="ghost" size="sm" icon={<Sparkles size={16} />} iconRight={<ChevronDownIcon />}>
        {copied ? '已复制' : '问 AI'}
      </Button>
      <Menu onAction={onAction} placement="bottom end">
        <MenuItem
          id="claude"
          icon={<Sparkles size={16} />}
          isDisabled={plan.kind === 'none'}
          description={
            plan.kind === 'path'
              ? plan.lines !== null
                ? `传摘要与路径（原文第 ${plan.lines} 行），按需直读不灌全文`
                : '传摘要与文件路径，按需读取原文'
              : plan.kind === 'full'
                ? '整篇正文作为提示词，回车后发送'
                : plan.reason
          }
        >
          在 Claude Code 中提问
        </MenuItem>
        <MenuItem id="copy" icon={<CopyIcon />} description="复制整篇正文，粘贴给 Codex、ChatGPT 等">
          复制提示词
        </MenuItem>
      </Menu>
    </MenuTrigger>
  )
}
