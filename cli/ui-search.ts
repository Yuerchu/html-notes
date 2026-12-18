import { UI_CATALOG, UI_EXPORT_TO_SLUG, type UiComponentMeta } from '@/lib/ui-catalog.generated'

/**
 * `cli.mjs ui [关键词|组件名]`：查询 `::demo` 可用的 `@yuerchu/ui` 白名单组件与 props 契约。
 * 对标 `cli.mjs icons`，让作者/AI 写交互原型前查清准确 prop 名与合法枚举值，不靠猜。
 */

export const UI_COMPONENT_COUNT = Object.keys(UI_CATALOG).length
export const UI_EXPORT_COUNT = Object.keys(UI_EXPORT_TO_SLUG).length

export function formatComponentDetail(meta: UiComponentMeta): string {
  const lines: string[] = [
    `${meta.slug}  [${meta.category}]`,
    `  ${meta.summary}`,
    `  导入: import { ${meta.exports.map((e) => e.name).join(', ')} } from '@yuerchu/ui'`,
    '',
  ]
  for (const exp of meta.exports) {
    lines.push(`  ▸ ${exp.name}${exp.description ? ` — ${exp.description}` : ''}`)
    if (exp.props.length === 0) {
      lines.push('    (继承底层 props 或无独立声明 props)')
      continue
    }
    for (const p of exp.props) {
      const req = p.required ? ' [必填]' : ''
      const def = p.default !== undefined ? ` (默认 ${p.default})` : ''
      const vals = p.values ? ` 可选: ${p.values.join(' | ')}` : ''
      lines.push(`    - ${p.name}: ${p.type}${req}${def}${vals}`)
      if (p.description) lines.push(`      ${p.description}`)
    }
  }
  return lines.join('\n')
}

export function formatCatalogIndex(): string {
  const byCat = new Map<string, UiComponentMeta[]>()
  for (const meta of Object.values(UI_CATALOG)) {
    const list = byCat.get(meta.category) ?? []
    list.push(meta)
    byCat.set(meta.category, list)
  }
  const lines: string[] = [
    `共 ${UI_COMPONENT_COUNT} 个 @yuerchu/ui 白名单组件（${UI_EXPORT_COUNT} 个导出，Apache-2.0，来源 https://github.com/Yuerchu/ui）。`,
    "用法: cli.mjs ui <组件名|导出名|关键词>  例如: cli.mjs ui select / cli.mjs ui Button / cli.mjs ui 表格",
    "导入: import { Card, Button, Select, ListBoxItem } from '@yuerchu/ui'",
    '',
  ]
  for (const [cat, list] of [...byCat.entries()].sort((a, b) => a[0].localeCompare(b[0], 'zh-CN'))) {
    lines.push(`【${cat}】(${list.length})`)
    for (const m of list) {
      const exps = m.exports.slice(0, 4).map((e) => e.name).join(', ')
      const more = m.exports.length > 4 ? ` …+${m.exports.length - 4}` : ''
      lines.push(`  ${m.slug.padEnd(20)} ${exps}${more}`)
    }
  }
  return lines.join('\n')
}

export function queryUiCatalog(query: string, limit = 15): { exact?: UiComponentMeta; matches: UiComponentMeta[] } {
  const q = query.trim().toLowerCase()
  if (q === '') return { matches: Object.values(UI_CATALOG) }

  // 1. 精确命中 slug 或导出名（不区分大小写）
  if (UI_CATALOG[q] !== undefined) return { exact: UI_CATALOG[q], matches: [UI_CATALOG[q]!] }
  for (const [expName, slug] of Object.entries(UI_EXPORT_TO_SLUG)) {
    if (expName.toLowerCase() === q) {
      const meta = UI_CATALOG[slug]!
      return { exact: meta, matches: [meta] }
    }
  }

  // 2. 模糊匹配（slug / 导出名 / 分类 / 中文摘要）
  const words = q.split(/\s+/).filter(Boolean)
  const scored: Array<{ meta: UiComponentMeta; score: number }> = []
  for (const meta of Object.values(UI_CATALOG)) {
    const expNames = meta.exports.map((e) => e.name.toLowerCase())
    const hay = `${meta.slug} ${meta.category} ${meta.summary} ${expNames.join(' ')}`.toLowerCase()
    if (!words.every((w) => hay.includes(w))) continue
    let score = 10
    if (meta.slug.startsWith(q)) score = 90
    else if (expNames.some((e) => e.startsWith(q))) score = 80
    else if (meta.slug.includes(q)) score = 60
    else if (meta.category.toLowerCase().includes(q)) score = 40
    scored.push({ meta, score })
  }
  scored.sort((a, b) => b.score - a.score || a.meta.slug.localeCompare(b.meta.slug))
  return { matches: scored.slice(0, limit).map((s) => s.meta) }
}
