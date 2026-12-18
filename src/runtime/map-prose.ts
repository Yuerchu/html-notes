import { ALERT_TONES } from './directives'
import { mdText } from './slug'

/**
 * 正文展示组件（0.10.0）的 mapper 特判：diff / json / stats / dl / timeline。
 * CLI（analyzeMarkdown）与浏览器 runtime（directiveMapper）共用，口径零漂移。
 *
 * 设计原则：未编译前的人类可读性优先——全部采用原生 Markdown 列表或标准代码块，
 * 不要求作者在正文里手写裸 JSON。
 */

interface Position {
  start: { line: number; column: number }
}

interface Node {
  type: string
  value?: string
  lang?: string | null
  position?: Position
  attributes?: Record<string, string | null | undefined>
  data?: { hName?: string; hProperties?: Record<string, unknown>; hChildren?: unknown[] }
  children?: Node[]
}

export interface StatItemData {
  label: string
  value: string
  delta?: number
  positiveIs?: 'up' | 'down' | 'neutral'
  description?: string
}

export interface TimelineItemData {
  id: string
  time: string
  dateOnly?: boolean
  title: string
  description?: string
  tone?: 'neutral' | 'success' | 'warning' | 'danger'
}

function at(node: Node, message: string): string {
  const line = node.position?.start.line
  return line !== undefined ? `第 ${line} 行: ${message}` : message
}

function singleFence(node: Node, name: string, expectedLang: string, errors: string[]): Node | null {
  const children = node.children ?? []
  const fence = children.find((c) => c.type === 'code')
  const extras = children.filter((c) => c !== fence)
  if (fence === undefined) {
    errors.push(at(node, `:::${name} 内必须包含一个 \`\`\`${expectedLang} 代码块`))
    return null
  }
  if ((fence.lang ?? '').toLowerCase() !== expectedLang) {
    errors.push(at(fence, `:::${name} 内的代码块语言必须是 ${expectedLang}，实际「${fence.lang ?? '(无)'}」`))
    return null
  }
  if (extras.length > 0) {
    errors.push(at(extras[0]!, `:::${name} 内只允许恰好一个 ${expectedLang} 代码块，说明文字请写在容器外`))
    return null
  }
  return fence
}

/**
 * `:::diff{title="config.yaml" layout=split}` + ```diff 代码块。
 * 解析 unified diff 为 oldText / newText 供 @yuerchu/ui DiffView 渲染。
 */
export function mapDiff(node: Node, errors: string[]): void {
  const fence = singleFence(node, 'diff', 'diff', errors)
  if (!fence) return
  const raw = (fence.value ?? '').replace(/\r\n/g, '\n')
  if (raw.trim() === '') {
    errors.push(at(fence, ':::diff 的代码块是空的'))
    return
  }

  const oldLines: string[] = []
  const newLines: string[] = []
  for (const line of raw.split('\n')) {
    if (
      line.startsWith('diff --git ') ||
      line.startsWith('index ') ||
      line.startsWith('--- ') ||
      line.startsWith('+++ ') ||
      line.startsWith('@@ ') ||
      line.startsWith('\\ No newline')
    ) {
      continue
    }
    if (line.startsWith('-')) oldLines.push(line.slice(1))
    else if (line.startsWith('+')) newLines.push(line.slice(1))
    else if (line.startsWith(' ')) {
      oldLines.push(line.slice(1))
      newLines.push(line.slice(1))
    } else {
      oldLines.push(line)
      newLines.push(line)
    }
  }
  if (oldLines.length === 0 && newLines.length === 0) {
    errors.push(at(fence, ':::diff 内没有可对比的行（用 - 表示删除、+ 表示新增、空格表示上下文）'))
    return
  }

  node.data!.hProperties!['oldText'] = oldLines.join('\n')
  node.data!.hProperties!['newText'] = newLines.join('\n')
  node.children = []
}

