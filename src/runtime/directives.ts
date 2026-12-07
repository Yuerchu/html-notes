/**
 * directive 注册表——CLI 校验与浏览器 runtime 的单一真相源。
 * 改这里 = 同时改两端的口径；release.mjs 同 commit 产出双端产物保证不漂移。
 */

export type DirectiveKind = 'container' | 'leaf' | 'text'

export interface AttrSpec {
  required?: boolean
  /** 合法值枚举；缺省表示自由文本 */
  values?: readonly string[]
}

export interface DirectiveSpec {
  kind: DirectiveKind
  /** 同一个名字还接受的其他形态（如 embed：容器内联 HTML / 叶子引用文件）；形态相关的校验由特判函数负责 */
  alsoKinds?: readonly DirectiveKind[]
  /** 渲染成的自定义元素名（react-markdown components 映射键） */
  hName: string
  attributes: Record<string, AttrSpec>
  /** 必须出现在哪个 directive 容器内（如 tab 必须在 tabs 内） */
  requiredParent?: string
}

export const TLDR_VARIANTS = ['added', 'removed', 'changed', 'risk', 'info'] as const
export const BADGE_VARIANTS = ['default', 'success', 'danger', 'warning', 'info', 'accent'] as const
/** `:icon[…]{v=…}` 的色档与 badge 同表（同一套语义色，少记一套名字） */
export const ICON_VARIANTS = BADGE_VARIANTS

// satisfies 而非注解：保留字面量键类型，DIRECTIVE_ENTRY 的完备性检查才真正生效
// （注解成 Record<string, …> 会把 keyof 宽化为 string，漏配不再报错）
export const DIRECTIVES = {
  tldr: {
    kind: 'container',
    hName: 'x-tldr',
    attributes: { variant: { required: true, values: TLDR_VARIANTS }, title: {}, icon: {} },
  },
  cards: {
    kind: 'container',
    hName: 'x-cards',
    attributes: { cols: { values: ['2', '3'] } },
  },
  tabs: { kind: 'container', hName: 'x-tabs', attributes: {} },
  tab: {
    kind: 'container',
    hName: 'x-tab',
    attributes: { label: { required: true } },
    requiredParent: 'tabs',
  },
  checklist: { kind: 'container', hName: 'x-checklist', attributes: { id: {} } },
  faq: { kind: 'container', hName: 'x-faq', attributes: {} },
  qa: {
    kind: 'container',
    hName: 'x-qa',
    attributes: { q: { required: true } },
    requiredParent: 'faq',
  },
  flow: { kind: 'container', hName: 'x-flow', attributes: {} },
  step: { kind: 'leaf', hName: 'x-step', attributes: { sub: {}, icon: {} }, requiredParent: 'flow' },
  compare: { kind: 'container', hName: 'x-compare', attributes: {} },
  good: {
    kind: 'container',
    hName: 'x-good',
    attributes: { title: {}, icon: {} },
    requiredParent: 'compare',
  },
  bad: {
    kind: 'container',
    hName: 'x-bad',
    attributes: { title: {}, icon: {} },
    requiredParent: 'compare',
  },
  table: {
    kind: 'container',
    hName: 'x-table',
    attributes: { sortable: {}, filter: {}, numeric: {} },
  },
  steps: { kind: 'container', hName: 'x-steps', attributes: {} },
  form: { kind: 'container', hName: 'x-form', attributes: { id: {}, title: {} } },
  /**
   * 嵌入 HTML（0.7.0），两种形态：`:::embed{title=…}` 里放一个 ```html 代码块（小片段）；
   * `::embed[标题]{src="./demo.html"}` 引用独立的 .html 文件（整页 demo，可单独调试）。
   * 都渲染进沙箱 iframe；scripts 写了才允许读者确认后运行脚本。属性按形态的校验在 map-embed.ts
   */
  embed: {
    kind: 'container',
    alsoKinds: ['leaf'],
    hName: 'x-embed',
    attributes: { title: {}, src: {}, summary: {}, height: {}, scripts: {} },
  },
  /** 外部网页（0.7.0）：读者点「加载」才联网；`::webpage[标题]{src="https://…"}` */
  webpage: { kind: 'leaf', hName: 'x-webpage', attributes: { src: { required: true }, height: {} } },
  badge: { kind: 'text', hName: 'x-badge', attributes: { v: { values: BADGE_VARIANTS } } },
  num: { kind: 'text', hName: 'x-num', attributes: { v: { required: true } } },
  icon: { kind: 'text', hName: 'x-icon', attributes: { v: { values: ICON_VARIANTS } } },
} satisfies Record<string, DirectiveSpec>

export type DirectiveName = keyof typeof DIRECTIVES

/** 按 string 名查 spec（mapper/CLI 的运行时查找入口，字面量键在此单点宽化）。 */
export function getDirective(name: string): DirectiveSpec | undefined {
  return (DIRECTIVES as Record<string, DirectiveSpec>)[name]
}

/**
 * directive → 装配 entry 的映射（CLI feature 推导用）。
 * `satisfies Record<DirectiveName, …>` 保证新增 directive 忘配 entry 直接编译报错。
 */
