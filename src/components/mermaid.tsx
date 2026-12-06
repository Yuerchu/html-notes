import { useRef } from 'react'
import { svgToImage } from '@/lib/figure-image'
import { FigureFrame } from './figure-frame'

/**
 * Mermaid 图：svg 由 CLI 用 beautiful-mermaid 预渲染，颜色为 CSS 变量随主题。
 * 点图打开灯箱（按当前主题把变量算成实际颜色再转图）；工具条可复制源码或图片。
 */
export function XMermaid({ svg, source }: { svg: string; source?: string }) {
  const host = useRef<HTMLSpanElement>(null)
  const kind = source?.trim().split(/\s/, 1)[0]
  const alt = kind ? `Mermaid 图（${kind}）` : 'Mermaid 图'
  return (
    <FigureFrame
      as="div"
      className="x-mermaid"
      alt={alt}
      // svgToImage 已按视口放大过固有尺寸，复制时不再二次放大
      vector={false}
      source={source}
      getImage={() => {
        const el = host.current?.querySelector('svg')
        if (!el) throw new Error('Mermaid 图还没渲染')
        return svgToImage(el)
      }}
    >
      {/* span：外层可点区域是 button，里面只能放行内内容 */}
      <span ref={host} className="x-mermaid__svg" dangerouslySetInnerHTML={{ __html: svg }} />
    </FigureFrame>
  )
}
