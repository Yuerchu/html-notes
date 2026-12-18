import type { ComponentType } from 'react'
import type { Pluggable } from 'unified'

/**
 * 运行时注册表——按需装配的分发核心。
 * entry chunk 以模块副作用调用 register*；消费侧（markdown 管线 / report 页框架 /
 * boot 模式分发）只从这里取。取不到 = CLI 装配漏了 chunk = fail-loud
 * （绝不静默缺组件）。
 *
 * dev / fat 模板路径由 src/lib/register-all.ts 全量注册，行为与拆分前等同。
 */

// biome-ignore lint/suspicious/noExplicitAny: registry decouples mapper from feature-specific node shapes
export type DirectiveMapperHook = (node: any, ctx: any) => void

const components = new Map<string, ComponentType<never>>()
const sections = new Map<string, ComponentType<never>>()
const modes = new Map<string, ComponentType<never>>()
const formControls = new Map<string, ComponentType<never>>()
const remarkPlugins = new Map<string, Pluggable>()
const directiveMappers = new Map<string, DirectiveMapperHook>()
const widgets = new Map<string, ComponentType>()
const demos = new Map<string, ComponentType>()

export function registerComponent(hName: string, comp: ComponentType<never>): void {
  components.set(hName, comp)
}

export function hasComponent(hName: string): boolean {
  return components.has(hName)
}

/** react-markdown components 表的 registry 部分（与基础排版表合并使用）。 */
export function registeredComponents(): Record<string, ComponentType<never>> {
  return Object.fromEntries(components)
}

export function registerSection(kind: string, renderer: ComponentType<never>): void {
  sections.set(kind, renderer)
}

export function getSection(kind: string): ComponentType<never> {
  const s = sections.get(kind)
  if (!s) throw new Error(`报表 section「${kind}」的渲染组件未装配——请联系发送者重新生成`)
  return s
}

export function registerMode(mode: string, root: ComponentType<never>): void {
  modes.set(mode, root)
}

export function getMode(mode: string): ComponentType<never> {
  const m = modes.get(mode)
  if (!m) throw new Error(`「${mode}」模式的渲染根未装配——请联系发送者重新生成`)
  return m
}

export function registerFormControl(kind: string, control: ComponentType<never>): void {
  formControls.set(kind, control)
}

export function hasFormControl(kind: string): boolean {
  return formControls.has(kind)
}

export function getFormControl(kind: string): ComponentType<never> {
  const c = formControls.get(kind)
  if (!c) throw new Error(`表单控件「${kind}」未装配——请联系发送者重新生成`)
  return c
}

/**
 * 语法级 remark 插件（如 remark-math）：由 entry 注入 markdown 管线，无该语法的
 * 文档不背解析器。CLI 解析永远带全部语法；无对应节点 ⇔ 去掉扩展后同一棵树。
 */
export function registerRemarkPlugin(name: string, plugin: Pluggable): void {
  remarkPlugins.set(name, plugin)
}

export function registeredRemarkPlugins(): Pluggable[] {
  return [...remarkPlugins.values()]
}

/**
 * 重量级 directive 的 mapper 钩子（如 form / embed / webpage）：由对应 entry 注册，
 * CLI 在 validate-notes.ts 注册，避免无该 directive 的文档经 mapper 静态背上解析器。
 */
export function registerDirectiveMapper(name: string, hook: DirectiveMapperHook): void {
  directiveMappers.set(name, hook)
}

export function getDirectiveMapper(name: string): DirectiveMapperHook | undefined {
  return directiveMappers.get(name)
}

export type WidgetSlot = 'toc' | 'toast'

/** 页面级可选部件（目录 / ToastRegion 等）：CLI 按需装配，缺省 = 本文档不需要，不 fail-loud。 */
export function registerWidget(slot: WidgetSlot, comp: ComponentType): void {
  widgets.set(slot, comp)
}

export function getWidget(slot: WidgetSlot): ComponentType | undefined {
  return widgets.get(slot)
}

/** dev 或预注册 demo 组件（生产走 System.import("nv:<moduleId>.js")） */
export function registerDemo(moduleId: string, comp: ComponentType): void {
  demos.set(moduleId, comp)
}

export function getDemo(moduleId: string): ComponentType | undefined {
  return demos.get(moduleId)
}
