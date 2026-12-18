import { ICON_ATTRS, ICONS } from './keyline.generated'

/**
 * `:icon[name]` 的图标查表与模糊搜索（CLI 侧）。
 *
 * 浏览器只拿到 CLI 预渲染好的 SVG 字符串，永远不 import 本模块——1000 个图标的
 * 数据表（337KB）只该存在于 cli.mjs 里。产物里的图标按实际用到的逐个内联（约 200B）。
 */

/** 图标总数（错误提示与 icons 子命令用） */
export const ICON_COUNT = Object.keys(ICONS).length

export function hasIcon(name: string): boolean {
  return Object.hasOwn(ICONS, name)
}

/** 与 scripts/gen-keyline-icons.mjs 同源的 PascalCase → kebab-case 映射 */
export function pascalToKebab(name: string): string {
  return name
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1-$2')
    .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
    .toLowerCase()
}

/** 原始属性串与内部 SVG path，供 ::demo 编译器按需内联单个图标组件 */
export function iconParts(name: string): { attrs: string; inner: string } {
  const entry = ICONS[name]
  if (entry === undefined) throw new Error(`未知图标「${name}」`)
  const [attrIdx, inner] = entry
  return { attrs: ICON_ATTRS[attrIdx] ?? '', inner }
}

/**
 * 组装成随文字大小与颜色走的内联 SVG：width/height 用 1em、stroke 为 currentColor
 * （图标库原样），因此 `:icon[x]{v=danger}` 只需在外层 span 上改 color。
 */
export function iconSvg(name: string): string {
  const entry = ICONS[name]
  if (entry === undefined) throw new Error(`未知图标「${name}」`)
  const [attrIdx, inner] = entry
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="1em" height="1em" ` +
    `aria-hidden="true" focusable="false" ${ICON_ATTRS[attrIdx]}>${inner}</svg>`
  )
}

/** 归一化：大小写、下划线、空格、连字符都等价，便于把 CircleCheck / circle_check 认出来 */
function normalize(s: string): string {
  return s.toLowerCase().replace(/[\s_-]+/g, '')
}

function editDistance(a: string, b: string): number {
  if (Math.abs(a.length - b.length) > 4) return 99
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) {
    const cur = [i]
    for (let j = 1; j <= b.length; j++) {
      cur[j] = Math.min(prev[j]! + 1, cur[j - 1]! + 1, prev[j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1))
    }
    prev = cur
  }
  return prev[b.length]!
}

/**
 * 模糊搜索：精确 > 归一化相等 > 前缀 > 词边界命中 > 全部词都命中 > 子串 > 近似拼写。
 *
 * 「词边界」那一档是为了让 circle-check 在搜 check 时排在 app-check 之前——须知里最常
 * 用的就是 circle-* / square-* 这类带修饰前缀的图标，纯按名字长度排会把它们挤到末尾。
 * 同分时词数少、名字短的优先。
 */
export function searchIcons(query: string, limit = 20): string[] {
  const q = normalize(query)
  if (q === '') return []
  const words = query.toLowerCase().split(/[\s_-]+/).filter((w) => w !== '')
  const commonPrefix = /^(circle|square|triangle)-/
  const scored: Array<{ name: string; score: number }> = []
  for (const name of Object.keys(ICONS)) {
    const n = normalize(name)
    const parts = name.split('-')
    let score = 0
    if (name === query) score = 100
    else if (n === q) score = 90
    else if (n.startsWith(q)) score = 80
    else if (parts.includes(q)) score = commonPrefix.test(name) ? 76 : 74
    else if (words.length > 1 && words.every((w) => n.includes(normalize(w)))) score = 70
    else if (n.includes(q)) score = 60
    else {
      const d = editDistance(q, n)
      if (d <= 3) score = 50 - d * 5
    }
    if (score > 0) scored.push({ name, score })
  }
  scored.sort((a, b) => b.score - a.score || a.name.length - b.name.length || a.name.localeCompare(b.name))
  return scored.slice(0, limit).map((s) => s.name)
}

/** 未知图标名时附在错误消息后的建议（无相近结果就引导去用 icons 子命令）。 */
export function iconSuggestion(name: string): string {
  const hits = searchIcons(name, 5)
  return hits.length > 0
    ? `相近的有: ${hits.join(', ')}`
    : `用 \`cli.mjs icons <关键词>\` 搜索可用图标（共 ${ICON_COUNT} 个）`
}
