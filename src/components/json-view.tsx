import { JsonViewer } from '@yuerchu/ui/components/json-viewer/json-viewer'
import { useMemo } from 'react'
import './json-view.css'

/** `:::json{title="响应示例" depth=2 searchable}` + ```json 代码块 → @yuerchu/ui JsonViewer。 */
export function XJson({
  title,
  depth = '2',
  searchable,
  json = 'null',
}: {
  title?: string
  depth?: string
  searchable?: string
  json?: string
}) {
  const value = useMemo(() => JSON.parse(json) as unknown, [json])
  const expandDepth = Number.parseInt(depth, 10)
  return (
    <div className="nv-json">
      {title !== undefined && <div className="nv-json__head">{title}</div>}
      <div className="nv-json__body">
        <JsonViewer
          value={value}
          defaultExpandDepth={Number.isNaN(expandDepth) ? 2 : expandDepth}
          searchable={searchable === 'true'}
          aria-label={title ?? 'JSON 数据'}
        />
      </div>
    </div>
  )
}
