import { ChevronDown, ChevronUp, ChevronsUpDown } from '@keyline-icons/react'
import { Segment, SegmentedControl } from '@yuerchu/ui/components/segmented-control/segmented-control'
import { XNum } from './inline'
import {
  Children,
  cloneElement,
  createContext,
  isValidElement,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactElement,
  type ReactNode,
} from 'react'
import './sortable-table.css'

/**
 * `:::table{sortable filter="渠道" numeric="3"}`（内含 GFM 表格）→ 排序/筛选表格。
 * 表格结构由 markdown 解析器保证；这里通过 context + 元素级 override 接管行为：
 * thead 给 th 注入列号，tbody 负责实际的排序与筛选（从已渲染的 React 单元格
 * 里提取文本/排序值，:num 的 data-sort-value 优先）。
 */

type SortDir = 'asc' | 'desc'

interface TableConfig {
  sortable: boolean
  /** 1-based 列号显式声明为数值列（覆盖自动嗅探） */
  numericCols: Set<number>
  filterCol?: string
}

interface TableState {
  config: TableConfig
  sort: { col: number; dir: SortDir } | null
  cycleSort: (col: number) => void
  filterValue: string | null
  headLabels: string[]
  setHeadLabels: (labels: string[]) => void
  registerFilterOptions: (values: string[]) => void
}

const TableContext = createContext<TableState | null>(null)

/** 筛选条「全部」的 key；具体值的 key 带 v: 前缀，避免与真实值撞车 */
const ALL = 'all'

export function useTable(): TableState | null {
  return useContext(TableContext)
}

export function XTable({
  sortable,
  filter,
  numeric,
  children,
}: {
  sortable?: string
  filter?: string
  numeric?: string
  children?: ReactNode
}) {
  const config = useMemo<TableConfig>(
    () => ({
      sortable: sortable !== undefined,
      numericCols: new Set(
        (numeric ?? '')
          .split(',')
          .map((s) => Number.parseInt(s.trim(), 10))
          .filter((n) => Number.isFinite(n)),
      ),
      filterCol: filter,
    }),
    [sortable, filter, numeric],
  )
  const [sort, setSort] = useState<{ col: number; dir: SortDir } | null>(null)
  const [filterValue, setFilterValue] = useState<string | null>(null)
  const [headLabels, setHeadLabels] = useState<string[]>([])
  const [filterOptions, setFilterOptions] = useState<string[]>([])

  const state = useMemo<TableState>(
    () => ({
      config,
      sort,
      cycleSort: (col) =>
        setSort((prev) => {
          if (prev?.col !== col) return { col, dir: 'asc' }
          if (prev.dir === 'asc') return { col, dir: 'desc' }
          return null
        }),
      filterValue,
      headLabels,
      setHeadLabels,
      registerFilterOptions: (values) =>
        setFilterOptions((prev) => (prev.join('\0') === values.join('\0') ? prev : values)),
    }),
    [config, sort, filterValue, headLabels],
  )

  return (
    <TableContext.Provider value={state}>
      <div className="nv-sortable">
        {config.filterCol !== undefined && filterOptions.length > 0 && (
          <div className="nv-sortable__filter nv-print-hidden">
            <span className="nv-sortable__filter-label">{config.filterCol}</span>
            <SegmentedControl
              size="sm"
              aria-label={`按${config.filterCol}筛选`}
              selectedKey={filterValue === null ? ALL : `v:${filterValue}`}
              onSelectionChange={(key) => {
                const k = String(key)
                setFilterValue(k === ALL ? null : k.slice(2))
              }}
            >
              <Segment id={ALL}>全部</Segment>
              {filterOptions.map((v) => (
                <Segment key={v} id={`v:${v}`}>
                  {v}
                </Segment>
              ))}
            </SegmentedControl>
          </div>
        )}
        {children}
      </div>
    </TableContext.Provider>
  )
}

/* ---------------- 单元格取值 ---------------- */

function extractSortValue(node: ReactNode): string | null {
  if (!isValidElement(node)) {
    if (Array.isArray(node)) {
      for (const c of node) {
        const v = extractSortValue(c)
        if (v !== null) return v
      }
    }
    return null
  }
  const props = node.props as Record<string, unknown>
  // 提取发生在渲染前的组件元素树上：x-num 此刻还是 XNum 组件元素（props.v），
  // 渲染后的 data-sort-value 是给「已渲染 DOM」场景的兜底
  if (node.type === XNum && typeof props['v'] === 'string') return props['v']
  if (typeof props['data-sort-value'] === 'string') return props['data-sort-value']
  return extractSortValue(props['children'] as ReactNode)
}

export function extractText(node: ReactNode): string {
  if (node === null || node === undefined || typeof node === 'boolean') return ''
  if (typeof node === 'string' || typeof node === 'number') return String(node)
  if (Array.isArray(node)) return node.map(extractText).join('')
  if (isValidElement(node)) return extractText((node.props as { children?: ReactNode }).children)
  return ''
}

const NUMERIC_RE = /^-?[\d,. ]+%?$/

