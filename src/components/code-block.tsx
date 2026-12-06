import { CopyButton } from '@yuerchu/ui/components/copy-button/copy-button'
import { useEffect, useState, type ReactNode } from 'react'
import { fileIconUrl, languageIconUrl } from '@/highlight/file-icon'
import { highlight, PLAIN, resolveLanguage, start } from '@/highlight/shiki'
import './code-block.css'

/** hast 节点的最小结构（避免引入 @types/hast 依赖）。 */
interface HastNode {
  type: string
  tagName?: string
  value?: string
  data?: { meta?: string }
  properties?: { className?: string[] }
  children?: HastNode[]
}

function rawText(node: HastNode | undefined): string {
  if (!node) return ''
  if (node.type === 'text') return node.value ?? ''
  return (node.children ?? []).map(rawText).join('')
}

/** fence 的 meta 里解析 title="..."（如 ```python title="x.py"）。 */
function parseTitle(meta: string | undefined): string | undefined {
  const m = meta?.match(/title="([^"]*)"/)
  return m?.[1]
}

/**
 * pre 元素接管：shiki 双主题高亮 + material 文件图标头部条 + 复制按钮（yuerchu-ui CopyButton，
 * 剪贴板不可用时它自己退回 execCommand）。
 * 内容与语言直接从 hast 节点取（React children 弃用不渲染）。
 */
export function CodeBlock({ node }: { node?: HastNode; children?: ReactNode }) {
  const codeNode = node?.children?.find((c) => c.tagName === 'code')
  const code = rawText(codeNode).replace(/\n$/, '')
  const classNames = codeNode?.properties?.className ?? []
  const langLabel = classNames
    .find((c) => c.startsWith('language-'))
    ?.slice('language-'.length)
  const language = resolveLanguage(langLabel)
  const meta = codeNode?.data?.meta
  const title = parseTitle(meta)

  const [html, setHtml] = useState('')
  useEffect(() => {
    let alive = true
    void start().then(() => {
      if (alive) setHtml(highlight(code, language, meta))
    })
    return () => {
      alive = false
    }
  }, [code, language, meta])

  const icon = title !== undefined ? fileIconUrl(title) : languageIconUrl(language)

  return (
    <figure className="code-block">
      <figcaption className="code-block__header">
        <img src={icon} alt="" aria-hidden className="code-block__icon" />
        <span className="code-block__title">{title ?? (language === PLAIN ? 'text' : language)}</span>
        <CopyButton value={code} label="复制" size="sm" variant="ghost" className="code-block__copy" />
      </figcaption>
      {html ? (
        // shiki 产出的 <pre> 已带 token span；主题选边规则在 code-block.css
        <div className="shiki-host" dangerouslySetInnerHTML={{ __html: html }} />
      ) : (
        <pre className="code-block__plain">
          <code>{code}</code>
        </pre>
      )}
    </figure>
  )
}
