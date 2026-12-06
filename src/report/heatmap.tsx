/**
 * GitHub 风格活跃热力图，自实现（yuerchu-ui 无现成组件）。
 * 5 档颜色用 color-mix(oklch) 从 --accent 派生，暗色自动正确、零硬编码色。
 * 悬浮提示用原生 title（12px 格子上 CSS tooltip 会频繁溢出——旧 shadcn 库的教训）。
 */

const WEEKDAY_LABELS = ['一', '', '三', '', '五', '', ''] // 只标一/三/五

interface Day {
  date: string
  count: number
}

function levelOf(count: number, max: number): number {
  if (count <= 0 || max <= 0) return 0
  const ratio = count / max
  if (ratio > 0.75) return 4
  if (ratio > 0.5) return 3
  if (ratio > 0.25) return 2
  return 1
}

const LEVEL_BG = [
  'var(--surface-muted)',
  'color-mix(in oklch, var(--accent) 25%, var(--surface))',
  'color-mix(in oklch, var(--accent) 50%, var(--surface))',
  'color-mix(in oklch, var(--accent) 75%, var(--surface))',
  'var(--accent)',
]

/** days 无需连续/有序：内部按首尾日期补齐空缺天。 */
export function Heatmap({ days }: { days: Day[] }) {
  if (days.length === 0) return <div className="nv-muted-note">（无数据）</div>

  const byDate = new Map(days.map((d) => [d.date, d.count]))
  const dates = [...byDate.keys()].sort()
  const first = new Date(`${dates[0]}T00:00:00`)
  const last = new Date(`${dates.at(-1)}T00:00:00`)
  // 起点回退到周一对齐列
  const start = new Date(first)
  start.setDate(start.getDate() - ((start.getDay() + 6) % 7))

  const weeks: { date: string; count: number; inRange: boolean }[][] = []
  const cursor = new Date(start)
  while (cursor <= last) {
    const week: { date: string; count: number; inRange: boolean }[] = []
    for (let i = 0; i < 7; i++) {
      const iso = `${cursor.getFullYear()}-${String(cursor.getMonth() + 1).padStart(2, '0')}-${String(cursor.getDate()).padStart(2, '0')}`
      week.push({ date: iso, count: byDate.get(iso) ?? 0, inRange: cursor >= first && cursor <= last })
      cursor.setDate(cursor.getDate() + 1)
    }
    weeks.push(week)
  }

  const max = Math.max(...days.map((d) => d.count))

  // 月份标签：某周包含每月 1 号时在该列标注
  const monthLabels = weeks.map((week) => {
    const firstOfMonth = week.find((d) => d.date.endsWith('-01') && d.inRange)
    return firstOfMonth ? `${Number.parseInt(firstOfMonth.date.slice(5, 7), 10)}月` : ''
  })

  return (
    <div className="nv-heatmap">
      <div className="nv-heatmap__grid">
        <div />
        <div className="nv-heatmap__months">
          {monthLabels.map((label, i) => (
            <span key={i} className="nv-heatmap__month">
              {label}
            </span>
          ))}
        </div>
        <div className="nv-heatmap__weekdays">
          {WEEKDAY_LABELS.map((label, i) => (
            <span key={i} className="nv-heatmap__weekday">
              {label}
            </span>
          ))}
        </div>
        <div className="nv-heatmap__weeks">
          {weeks.map((week, wi) => (
            <div key={wi} className="nv-heatmap__week">
              {week.map((day) => (
                <span
                  key={day.date}
                  title={day.inRange ? `${day.date}: ${day.count}` : undefined}
                  className="nv-heatmap__day"
                  style={{
                    backgroundColor: day.inRange ? LEVEL_BG[levelOf(day.count, max)] : 'transparent',
                  }}
                />
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
