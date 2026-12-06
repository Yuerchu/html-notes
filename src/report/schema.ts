/**
 * 报表模式 JSON schema（schema_version 1）——CLI 校验与 runtime 渲染的单一真相源。
 * 校验器手写（判别式联合逐字段查），刻意不引入 zod/ajv：双端共享同一份代码，
 * 校验口径零漂移。
 */

export interface ReportMeta {
  title: string
  repo?: string
  period?: { since: string; until: string }
  generated_at?: string
  badges?: string[]
}

export interface KpiItem {
  title: string
  value: number | string
  sub?: string
  /** 0-100，给出则渲染进度条 */
  progress?: number
  status?: 'success' | 'warning' | 'danger'
}

export type Section =
  | { kind: 'kpi-row'; items: KpiItem[] }
  | {
      kind: 'bar-monthly'
      title?: string
      /** 每行一个 x 值 + 各 series 数值 */
      data: Record<string, number | string>[]
      x: string
      series: { key: string; label?: string }[]
      stacked?: boolean
      height?: number
    }
  | { kind: 'lorenz'; title?: string; points: { x: number; y: number }[]; gini?: number }
  | { kind: 'ranking'; title?: string; items: { label: string; value: number }[] }
  | { kind: 'heatmap'; title?: string; days: { date: string; count: number }[] }
  | { kind: 'tabs'; tabs: { label: string; sections: Section[] }[] }
  | {
      kind: 'table'
      title?: string
      columns: string[]
      rows: (string | number)[][]
      sortable?: boolean
    }
  | { kind: 'avatars'; title?: string; people: { name: string; count?: number }[] }
  | { kind: 'markdown'; markdown: string }

export interface ReportData {
  schema_version: number
  meta: ReportMeta
  sections: Section[]
}

export const REPORT_SCHEMA_VERSION = 1

const SECTION_KINDS = [
  'kpi-row',
  'bar-monthly',
  'lorenz',
  'ranking',
  'heatmap',
  'tabs',
  'table',
  'avatars',
  'markdown',
] as const

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v)
}

function validateSection(s: unknown, path: string, errors: string[]): void {
  if (!isRecord(s)) {
    errors.push(`${path}: section 必须是对象`)
    return
  }
  const kind = s['kind']
  if (typeof kind !== 'string' || !(SECTION_KINDS as readonly string[]).includes(kind)) {
    errors.push(`${path}: 未知 kind「${String(kind)}」，合法值: ${SECTION_KINDS.join(', ')}`)
    return
  }
  const need = (field: string, ok: boolean, hint: string): void => {
    if (!ok) errors.push(`${path}(${kind}): 字段「${field}」${hint}`)
  }
  switch (kind) {
    case 'kpi-row':
      need('items', Array.isArray(s['items']) && (s['items'] as unknown[]).length > 0, '必须是非空数组')
      for (const [i, it] of ((s['items'] as unknown[]) ?? []).entries()) {
        if (!isRecord(it) || typeof it['title'] !== 'string' || it['value'] === undefined) {
          errors.push(`${path}.items[${i}]: 需要 title(string) 与 value`)
        }
      }
      break
    case 'bar-monthly': {
      need('data', Array.isArray(s['data']) && (s['data'] as unknown[]).length > 0, '必须是非空数组')
      need('x', typeof s['x'] === 'string', '必须是 string（x 轴字段名）')
      need('series', Array.isArray(s['series']) && (s['series'] as unknown[]).length > 0, '必须是非空数组')
      for (const [i, se] of ((s['series'] as unknown[]) ?? []).entries()) {
        if (!isRecord(se) || typeof se['key'] !== 'string') {
          errors.push(`${path}.series[${i}]: 需要 key(string)`)
        }
      }
      break
    }
    case 'lorenz':
      need('points', Array.isArray(s['points']) && (s['points'] as unknown[]).length > 1, '至少两个点')
      for (const [i, p] of ((s['points'] as unknown[]) ?? []).entries()) {
        if (!isRecord(p) || typeof p['x'] !== 'number' || typeof p['y'] !== 'number') {
          errors.push(`${path}.points[${i}]: 需要 x/y(number)`)
        }
      }
      break
    case 'ranking':
      need('items', Array.isArray(s['items']) && (s['items'] as unknown[]).length > 0, '必须是非空数组')
      for (const [i, it] of ((s['items'] as unknown[]) ?? []).entries()) {
        if (!isRecord(it) || typeof it['label'] !== 'string' || typeof it['value'] !== 'number') {
          errors.push(`${path}.items[${i}]: 需要 label(string) 与 value(number)`)
        }
      }
      break
    case 'heatmap':
      need('days', Array.isArray(s['days']), '必须是数组')
      for (const [i, d] of ((s['days'] as unknown[]) ?? []).entries()) {
        if (
          !isRecord(d) ||
          typeof d['date'] !== 'string' ||
          !/^\d{4}-\d{2}-\d{2}$/.test(d['date']) ||
          typeof d['count'] !== 'number'
        ) {
          errors.push(`${path}.days[${i}]: 需要 date(YYYY-MM-DD) 与 count(number)`)
        }
      }
      break
    case 'tabs':
      need('tabs', Array.isArray(s['tabs']) && (s['tabs'] as unknown[]).length > 0, '必须是非空数组')
      for (const [i, t] of ((s['tabs'] as unknown[]) ?? []).entries()) {
        if (!isRecord(t) || typeof t['label'] !== 'string' || !Array.isArray(t['sections'])) {
          errors.push(`${path}.tabs[${i}]: 需要 label(string) 与 sections(array)`)
          continue
        }
        for (const [j, sub] of (t['sections'] as unknown[]).entries()) {
          validateSection(sub, `${path}.tabs[${i}].sections[${j}]`, errors)
        }
      }
      break
    case 'table': {
      need('columns', Array.isArray(s['columns']) && (s['columns'] as unknown[]).length > 0, '必须是非空数组')
      need('rows', Array.isArray(s['rows']), '必须是数组')
      const width = ((s['columns'] as unknown[]) ?? []).length
      for (const [i, row] of ((s['rows'] as unknown[]) ?? []).entries()) {
        if (!Array.isArray(row) || row.length !== width) {
          errors.push(`${path}.rows[${i}]: 长度须等于 columns 数（${width}）`)
        }
      }
      break
    }
    case 'avatars':
      need('people', Array.isArray(s['people']) && (s['people'] as unknown[]).length > 0, '必须是非空数组')
      break
    case 'markdown':
      need('markdown', typeof s['markdown'] === 'string', '必须是 string')
      break
  }
}

/** 校验整份报表数据；返回错误清单（空数组 = 通过）。 */
export function validateReport(data: unknown): string[] {
  const errors: string[] = []
  if (!isRecord(data)) return ['报表数据必须是 JSON 对象']
  if (data['schema_version'] !== REPORT_SCHEMA_VERSION) {
    errors.push(`schema_version 必须为 ${REPORT_SCHEMA_VERSION}，实际 ${String(data['schema_version'])}`)
  }
  if (!isRecord(data['meta']) || typeof data['meta']['title'] !== 'string') {
    errors.push('meta.title 缺失或非 string')
  }
  if (!Array.isArray(data['sections']) || data['sections'].length === 0) {
    errors.push('sections 必须是非空数组')
  } else {
    for (const [i, s] of data['sections'].entries()) {
      validateSection(s, `sections[${i}]`, errors)
    }
  }
  return errors
}
