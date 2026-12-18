/**
 * `@yuerchu/ui` 公开开源层（https://github.com/Yuerchu/ui，Apache-2.0）白名单。
 *
 * 这是唯一真相源：
 * - `scripts/gen-ui-catalog.mjs` 扫描本清单生成 `src/lib/ui-catalog.generated.ts`（仅 CLI/构建期使用）
 * - `scripts/build-lib.mjs` 为每个组件打独立的 `ui-<slug>.js` SystemJS entry（按需装配，未用到零开销）
 * - `cli/demo-compile.ts` 将作者在 `::demo` / `:::demo` 里写的 `import { ... } from '@yuerchu/ui'`
 *   静态拆解为按组件 entry 导入，并做白名单与 prop 提示门禁
 *
 * 刻意排除：
 * - 带重依赖或动态 import 的组件（emoji-picker / phone-field / address-form / country-select）
 * - 与 html-notes 页面壳冲突的站点框架组件（site-header / sidebar / app-bar / tabbar 等）
 * - 垂直业务皮肤（电商/社区/登录类）及与预渲染重复的 code-block / markdown
 */

export const UI_WHITELIST = [
  // 布局 (6)
  'card',
  'stack',
  'grid',
  'tray',
  'separator',
  'scroll-area',

  // 展示 (13)
  'badge',
  'kbd',
  'avatar',
  'heading',
  'text',
  'alert',
  'empty-state',
  'description-list',
  'timeline',
  'json-viewer',
  'diff-view',
  'inline-diff',
  'relative-time',

  // 数据 (7)
  'stat',
  'chart',
  'meter',
  'progress-bar',
  'progress-circle',
  'sparkline',
  'animated-number',

  // 表单控件 (18)
  'field',
  'checkbox',
  'number-field',
  'radio-group',
  'segmented-control',
  'select',
  'listbox',
  'slider',
  'switch',
  'form',
  'text-field',
  'text-area',
  'unit-field',
  'search-field',
  'combo-box',
  'tag-group',
  'tag-field',
  'settings-list',

  // 操作 (8)
  'button',
  'copy-button',
  'disclosure',
  'button-group',
  'split-button',
  'toggle-button',
  'confirm-button',
  'toolbar',

  // 导航与集合 (8)
  'tabs',
  'steps',
  'breadcrumbs',
  'pagination',
  'table',
  'data-table',
  'tree',
  'kanban',

  // 弹层与反馈 (9)
  'dialog',
  'menu',
  'drawer',
  'popover',
  'tooltip',
  'hover-card',
  'toast',
  'spinner',
  'skeleton',
] as const

export type UiWhitelistSlug = (typeof UI_WHITELIST)[number]

export const UI_WHITELIST_SET: ReadonlySet<string> = new Set(UI_WHITELIST)
