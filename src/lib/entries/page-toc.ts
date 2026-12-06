import { PageToc } from '@/components/toc'
import { registerWidget } from '@/lib/registry'

// page-* 前缀：页面级可选部件（避开 pro-/ui-/grammar- 的 manifest 名还原规则）
registerWidget('toc', PageToc)
