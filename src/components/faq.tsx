import { Accordion, Disclosure } from '@yuerchu/ui/components/disclosure/disclosure'
import { Children, isValidElement, type ReactElement, type ReactNode } from 'react'
import './faq.css'

interface QaProps {
  q: string
  children?: ReactNode
}

/**
 * `::::faq` + 内嵌 `:::qa{q="问题"}` → yuerchu-ui Accordion（默认单开互斥）。
 * x-qa 元素只作数据载体，由 XFaq 拆出 q 与答案组装。收起的答案用 hidden="until-found"，
 * Ctrl+F 能搜到并自动展开；打印时全部展开（faq.css）。
 */
export function XFaq({ children }: { children?: ReactNode }) {
  const items = Children.toArray(children).filter(
    (c): c is ReactElement<QaProps> => isValidElement(c) && c.type === XQa,
  )
  return (
    <Accordion className="nv-faq">
      {items.map((item, i) => (
        <Disclosure key={i} id={String(i)} heading={item.props.q} level={4}>
          <div className="nv-flow">{item.props.children}</div>
        </Disclosure>
      ))}
    </Accordion>
  )
}

/** 数据载体：渲染交给 XFaq，自身不输出 DOM。 */
export function XQa(_props: QaProps) {
  return null
}