/**
 * `:::json{title="响应示例" depth=2 searchable}` + ```json 代码块。
 * CLI 校验合法 JSON；fence 从 children 删掉，不触发 Shiki。
 */
export function mapJson(node: Node, errors: string[]): void {
  const attrs = node.attributes ?? {}
  const depthRaw = attrs['depth']
  if (depthRaw !== undefined && depthRaw !== null && depthRaw !== '') {
    const n = Number(depthRaw)
    if (!Number.isInteger(n) || n < 0 || n > 10) {
      errors.push(at(node, `:::json 的 depth 必须是 0–10 之间的整数，实际「${depthRaw}」`))
      return
    }
  }
  const searchable = attrs['searchable'] !== undefined && attrs['searchable'] !== null
  if (searchable && attrs['searchable'] !== '' && attrs['searchable'] !== 'true') {
    errors.push(at(node, `:::json 的 searchable 是开关属性，直接写 {searchable}（实际 "${attrs['searchable']}"）`))
    return
  }

  const fence = singleFence(node, 'json', 'json', errors)
  if (!fence) return
  const raw = fence.value ?? ''
  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch (e) {
    errors.push(at(fence, `:::json 内容不是合法 JSON：${e instanceof Error ? e.message : String(e)}`))
    return
  }

  node.data!.hProperties!['json'] = JSON.stringify(parsed)
  node.data!.hProperties!['searchable'] = searchable ? 'true' : undefined
  node.children = []
}

function collectListItems(node: Node, name: string, errors: string[]): Node[] | null {
  const children = node.children ?? []
  const lists = children.filter((c) => c.type === 'list')
  const extras = children.filter((c) => c.type !== 'list')
  if (lists.length !== 1 || extras.length > 0) {
    errors.push(at(node, `:::${name} 内应直接写一个 Markdown 列表（- 条目…），不要混入其他块`))
    return null
  }
  const items = (lists[0]!.children ?? []).filter((c) => c.type === 'listItem')
  if (items.length === 0) {
    errors.push(at(node, `:::${name} 列表为空`))
    return null
  }
  return items
}

/**
 * `:::stats{cols=3}` + Markdown 列表：
 * `- 首选估算 | 50.00 FC | delta=-16.7% positive=down | 较官方直连节省`
 */
export function mapStats(node: Node, errors: string[]): void {
  const items = collectListItems(node, 'stats', errors)
  if (!items) return

  const parsed: StatItemData[] = []
  for (const li of items) {
    const raw = mdText(li).trim()
    const parts = raw.split('|').map((s) => s.trim())
    if (parts.length < 2 || parts[0] === '' || parts[1] === '') {
      errors.push(at(li, `:::stats 条目格式应为「- 标签 | 数值 [| delta=+12%] [| 说明]」，实际「${raw}」`))
      continue
    }
    const item: StatItemData = { label: parts[0]!, value: parts[1]! }
    const notes: string[] = []
    for (const seg of parts.slice(2)) {
      if (seg === '') continue
      if (/\b(?:delta|positive)=/.test(seg)) {
        for (const tok of seg.split(/\s+/)) {
          const dm = /^delta=([+-]?\d+(?:\.\d+)?)(%?)$/.exec(tok)
          if (dm) {
            const num = Number(dm[1])
            item.delta = dm[2] === '%' ? num / 100 : num
            continue
          }
          const pm = /^positive=(up|down|neutral)$/.exec(tok)
          if (pm) {
            item.positiveIs = pm[1] as 'up' | 'down' | 'neutral'
            continue
          }
          errors.push(at(li, `:::stats 无法识别属性「${tok}」（支持 delta=+12.4% 与 positive=up|down|neutral）`))
        }
      } else {
        notes.push(seg)
      }
    }
    if (notes.length > 0) item.description = notes.join(' · ')
    parsed.push(item)
  }

  if (parsed.length > 0) {
    node.data!.hProperties!['items'] = JSON.stringify(parsed)
    node.children = []
  }
}