export const DIRECTIVE_ENTRY = {
  tldr: 'dir-tldr',
  cards: 'dir-tldr',
  tabs: 'dir-tabs',
  tab: 'dir-tabs',
  checklist: 'dir-checklist',
  faq: 'dir-faq',
  qa: 'dir-faq',
  flow: 'dir-flow',
  step: 'dir-flow',
  compare: 'dir-compare',
  good: 'dir-compare',
  bad: 'dir-compare',
  table: 'dir-table',
  steps: 'dir-steps',
  form: 'dir-form',
  embed: 'dir-embed',
  webpage: 'dir-embed',
  badge: 'dir-inline',
  num: 'dir-inline',
  icon: 'dir-icon',
} satisfies Record<DirectiveName, string>

/**
 * 文档类别（0.6.0）：notice 是须知（必须关联 mr/commit，按 type 领域打章），其余是通用文档，
 * mr/commit 选填。省略 kind 时按旧写法推断：type 是须知领域 → notice；type: doc 或不写 → doc。
 */
export const DOC_KINDS = ['notice', 'doc', 'explainer', 'plan', 'review'] as const
export type DocKind = (typeof DOC_KINDS)[number]

/** 须知领域（kind=notice 时必填）。`doc` 是 0.5 及以前「通用文档」的旧写法，等同 kind: doc */
export const NOTE_AREAS = ['frontend', 'backend', 'test', 'ops'] as const
export type NoteArea = (typeof NOTE_AREAS)[number]

export interface NotesFrontmatter {
  kind: DocKind
  /** 须知领域，只在 kind=notice 时存在 */
  type?: NoteArea
  title: string
  /** kebab-case，参与文件名与 checklist localStorage key */
  topic: string
  /** ISO 日期 */
  date: string
  /** kind=notice 时 mr 与 commit 至少其一；其他类别选填（写了就显示在页头） */
  mr?: string
  commit?: string
  /** 进 AI-READABLE SUMMARY 的多行摘要 */
  summary: string
  /** 结构化关键变更，进 AI-READABLE 块（可选） */
  changes?: string[]
  /** 结构化迁移步骤，进 AI-READABLE 块（可选） */
  steps?: string[]
}

/** checklist 勾选状态的 localStorage key 前缀：须知沿用 0.5 的 notes-<领域>-<topic>，其余 notes-<kind>-<topic> */
export function storageScope(fm: Pick<NotesFrontmatter, 'kind' | 'type' | 'topic'>): string {
  return `notes-${fm.kind === 'notice' ? fm.type : fm.kind}-${fm.topic}`
}

/**
 * v2（0.4.0）：payload 增 prerender 表（CLI 侧预渲染的公式/Mermaid/图片）
 * v3（0.5.0）：prerender 增 icons 表（`:icon[…]` 与容器 icon= 覆盖）
 * v4（0.6.0）：frontmatter 增 kind，type 只表示须知领域（可缺省）
 * v5（0.7.0）：prerender 增 embeds 表（`::embed{src=…}` 引用的 demo 原文）
 * v6（0.9.0）：prerender 增 code / codeIcons 表（Shiki 代码高亮与文件图标迁至 CLI 预渲染）
 */
export const VIEWER_SCHEMA = 6

/**
 * CLI 预渲染表：浏览器零 JS，只查表注入。math/mermaid/code 的 key 由
 * src/runtime/prerender.ts 的 contentKey() 生成；assets 以 markdown 内原样 url 为 key。
 */
export interface PrerenderCode {
  /** Shiki 产出的 <pre class="shiki">… HTML（双主题 CSS 变量） */
  html: string
  /** 对应 prerender.codeIcons 的键；缺省时无图标 */
  icon?: string
}

export interface Prerender {
  /** contentKey → KaTeX mathml 输出（<span class="katex"><math …>） */
  math: Record<string, string>
  /** contentKey → SVG 字符串（颜色为 var(--…) CSS 变量，随主题） */
  mermaid: Record<string, string>
  /** url → data:image/…;base64,… */
  assets: Record<string, string>
  /** kebab 图标名 → 内联 SVG（width/height=1em、stroke=currentColor，随文字走） */
  icons: Record<string, string>
  /**
   * `::embed{src=…}` 的相对路径（原样）→ demo 原文。同一个文件引用多次只存一份；
   * extract 据此把 demo 写回原路径（按 sha256 自校验）
   */
  embeds: Record<string, EmbedFile>
  /** codePrerenderKey → 预渲染的高亮 HTML 与文件图标 ID */
  code: Record<string, PrerenderCode>
  /** material-icon-theme icon ID → data:image/svg+xml;base64,…（同文档去重） */
  codeIcons: Record<string, string>
}

export interface EmbedFile {
  html: string
  bytes: number
  sha256: string
}

export const emptyPrerender = (): Prerender => ({
  math: {},
  mermaid: {},
  assets: {},
  icons: {},
  embeds: {},
  code: {},
  codeIcons: {},
})

export type Payload =
  | { mode: 'placeholder' }
  | {
      mode: 'notes'
      viewer_schema: number
      frontmatter: NotesFrontmatter
      markdown: string
      prerender: Prerender
    }
  | { mode: 'report'; viewer_schema: number; data: unknown; prerender: Prerender }
