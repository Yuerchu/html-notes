import { ArrowUpRight } from '@keyline-icons/react'
import { baseMarkdownRemarkPlugins } from '@yuerchu/ui/lib/markdown-plugins'
import { createElement, type ComponentType, type ReactNode } from 'react'
import ReactMarkdown, { type Components } from 'react-markdown'
import remarkDirective from 'remark-directive'
import { registeredComponents, registeredRemarkPlugins } from '@/lib/registry'
import { directiveMapper } from './mapper'
import { usePrerender } from './prerender-context'

/**
 * notes 模式 markdown 管线。基础排版（标题/段落/列表/行内 code/链接/图片…）随本模块
 * 进 notes-base chunk；directive 组件与 thead/th/tbody/pre 由各 entry 注册进
 * registry（按需装配的分界线）。装配漏组件由 mapper 的 collectAssemblyErrors 拦住。
 * 语法级 remark 插件（remark-math）同样由 entry 注册（registeredRemarkPlugins）。
 */

/** 丢掉 react-markdown 传下来的 hast node，避免它落到 DOM 上告警。 */
function dom<T extends keyof React.JSX.IntrinsicElements>(
  Tag: T,
  className?: string,
): ComponentType<{ node?: unknown; children?: ReactNode }> {
  return ({ node: _node, children, ...rest }) => createElement(Tag, { ...rest, className }, children)
}

/** 标题带 scroll-margin（index.base.css）：sticky 顶栏不遮住锚点/目录跳转的目标 */
const BASE_COMPONENTS = {
  h1: dom('h2', 'nv-h2'),
  h2: dom('h2', 'nv-h2'),
  h3: dom('h3', 'nv-h3'),
  h4: dom('h4', 'nv-h4'),
  p: dom('p', 'nv-p'),
  ul: dom('ul', 'nv-list'),
  ol: dom('ol', 'nv-list'),
  li: dom('li'),
  blockquote: dom('blockquote', 'nv-blockquote'),
  hr: dom('hr', 'nv-hr'),
  // 站内锚点（#标题 / 脚注往返）留在本页；外链新标签
  a: ({ node: _node, children, href, ...rest }: { node?: unknown; children?: ReactNode; href?: string }) => {
    const internal = href?.startsWith('#') === true
    return (
      <a
        {...rest}
        href={href}
        {...(internal ? {} : { target: '_blank', rel: 'noreferrer' })}
        className="nv-link"
      >
        {children}
        {!internal && <ArrowUpRight size={12} className="nv-link__external" aria-hidden />}
      </a>
    )
  },
  code: dom('code', 'nv-code'),
  table: ({ node: _node, children, ...rest }: { node?: unknown; children?: ReactNode }) => (
    <div className="nv-table-wrap">
      <table {...rest} className="nv-table">
        {children}
      </table>
    </div>
  ),
}

/**
 * GFM 脚注：不加 user-content- 前缀（锚点门禁与 #fn-1 直链口径一致）；标签用 div
 * 而非 h2（不走大标题样式、不被目录收进）；回跳字符用 ↑——默认的 ↩(U+21A9) 属于
 * Extended_Pictographic，与正文的无 emoji 规范不一致。模块级常量：react-markdown 的
 * effect deps 含它，不能每次渲染新建。
 */
const REMARK_REHYPE_OPTIONS = {
  clobberPrefix: '',
  footnoteLabel: '脚注',
  footnoteLabelTagName: 'div',
  footnoteLabelProperties: { className: ['footnotes-label'] },
  footnoteBackContent: '↑',
}

/** notes 模式正文渲染：GFM + directive（+ entry 注册的语法插件）→ registry 组件树。 */
export function NotesMarkdown({ markdown }: { markdown: string }) {
  const prerender = usePrerender()
  // 每次渲染读一次 registry（注册发生在 entry 模块求值期，必然早于 React 渲染）
  const components = { ...BASE_COMPONENTS, ...registeredComponents() } as unknown as Components
  return (
    <ReactMarkdown
      remarkPlugins={[
        ...baseMarkdownRemarkPlugins,
        remarkDirective,
        ...registeredRemarkPlugins(),
        [directiveMapper, { prerender }],
      ]}
      remarkRehypeOptions={REMARK_REHYPE_OPTIONS}
      components={components}
    >
      {markdown}
    </ReactMarkdown>
  )
}
