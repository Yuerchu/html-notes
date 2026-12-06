/**
 * 标题 slug（双端共享、零依赖）：mapper 给 heading 写 id，CLI 锚点门禁与浏览器
 * 目录/锚点跳转都以此为准——同一函数、同一遍历顺序，id 零漂移。
 */

/** 小写、CJK 保留、标点删除、空白→-、合并/去首尾 -；空 → section */
export function slugify(text: string): string {
  const s = text
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s-]/gu, '')
    .trim()
    .replace(/[\s_]+/g, '-')
    .replace(/-{2,}/g, '-')
    .replace(/^-|-$/g, '')
  return s === '' ? 'section' : s
}

/** 有状态实例：按文档顺序单次遍历，重复标题依次 -1 / -2（与已出现的字面 slug 也不撞） */
export function createSlugger(): (text: string) => string {
  const seen = new Set<string>()
  return (text) => {
    const base = slugify(text)
    let id = base
    for (let n = 1; seen.has(id); n++) id = `${base}-${n}`
    seen.add(id)
    return id
  }
}

interface TextNode {
  type?: string
  value?: string
  children?: TextNode[]
}

/** mdast 内联子树的纯文本（text/inlineCode/inlineMath 取 value，其余递归 children） */
export function mdText(node: TextNode): string {
  if (typeof node.value === 'string' && !node.children) return node.value
  return (node.children ?? []).map(mdText).join('')
}
