import { emptyPrerender, VIEWER_SCHEMA, type Payload } from '@/runtime/directives'
import type { ReportData } from '@/report/schema'

/** DEV fixture：报表模式全 section 覆盖（数据形状仿 git-contribution-report）。 */
const heatDays = (() => {
  // 90 天伪随机活跃数据（固定种子式取模，避免真正的随机数——可复现）
  const days: { date: string; count: number }[] = []
  const start = new Date('2026-05-28T00:00:00')
  for (let i = 0; i < 90; i++) {
    const d = new Date(start)
    d.setDate(d.getDate() + i)
    const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
    const count = (i * 7 + 3) % 11 === 0 ? 0 : ((i * 13 + 5) % 17) % 9
    days.push({ date: iso, count })
  }
  return days
})()

const data: ReportData = {
  schema_version: 1,
  meta: {
    title: 'acme-backend-server 贡献度报表',
    repo: 'acme-backend-server',
    period: { since: '2026-05-28', until: '2026-08-26' },
    generated_at: '2026-08-26',
    badges: ['dev 分支', '含 merge commit'],
  },
  sections: [
    {
      kind: 'kpi-row',
      items: [
        { title: '总提交', value: 1284 },
        { title: '成员数', value: 7 },
        { title: '活跃天数', value: 78, sub: '/ 90 天', progress: 87, status: 'success' },
        { title: '日均提交', value: '14.3' },
      ],
    },
    {
      kind: 'tabs',
      tabs: [
        {
          label: '趋势',
          sections: [
            {
              kind: 'bar-monthly',
              title: '按月提交（成员堆叠）',
              data: [
                { month: '6 月', yuerchu: 182, codex: 95, other: 41 },
                { month: '7 月', yuerchu: 231, codex: 128, other: 63 },
                { month: '8 月', yuerchu: 305, codex: 176, other: 63 },
              ],
              x: 'month',
              series: [
                { key: 'yuerchu', label: '于小丘' },
                { key: 'codex', label: 'Codex' },
                { key: 'other', label: '其他' },
              ],
            },
          ],
        },
        {
          label: '集中度',
          sections: [
            {
              kind: 'lorenz',
              title: '贡献洛伦兹曲线',
              points: [
                { x: 0, y: 0 },
                { x: 0.25, y: 0.04 },
                { x: 0.5, y: 0.13 },
                { x: 0.75, y: 0.34 },
                { x: 0.9, y: 0.62 },
                { x: 1, y: 1 },
              ],
              gini: 0.62,
            },
          ],
        },
        {
          label: '排行',
          sections: [
            {
              kind: 'ranking',
              title: '按提交数排行',
              items: [
                { label: '于小丘', value: 718 },
                { label: 'Codex', value: 399 },
                { label: 'reviewer-bot', value: 87 },
                { label: '其他', value: 80 },
              ],
            },
          ],
        },
      ],
    },
    { kind: 'heatmap', title: '活跃热力（近 90 天）', days: heatDays },
    {
      kind: 'table',
      title: '按模块提交分布',
      sortable: true,
      columns: ['模块', '提交数', '增行', '删行'],
      rows: [
        ['models', 412, 18234, 6021],
        ['api', 287, 9107, 3355],
        ['tests', 391, 22410, 4120],
        ['workers', 96, 3012, 877],
        ['docs', 98, 5230, 1204],
      ],
    },
    {
      kind: 'avatars',
      title: '参与成员',
      people: [
        { name: '于小丘', count: 718 },
        { name: 'Codex', count: 399 },
        { name: 'Bot', count: 87 },
      ],
    },
    {
      kind: 'markdown',
      markdown: '> 口径说明：统计含 merge commit，机器人提交单列。详见 `references/git-metrics.md`。',
    },
  ],
}

export const fixturePayload: Payload = {
  mode: 'report',
  viewer_schema: VIEWER_SCHEMA,
  data,
  prerender: emptyPrerender(),
}
