import { TBody, Th, THead, XTable } from '@/components/sortable-table'
import { registerComponent } from '@/lib/registry'

// x-table 容器 + 普通 GFM 表格共用的 thead/th/tbody 行为（排序/筛选在 tbody/th 上）
registerComponent('x-table', XTable)
registerComponent('thead', THead)
registerComponent('th', Th)
registerComponent('tbody', TBody)
