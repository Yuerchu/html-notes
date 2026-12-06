/**
 * 目录相关常量与 DOM 采集（CLI 只 import 常量，本文件不得含 React/Pro）。
 */

/** 顶层 h2 数量达到此值 CLI 才装配 page-toc（组件内同样二次把关） */
export const TOC_MIN_H2 = 3

/** 只取正文顶层标题——tab/faq 等容器内的标题不进目录 */
export const TOC_SELECTOR = 'main > :is(h2,h3)[id]'

export interface DomHeading {
  id: string
  text: string
  level: 1 | 2
  el: HTMLElement
}

export function collectDomHeadings(root: Document | Element): DomHeading[] {
  const out: DomHeading[] = []
  for (const el of root.querySelectorAll<HTMLElement>(TOC_SELECTOR)) {
    out.push({
      id: el.id,
      text: (el.textContent ?? '').trim(),
      level: el.tagName === 'H2' ? 1 : 2,
      el,
    })
  }
  return out
}
