/**
 * 公式渲染：html 是 CLI 用 KaTeX（output: mathml）预渲染的
 * <span class="katex"><math …>，浏览器零 JS。刻意不引 katex.css——它的
 * .katex 字体规则会把 MathML 塞进不存在的 KaTeX_Main 字体，破坏原生渲染。
 */
export function XMath({ html, display }: { html: string; display: 'inline' | 'block' }) {
  if (display === 'block') {
    return <div className="x-math x-math--block" dangerouslySetInnerHTML={{ __html: html }} />
  }
  return <span className="x-math" dangerouslySetInnerHTML={{ __html: html }} />
}
