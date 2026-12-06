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
 * 顶栏「问 AI」：把正文交给用户自己的 AI。
 * - Claude Code 注册了 claude-cli:// 协议（`claude-cli://open?q=…`，q 上限 5000 字符，超了 Claude Code 直接报错）。
 *   正文放得下就整篇传；放不下且是本地文件，就只传路径和还原源文的命令。
 * - Codex 没有可拉起的协议 ⇒ 只能复制提示词，自己粘贴。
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

function pathPrompt(title: string, path: string): string {
  return (
    `读一下这份文档《${title}》：${path}\n` +
    '它是 html-notes 生成的单文件 HTML，正文是嵌在里面的 markdown，不要直接读整个 HTML；先用\n' +
    `node ~/.claude/tools/html-notes/cli.mjs extract --in "${path}" --out <临时目录>/doc.md\n` +
    '还原出 markdown 再读。读完等我提问。'
  )
}

function isFramed(): boolean {
  try {
    return window.self !== window.top
  } catch {
    return true
  }
}

type Plan = { kind: 'full'; prompt: string } | { kind: 'path'; prompt: string } | { kind: 'none'; reason: string }

function claudePlan(title: string, markdown: string): Plan {
  // 飞书预览不一定是 iframe，但实测外部跳转全无反应（src/lib/host.ts）——两种都判
  const host = hostLimits()
  if (!host.popups) return { kind: 'none', reason: `${host.name ?? '当前宿主'}里打不开本机应用，请下载后用浏览器打开` }
  if (isFramed()) return { kind: 'none', reason: '嵌入预览里打不开本机应用，请用浏览器打开文件' }
  const full = fullPrompt(title, markdown)
  if (full.length <= CLAUDE_QUERY_MAX) return { kind: 'full', prompt: full }
  const path = localPath()
  if (path !== null) return { kind: 'path', prompt: pathPrompt(title, path) }
  return { kind: 'none', reason: '正文太长，请用「复制提示词」' }
}

export function AskAi({ title, markdown }: { title: string; markdown: string }) {
  const [copied, setCopied] = useState(false)
  const timer = useRef<number | undefined>(undefined)
  useEffect(() => () => window.clearTimeout(timer.current), [])
  const plan = claudePlan(title, markdown)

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
            plan.kind === 'full'
              ? '整篇正文作为提示词，回车后发送'
              : plan.kind === 'path'
                ? '正文较长，改为传文件路径让 Claude 自己读'
                : plan.reason
          }
        >
          在 Claude Code 中提问
        </MenuItem>
        <MenuItem id="copy" icon={<CopyIcon />} description="整篇正文，粘贴给 Codex、ChatGPT 等">
          复制提示词
        </MenuItem>
      </Menu>
    </MenuTrigger>
  )
}