/**
 * `:::dl{layout=horizontal variant=bordered cols=2}` + Markdown 列表：
 * `- 名称: 值（支持行内代码、:badge、链接等 Markdown）`
 */
export function mapDl(node: Node, errors: string[]): void {
  const items = collectListItems(node, 'dl', errors)
  if (!items) return

  const dlItems: Node[] = []
  for (const li of items) {
    const first = li.children?.[0]
    if (!first || first.type !== 'paragraph' || !first.children || first.children.length === 0) {
      errors.push(at(li, ':::dl 每条应写成「- 字段名: 值」'))
      continue
    }
    // 找到首个包含 : 或 ： 的 text 节点并拆出 label，保留后续全部行内 AST（code / link / badge / icon）
    const inline = [...first.children]
    let splitIdx = -1
    let colonPos = -1
    for (let i = 0; i < inline.length; i++) {
      const c = inline[i]!
      if (c.type === 'text' && typeof c.value === 'string') {
        const idx = c.value.search(/[:：]/)
        if (idx !== -1) {
          splitIdx = i
          colonPos = idx
          break
        }
      }
    }
    if (splitIdx === -1) {
      errors.push(at(li, `:::dl 条目缺少冒号分隔符「字段名: 值」：${mdText(li)}`))
      continue
    }
    const labelNodes = inline.slice(0, splitIdx)
    const splitNode = inline[splitIdx]!
    const labelTail = splitNode.value!.slice(0, colonPos)
    const valueHead = splitNode.value!.slice(colonPos + 1).replace(/^\s+/, '')
    const label = (labelNodes.map(mdText).join('') + labelTail).trim()
    if (label === '') {
      errors.push(at(li, `:::dl 条目缺少字段名（冒号前为空）：${mdText(li)}`))
      continue
    }

    const valueInline: Node[] = []
    if (valueHead !== '') valueInline.push({ type: 'text', value: valueHead, position: splitNode.position })
    valueInline.push(...inline.slice(splitIdx + 1))

    // 保留首段的值与可能的后续块（如多行说明），改型为 x-dl-item
    const valueChildren: Node[] = []
    if (li.children!.length === 1) {
      valueChildren.push(...valueInline)
    } else {
      if (valueInline.length > 0) valueChildren.push({ ...first, children: valueInline })
      valueChildren.push(...li.children!.slice(1))
    }

    dlItems.push({
      type: 'dlItem',
      position: li.position,
      data: { hName: 'x-dl-item', hProperties: { label } },
      children: valueChildren,
    })
  }

  if (dlItems.length > 0) {
    node.children = dlItems
  }
}

const DATE_PREFIX_RE = /^\d{4}-\d{2}-\d{2}(?:[ T]\d{2}:\d{2}(?::\d{2})?)?(?:Z|[+-]\d{2}:?\d{2})?$/

/**
 * `:::timeline{grouped=true}` + Markdown 列表：
 * `- 2026-12-10 | v0.9.0 上线 | 代码高亮迁至 CLI 预渲染 | success`
 */
