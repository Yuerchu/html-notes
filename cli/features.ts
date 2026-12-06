import { FORM_KIND_ENTRY, type FieldKind } from '@/form/schema'
import { validateReport, type ReportData, type Section } from '@/report/schema'
import { DIRECTIVE_ENTRY, type Prerender } from '@/runtime/directives'
import { TOC_MIN_H2 } from '@/runtime/headings'
import type { PrerenderRenderers } from '@/runtime/mapper'
import { analyzeMarkdown, emptyFeatures, type MdFeatures } from './validate-notes'

/**
 * feature → entry 推导（CLI 装配的选件逻辑）。
 * 前提：校验已通过——未知 directive/kind 在校验期拦死，这里是全函数。
 */

/** markdown 正文特征 → entry 集合（不含 boot——由调用方统一加）。 */
export function entriesForMd(f: MdFeatures): Set<string> {
  const entries = new Set<string>(['notes-base'])
  for (const d of f.directives) {
    entries.add(DIRECTIVE_ENTRY[d as keyof typeof DIRECTIVE_ENTRY])
  }
  if (f.hasTable) entries.add('dir-table')
  if (f.hasCode) entries.add('code-block')
  for (const lang of f.languages) entries.add(`grammar/${lang}`)
  // 一 directive 多 entry：dir-form 由 DIRECTIVE_ENTRY 提供，控件按实际 kind 选件
  for (const kind of f.formKinds) entries.add(FORM_KIND_ENTRY[kind as FieldKind])
  if (f.hasMath) entries.add('dir-math')
  if (f.hasMermaid) entries.add('dir-mermaid')
  return entries
}

/** notes 顶层文档：正文 entry + 页面级部件（report 的 markdown section 不加目录）。 */
export function entriesForNotes(f: MdFeatures): Set<string> {
  const entries = entriesForMd(f)
  if (f.h2Count >= TOC_MIN_H2) entries.add('page-toc')
  return entries
}

export interface ReportDerivation {
  entries: Set<string>
  /** 嵌入 markdown 的校验结果（报表 JSON 自身的校验在 validateReport） */
  errors: string[]
  warnings: string[]
  /** 任一嵌入 markdown 含 code fence → 需要图标数据块 */
  needsIcons: boolean
}

export interface DeriveOptions {
  prerender: Prerender
  render?: PrerenderRenderers
}

function walkSections(
  sections: Section[],
  acc: ReportDerivation,
  pathPrefix: string,
  opts: DeriveOptions,
): void {
  for (const [i, s] of sections.entries()) {
    acc.entries.add(`sec-${s.kind}`)
    if (s.kind === 'tabs') {
      for (const [j, t] of s.tabs.entries()) {
        walkSections(t.sections, acc, `${pathPrefix}[${i}].tabs[${j}]`, opts)
      }
    }
    if (s.kind === 'markdown') {
      const analyzed = analyzeMarkdown(s.markdown, { prerender: opts.prerender, render: opts.render })
      acc.errors.push(...analyzed.errors.map((e) => `${pathPrefix}[${i}](markdown): ${e}`))
      acc.warnings.push(...analyzed.warnings.map((w) => `${pathPrefix}[${i}](markdown): ${w}`))
      for (const e of entriesForMd(analyzed.features)) acc.entries.add(e)
      if (analyzed.features.hasCode) acc.needsIcons = true
    }
  }
}

/** 报表 → entry 集合 + 嵌入 markdown 的校验。调用前须 validateReport 通过。 */
export function deriveReport(data: ReportData, opts: DeriveOptions): ReportDerivation {
  const acc: ReportDerivation = {
    entries: new Set(['report-base']),
    errors: [],
    warnings: [],
    needsIcons: false,
  }
  walkSections(data.sections, acc, 'sections', opts)
  return acc
}

export { emptyFeatures, validateReport }