function toNumber(raw: string): number {
  return Number.parseFloat(raw.replace(/[,\s%]/g, ''))
}

/* ---------------- thead / th / tbody 的 override ---------------- */

interface RowLike {
  children?: ReactNode
}

function rowCells(row: ReactElement<RowLike>): ReactElement<RowLike>[] {
  return Children.toArray(row.props.children).filter((c): c is ReactElement<RowLike> =>
    isValidElement(c),
  )
}

/** thead：给每个 th 注入列号，并把表头文字上报给 XTable（filter 列名匹配用）。 */
export function THead({
  children,
  node: _node,
  ...rest
}: {
  children?: ReactNode
  node?: unknown
}) {
  const ctx = useTable()
  const rows = Children.toArray(children).filter((c): c is ReactElement<RowLike> =>
    isValidElement(c),
  )
  const labels = rows[0] ? rowCells(rows[0]).map((c) => extractText(c.props.children)) : []
  const labelsKey = labels.join('\0')
  const setHeadLabels = ctx?.setHeadLabels
  useEffect(() => {
    if (setHeadLabels) setHeadLabels(labelsKey === '' ? [] : labelsKey.split('\0'))
  }, [setHeadLabels, labelsKey])

  return (
    <thead {...rest}>
      {rows.map((row, ri) =>
        cloneElement(
          row,
          { key: ri },
          rowCells(row).map((cell, ci) =>
            cloneElement(cell as ReactElement<RowLike & { colIndex?: number }>, {
              key: ci,
              colIndex: ci,
            }),
          ),
        ),
      )}
    </thead>
  )
}

/** th：sortable 时可点击循环 无序→升序→降序。 */
export function Th({
  colIndex,
  children,
  node: _node,
  ...rest
}: {
  colIndex?: number
  children?: ReactNode
  node?: unknown
}) {
  const ctx = useTable()
  if (!ctx?.config.sortable || colIndex === undefined) {
    return <th {...rest}>{children}</th>
  }
  const active = ctx.sort?.col === colIndex ? ctx.sort.dir : null
  return (
    <th
      {...rest}
      aria-sort={active === 'asc' ? 'ascending' : active === 'desc' ? 'descending' : 'none'}
    >
      <button type="button" className="nv-sort-button" onClick={() => ctx.cycleSort(colIndex)}>
        {children}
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
    </th>
  )
}

/** tbody：排序 + 筛选真正发生的地方。 */
export function TBody({
  children,
  node: _node,
  ...rest
}: {
  children?: ReactNode
  node?: unknown
}) {
  const ctx = useTable()
  const rows = Children.toArray(children).filter((c): c is ReactElement<RowLike> =>
    isValidElement(c),
  )

  const cellData = useMemo(
    () =>
      rows.map((row) =>
        rowCells(row).map((cell) => {
          const sortValue = extractSortValue(cell.props.children)
          return { text: extractText(cell.props.children).trim(), sortValue }
        }),
      ),
    [rows],
  )

  // filter 列：列名 → 列号；候选值上报给 XTable 渲染筛选条
  const filterColIndex =
    ctx?.config.filterCol !== undefined ? ctx.headLabels.indexOf(ctx.config.filterCol) : -1
  const registerFilterOptions = ctx?.registerFilterOptions
  const optionsKey =
    filterColIndex >= 0
      ? [...new Set(cellData.map((r) => r[filterColIndex]?.text ?? ''))].filter((v) => v !== '')
      : []
  const optionsJoined = optionsKey.join('\0')
  useEffect(() => {
    if (registerFilterOptions && filterColIndex >= 0) {
      registerFilterOptions(optionsJoined === '' ? [] : optionsJoined.split('\0'))
    }
  }, [registerFilterOptions, filterColIndex, optionsJoined])

  let order = rows.map((_, i) => i)

  if (ctx?.filterValue !== null && ctx?.filterValue !== undefined && filterColIndex >= 0) {
    order = order.filter((i) => cellData[i]?.[filterColIndex]?.text === ctx.filterValue)
  }

  if (ctx?.sort) {
    const { col, dir } = ctx.sort
    const values = order.map((i) => cellData[i]?.[col])
    const numeric =
      ctx.config.numericCols.has(col + 1) ||
      (values.length > 0 &&
        values.every((v) => {
          const raw = v?.sortValue ?? v?.text ?? ''
          return raw === '' || NUMERIC_RE.test(raw)
        }))
    order = [...order].sort((a, b) => {
      const va = cellData[a]?.[col]
      const vb = cellData[b]?.[col]
      const ra = va?.sortValue ?? va?.text ?? ''
      const rb = vb?.sortValue ?? vb?.text ?? ''
      const cmp = numeric ? toNumber(ra) - toNumber(rb) : ra.localeCompare(rb, 'zh-CN')
      return dir === 'asc' ? cmp : -cmp
    })
  }

  return (
    <tbody {...rest}>
      {order.map((i) => {
        const row = rows[i]
        return row === undefined ? null : cloneElement(row, { key: i })
      })}
    </tbody>
  )
}
