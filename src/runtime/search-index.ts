/**
 * 页内搜索索引：打开面板时从已渲染的 <main> DOM 抽取（覆盖 directive 渲染结果与
 * 异步 shiki 之后的文本；不改 payload、不依赖 mdast）。纯 DOM 逻辑，无 React。
 */

export interface SearchEntry {
  /** RAC Menu key：'h:<slug>' | 'b:<n>' */
  id: string
  kind: 'heading' | 'body'
  /** h2=1 h3=2 h4=3；body=0 */
  level: number
  /** 归一后的纯文本（空白折叠，pre 截 2000 字） */
  text: string
  /** body 所属最近标题 */
  headingText: string | null
  el: HTMLElement
}

const BLOCK = 'h2,h3,h4,p,li,td,th,pre,blockquote'
const HEADING_LEVEL: Record<string, number> = { H2: 1, H3: 2, H4: 3 }
const PRE_CAP = 2000

function normalize(text: string): string {
  return text.replace(/\s+/g, ' ').trim()
}

export function buildSearchIndex(root: Element | null): SearchEntry[] {
  if (!root) return []
  const out: SearchEntry[] = []
  let heading: string | null = null
  let n = 0
  for (const el of root.querySelectorAll<HTMLElement>(BLOCK)) {
    // 含子块的容器跳过（li>p 取 p、blockquote>p 取 p）；未激活 tab 面板（inert/hidden/零尺寸）跳过
    if (el.querySelector(BLOCK)) continue
    if (el.closest('[inert],[hidden]') || el.getClientRects().length === 0) continue
    const level = HEADING_LEVEL[el.tagName]
    let text = normalize(el.textContent ?? '')
    if (text === '') continue
    if (level !== undefined) {
      heading = text
      out.push({ id: `h:${el.id || n}`, kind: 'heading', level, text, headingText: null, el })
    } else {
      if (el.tagName === 'PRE') text = text.slice(0, PRE_CAP)
      out.push({ id: `b:${n}`, kind: 'body', level: 0, text, headingText: heading, el })
    }
    n += 1
  }
  return out
}

/** 空白分词、小写、去重——多个关键词按 AND 匹配 */
export function tokenize(query: string): string[] {
  return [...new Set(query.trim().toLowerCase().split(/\s+/).filter((t) => t !== ''))]
}

export function matchTokens(text: string, tokens: string[]): boolean {
  const lower = text.toLowerCase()
  return tokens.every((t) => lower.includes(t))
}

/** 首个命中 token 前后各 radius 字的片段 */
export function snippet(text: string, tokens: string[], radius = 40): { before: string; hit: string; after: string } {
  const lower = text.toLowerCase()
  let best = -1
  let hitLen = 0
  for (const t of tokens) {
    const i = lower.indexOf(t)
    if (i !== -1 && (best === -1 || i < best)) {
      best = i
      hitLen = t.length
    }
  }
  if (best === -1) return { before: text.slice(0, radius * 2), hit: '', after: '' }
  const start = Math.max(0, best - radius)
  const end = Math.min(text.length, best + hitLen + radius)
  return {
    before: (start > 0 ? '…' : '') + text.slice(start, best),
    hit: text.slice(best, best + hitLen),
    after: text.slice(best + hitLen, end) + (end < text.length ? '…' : ''),
  }
}

/** 滚到目标并用 WAAPI 做 1.6s 背景高亮（零 CSS、不进 tailwind 扫描） */
export function revealEntry(e: SearchEntry): void {
  e.el.scrollIntoView({ block: e.kind === 'heading' ? 'start' : 'center', behavior: 'smooth' })
  try {
    e.el.animate(
      [{ backgroundColor: 'color-mix(in oklab, var(--accent) 18%, transparent)' }, { backgroundColor: 'transparent' }],
      { duration: 1600, easing: 'ease-out' },
    )
  } catch {
    // 旧引擎无 WAAPI 时只滚不闪
  }
}
