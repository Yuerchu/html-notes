import { Checkbox } from '@yuerchu/ui/components/checkbox/checkbox'
import { ProgressBar } from '@yuerchu/ui/components/progress-bar/progress-bar'
import {
  createContext,
  isValidElement,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { canPersist } from '@/lib/host'
import { storageScope } from '@/runtime/directives'
import { useNotes } from '@/runtime/notes-context'
import './checklist.css'

interface ChecklistState {
  isChecked: (idx: number) => boolean
  toggle: (idx: number, next: boolean) => void
}

const ChecklistContext = createContext<ChecklistState | null>(null)

function loadStored(key: string): Record<string, boolean> {
  try {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as Record<string, boolean>) : {}
  } catch {
    return {}
  }
}

/**
 * `:::checklist{id=...}`（内含 GFM task list）→ Checkbox 清单 + 进度条。
 * localStorage key 由 runtime 从 frontmatter 生成 `<storageScope>-checklist[-<id>]`
 * （须知 notes-<领域>-<topic>，其余 notes-<kind>-<topic>）——AI 不接触 key。
 */
export function XChecklist({
  id,
  count,
  children,
}: {
  id?: string
  count: number
  children?: ReactNode
}) {
  const fm = useNotes()
  const storageKey = `${storageScope(fm)}-checklist${id !== undefined ? `-${id}` : ''}`
  const [stored, setStored] = useState<Record<string, boolean>>(() => loadStored(storageKey))
  const [persistable] = useState(canPersist)

  const toggle = useCallback(
    (idx: number, next: boolean) => {
      setStored((prev) => {
        const merged = { ...prev, [String(idx)]: next }
        try {
          localStorage.setItem(storageKey, JSON.stringify(merged))
        } catch {
          // file:// 下个别浏览器禁 localStorage——勾选不持久化但仍可用
        }
        return merged
      })
    },
    [storageKey],
  )

  const state = useMemo<ChecklistState>(
    () => ({ isChecked: (idx) => stored[String(idx)] === true, toggle }),
    [stored, toggle],
  )

  const done = Object.values(stored).filter(Boolean).length
  const pct = count > 0 ? Math.round((done / count) * 100) : 0

  return (
    <ChecklistContext.Provider value={state}>
      <div className="nv-checklist">
        <div className="nv-checklist__progress">
          <ProgressBar value={pct} aria-label="完成进度" showValueLabel={false} className="nv-checklist__bar" />
          <span className="nv-checklist__count">
            {done}/{count}
          </span>
        </div>
        <div className="nv-checklist__items">{children}</div>
        {!persistable && (
          <p className="nv-checklist__note">当前环境（如飞书预览）不能保存勾选，刷新后会清空；下载后用浏览器打开可以保存。</p>
        )}
      </div>
    </ChecklistContext.Provider>
  )
}

/** task list 条目（mapper 打上 idx/checked）。初始勾选态以 localStorage 为准。 */
export function XCheckItem({ idx, children }: { idx: number; checked?: boolean; children?: ReactNode }) {
  const state = useContext(ChecklistContext)
  if (!state) throw new Error('x-check-item 必须在 :::checklist 内')
  // mdast 的 gfm 处理器会往条目开头塞一个禁用的 <input>，过滤掉（我们自己渲染 Checkbox）
  const content = (Array.isArray(children) ? children : [children]).filter(
    (c) => !(isValidElement(c) && c.type === 'input'),
  )
  return (
    <li>
      <Checkbox isSelected={state.isChecked(idx)} onChange={(next: boolean) => state.toggle(idx, next)}>
        <span className="nv-checklist__label">{content}</span>
      </Checkbox>
    </li>
  )
}