export function mapTimeline(node: Node, errors: string[]): void {
  const items = collectListItems(node, 'timeline', errors)
  if (!items) return

  const validTones = new Set<string>(ALERT_TONES)
  const parsed: TimelineItemData[] = []
  items.forEach((li, idx) => {
    const raw = mdText(li).trim()
    const parts = raw.split('|').map((s) => s.trim())
    if (parts.length < 2 || parts[0] === '' || parts[1] === '') {
      errors.push(at(li, `:::timeline 条目格式应为「- YYYY-MM-DD | 标题 [| 说明] [| neutral|success|warning|danger]」，实际「${raw}」`))
      return
    }
    const dateStr = parts[0]!
    if (!DATE_PREFIX_RE.test(dateStr)) {
      errors.push(at(li, `:::timeline 日期格式非法「${dateStr}」（支持 YYYY-MM-DD 或 YYYY-MM-DD HH:MM）`))
      return
    }
    // 补全空格为 T 以便稳定解析；纯日期按午间避免跨时区日期漂移，并标记 dateOnly 交由上游 Timeline 隐藏假时分
    const hasTime = dateStr.includes('T') || dateStr.includes(' ')
    const isoLike = hasTime ? dateStr.replace(' ', 'T') : `${dateStr}T12:00:00`
    const d = new Date(isoLike)
    if (Number.isNaN(d.getTime())) {
      errors.push(at(li, `:::timeline 无法解析日期「${dateStr}」`))
      return
    }

    let description: string | undefined
    let tone: TimelineItemData['tone']
    const rest = parts.slice(2).filter((s) => s !== '')
    if (rest.length > 0 && validTones.has(rest[rest.length - 1]!)) {
      tone = rest.pop() as TimelineItemData['tone']
    }
    if (rest.length > 0) description = rest.join(' · ')

    parsed.push({
      id: `tl-${idx}`,
      time: d.toISOString(),
      ...(!hasTime ? { dateOnly: true } : {}),
      title: parts[1]!,
      ...(description !== undefined ? { description } : {}),
      ...(tone !== undefined ? { tone } : {}),
    })
  })

  if (parsed.length > 0) {
    node.data!.hProperties!['items'] = JSON.stringify(parsed)
    node.children = []
  }
}

/**
 * `:::faq` 单层写法（0.10.0）：直接用 `### 问题` 分节，无需四冒号套娃 `::::faq` + `:::qa`。
 * 仍向后兼容旧的 `::::faq` + `:::qa{q="…"}`；两种写法不混用。
 */
export function mapFaq(node: Node, errors: string[]): void {
  const children = node.children ?? []
  if (children.length === 0) {
    errors.push(at(node, ':::faq 内容为空——请用 `### 问题` 写问答条目'))
    return
  }
  const hasQaDirective = children.some(
    (c) => c.type === 'containerDirective' && (c as Node & { name?: string }).name === 'qa',
  )
  const hasHeading = children.some((c) => c.type === 'heading')
  if (hasQaDirective && hasHeading) {
    errors.push(at(node, ':::faq 内不要混用 `:::qa` 与 `### 问题`，统一改用单层 `### 问题` 写法'))
    return
  }
  if (hasQaDirective) return // 兼容旧写法，交由标准 directive 递归处理

  if (!hasHeading) {
    errors.push(at(node, ':::faq 内没有问答条目——每条用 `### 问题` 开头，下一段写答案'))
    return
  }

  const qaNodes: Node[] = []
  let current: { q: string; heading: Node; body: Node[] } | null = null
  for (const child of children) {
    if (child.type === 'heading') {
      if (current) {
        if (current.body.length === 0) {
          errors.push(at(current.heading, `:::faq 问题「${current.q}」缺少答案正文`))
        } else {
          qaNodes.push({
            type: 'qaItem',
            position: current.heading.position,
            data: { hName: 'x-qa', hProperties: { q: current.q } },
            children: current.body,
          })
        }
      }
      const q = mdText(child).trim()
      if (q === '') {
        errors.push(at(child, ':::faq 的问题标题为空'))
        current = null
      } else {
        current = { q, heading: child, body: [] }
      }
    } else if (current) {
      current.body.push(child)
    } else {
      errors.push(at(child, ':::faq 内首个 `### 问题` 之前不允许有散落正文'))
    }
  }
  if (current) {
    if (current.body.length === 0) {
      errors.push(at(current.heading, `:::faq 问题「${current.q}」缺少答案正文`))
    } else {
      qaNodes.push({
        type: 'qaItem',
        position: current.heading.position,
        data: { hName: 'x-qa', hProperties: { q: current.q } },
        children: current.body,
      })
    }
  }
  if (qaNodes.length > 0) node.children = qaNodes
}
