import { ChevronDown, ChevronUp, ChevronsUpDown } from '@keyline-icons/react'
import { useMemo, useState } from 'react'
import { TitledBlock } from '../section-card'
import type { Section } from '../schema'

/** JSON 表格自带结构化数据，排序直接在数据层做（不需要 notes 那套 DOM 提取）。 */
export function SecTable({ section }: { section: Extract<Section, { kind: 'table' }> }) {
  const [sort, setSort] = useState<{ col: number; dir: 'asc' | 'desc' } | null>(null)
  const rows = useMemo(() => {
    if (!sort) return section.rows
    const { col, dir } = sort
    const numeric = section.rows.every((r) => typeof r[col] === 'number')
    return [...section.rows].sort((a, b) => {
      const cmp = numeric
        ? (a[col] as number) - (b[col] as number)
        : String(a[col]).localeCompare(String(b[col]), 'zh-CN')
      return dir === 'asc' ? cmp : -cmp
    })
  }, [section.rows, sort])

  return (
    <TitledBlock title={section.title}>
      <div className="nv-table-wrap">
        <table className="nv-table">
          <thead>
            <tr>
              {section.columns.map((col, ci) => {
                const active = sort?.col === ci ? sort.dir : null
                return (
                  <th
                    key={ci}
                    aria-sort={
                      section.sortable !== true
                        ? undefined
                        : active === 'asc'
                          ? 'ascending'
                          : active === 'desc'
                            ? 'descending'
                            : 'none'
                    }
                  >
                    {section.sortable === true ? (
                      <button
                        type="button"
                        className="nv-sort-button"
                        onClick={() =>
                          setSort((prev) => {
                            if (prev?.col !== ci) return { col: ci, dir: 'asc' }
                            if (prev.dir === 'asc') return { col: ci, dir: 'desc' }
                            return null
                          })
                        }
                      >
                        {col}
                        <span aria-hidden className="nv-sort-button__icon">
                          {active === 'asc' ? (
                            <ChevronUp size={14} />
                          ) : active === 'desc' ? (
                            <ChevronDown size={14} />
                          ) : (
                            <ChevronsUpDown size={14} />
                          )}
                        </span>
                      </button>
                    ) : (
                      col
                    )}
                  </th>
                )
              })}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, ri) => (
              <tr key={ri}>
                {row.map((cell, ci) => (
                  <td key={ci} data-numeric={typeof cell === 'number' || undefined}>
                    {typeof cell === 'number' ? cell.toLocaleString() : cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </TitledBlock>
  )
}
