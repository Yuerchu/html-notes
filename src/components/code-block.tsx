import { CopyButton } from '@yuerchu/ui/components/copy-button/copy-button'
import './code-block.css'

/**
 * 代码块（x-code）：高亮 HTML 与文件图标均由 CLI 预渲染进 payload.prerender，
 * 浏览器侧零 Shiki 引擎与语法数据、首帧同步渲染无闪烁，亮暗主题走 code-block.css 变量选边。
 */
export function CodeBlock({
  code,
  html,
  title,
  icon,
}: {
  node?: unknown
  code: string
  html: string
  title: string
  icon?: string
}) {
  return (
    <figure className="code-block">
      <figcaption className="code-block__header">
        {icon && <img src={icon} alt="" aria-hidden className="code-block__icon" />}
        <span className="code-block__title">{title}</span>
        <CopyButton value={code} label="复制" size="sm" variant="ghost" className="code-block__copy" />
      </figcaption>
      <div className="shiki-host" dangerouslySetInnerHTML={{ __html: html }} />
    </figure>
  )
}
