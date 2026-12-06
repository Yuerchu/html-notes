import { TableOfContents, type TocItem } from '@yuerchu/ui/components/table-of-contents/table-of-contents'
import { useEffect, useState } from 'react'
import { collectDomHeadings, TOC_MIN_H2 } from '@/runtime/headings'
import './toc.css'

/**
 * 右侧目录（yuerchu-ui TableOfContents，scroll-spy 内置）：只收正文顶层 h2/h3；
 * 视口够宽（正文两侧放得下）才显示，窄屏靠搜索面板的标题组导航；打印隐藏。
 * CLI 按顶层标题数装配本 entry（page-toc）；dev 全量注册时靠组件内二次门。
 */

/** sticky 顶栏 56px + 24px 余量 */
const NAV_OFFSET_PX = 80

export function PageToc() {
  const [items, setItems] = useState<TocItem[]>([])
  // 正文与本组件同一 commit，effect 时 DOM 已就绪
  useEffect(() => {
    setItems(
      collectDomHeadings(document).map((h) => ({ id: h.id, label: h.text, level: h.level === 1 ? 2 : 3 })),
    )
  }, [])
  if (items.filter((h) => h.level === 2).length < TOC_MIN_H2) return null
  return (
    <aside className="nv-toc nv-print-hidden">
      <TableOfContents items={items} offset={NAV_OFFSET_PX} aria-label="目录" />
    </aside>
  )
}
