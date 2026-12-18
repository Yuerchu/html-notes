# html-notes

单文件交互 HTML 文档工具：AI 写 markdown + remark-directive 扩展语法（或报表 JSON），
薄 CLI 校验后注入预打包的 viewer（组件来自 [@yuerchu/ui](https://github.com/Yuerchu/ui)），产出零依赖单文件 HTML。

按 **Apache License 2.0** 开源（见 [LICENSE](./LICENSE) 与 [NOTICE](./NOTICE)）。

## UI 层：@yuerchu/ui（0.6.0 起）

组件库通过 GitHub 依赖直接引入 `Yuerchu/ui` 的 `packages/ui`（`github:Yuerchu/ui#main&path:packages/ui`），
peer 依赖解析到本项目的 React，全树只有一份 React / React Aria。

- **更新组件**：执行 `pnpm update @yuerchu/ui` 拉取 `Yuerchu/ui` 最新提交并刷新 `pnpm-lock.yaml`
- **版本对齐**：`react-aria` / `react-aria-components` / `react-stately` 精确锁到与 `@yuerchu/ui` 相同的版本，
  否则会装出第二份 RAC，跨组件的 context 失效
- **许可证**：`@yuerchu/ui` 与本项目均使用 Apache-2.0，生成的单文件 HTML 可自由分发
- **字体例外**：不引 yuerchu-ui 的 `lib/fonts`，`--font-sans` / `--font-mono` 在 `src/index.base.css`
  覆盖成系统字体栈；build-lib 断言产物里没有字体模块
- **样式**：没有 Tailwind。yuerchu-ui 的 token（`--text`、`--surface`、`--space-*`、`--text-*` 字体组…）
  是唯一来源；本项目的组件各自 `import './x.css'`，类名 `nv-*`，写在 `@layer components` 里
- **主题**：选择写在 `<html data-theme>`，key `ui-theme`（与 yuerchu-ui 同约定），没选时跟随系统
- **类型检查**：yuerchu-ui 是 .tsx 源码，会进本项目的 tsc；它有几处未使用的绑定，所以
  `noUnusedLocals` / `noUnusedParameters` 暂时关闭，上游清理后恢复

## 命令

```bash
pnpm dev --host 127.0.0.1     # dev 服务，加载 src/fixtures/（?fixture=report 切报表）
pnpm build                     # tsc + vite 单文件构建 → dist/index.html
pnpm release                   # 构建模板 + esbuild 打包 CLI → ~/.claude/tools/html-notes/
pnpm gen:fixture-prerender     # 改 fixture 的公式/mermaid/图片后重生 notes.prerender.json
pnpm gen:icons                 # 升级 @keyline-icons/react 后重生 src/icons/keyline.generated.ts
pnpm gen:ui-catalog            # 升级 @yuerchu/ui 后重生 src/lib/ui-catalog.generated.ts（白名单 69 组件契约）
node ~/.claude/tools/html-notes/cli.mjs extract --in x.html --out x.md   # 从产物无损还原源文件
node ~/.claude/tools/html-notes/cli.mjs icons check                      # 搜 :icon[…] 用的图标名
node ~/.claude/tools/html-notes/cli.mjs ui select                        # 查 ::demo 可用的 @yuerchu/ui 组件与 props
pnpm build:plugin              # 构建 Antigravity 预览插件 → plugins/antigravity/dist/viewer.html
pnpm pack:dist                 # release 后打预构建分发包 dist/html-notes-<v>.zip 与插件 zip
```

## 宿主集成与 Antigravity 插件

- **通用宿主桥接（`src/lib/host-bridge.ts`）**：任何外部 AI harness（Antigravity、VS Code / Zed Webview 等）均可在加载文档前注入 `window.__HTML_NOTES_HOST__`，接入主题同步、原生「问 AI」以及 Plan Mode 风格的划词批注分流（发给 AI / 引用到输入框 / 复制给作者）；独立浏览器与飞书预览无此对象时自动保持原行为。
- **Antigravity 插件（`plugins/antigravity/`）**：基于 MCP Apps `file` entrypoint 认领 `.html` / `.htm`，在侧边栏直接渲染交互预览、提供 `@yuerchu/ui` 视觉统一的预览/源码切换与浏览器打开按钮。详见 [plugins/antigravity/README.md](./plugins/antigravity/README.md)。

## 预构建分发包（GitHub Releases）

可直接从 GitHub Releases 下载预构建 zip（仅需 Node.js ≥ 22.18，无需克隆源码或安装依赖），解压后即可运行 `node cli.mjs ...`。本地执行 `pnpm release && pnpm pack:dist` 产出同款压缩包 `dist/html-notes-<v>.zip`。

## 架构（0.2.0 起：chunk 库 + CLI 按需装配）

- **chunk 库**：release 时用 rollup 产 SystemJS(system 格式) chunk——boot / notes-base /
  每 directive / 每 grammar / 每报表 section / 每表单控件（`form-<kind>`）各一个 entry + 自动提升的
  shared chunk；组件 `import` 的 css 由 rollup 插件收集，`manifest.json` 记 entry→chunk 闭包 + css + sha256。
  yuerchu-ui 动态加载的拼音字典在转译期换成空实现（产物不允许有动态 import）
- **薄 CLI**（`cli/`）：校验（fail-loud）→ 从校验产物推导 feature（`cli/features.ts`）→
  按 manifest 选 chunk 纯字符串装配进 `shell.html`（`cli/assemble.ts`）。产物只含文档
  用到的组件/grammar/图标：纯文字 ≈0.8MB、常规须知 ≈1.5MB、报表 ≈0.9MB
  （旧 fat 模板一律 3.4MB）。缺件一律 exit 2，绝不静默装出缺组件的文件
- **加载器**：SystemJS s.min.js + named-register（内联进 shell），chunk 前插命名
  `System.register("nv:x.js", …)`，resolve hook 未命中即 throw → 错误页
- **运行时 registry**（`src/lib/registry.ts`）：entry 以副作用注册组件/section/grammar/
  模式根；dev 与 fat 模板经 `src/lib/register-all.ts` 全量注册，生产 boot
  （`src/lib/entries/boot.ts` → `src/boot/app.tsx`）依赖图不经过 main.tsx
- **单一真相源**：directive 注册表+DIRECTIVE_ENTRY `src/runtime/directives.ts`、报表
  schema `src/report/schema.ts`、语言白名单 `src/highlight/languages.ts`——CLI 与浏览器
  runtime 共用同一份源码，校验/推导口径零漂移
- **过渡**：fat 模板与 `--template` 逃生舱保留中；对照回归（`node scripts/parity-check.mjs`
  + Playwright 清单）持续全绿后可删

## 预渲染与产物形态（0.4.0 起）

**原则：新能力优先 CLI 侧预渲染，浏览器零 JS。** payload v3 增 `prerender: { math, mermaid, assets, icons }`：

- **公式** `$…$` / `$$…$$`：remark-math 解析，CLI 用 KaTeX `output:'mathml'` 预渲染（不引 katex.css，
  它会把 MathML 塞进不存在的 KaTeX 字体）；浏览器 `dir-math` entry 只带 remark-math 语法（≈9KB）+
  `x-math` 组件 innerHTML。build-lib 断言任一 chunk 不含 katex/elkjs/beautiful-mermaid（摇树失效即红）
- **Mermaid** ```` ```mermaid ````：CLI 用 beautiful-mermaid（纯 JS，无 DOM；依赖 elkjs 只在 CLI 侧）
  渲染 SVG，颜色传 `var(--foreground)` 等 CSS 变量随主题；库塞的 Google Fonts `@import` 整行删除并断言
  无外链；支持清单在 `src/runtime/prerender.ts` MERMAID_KINDS，其余 exit 1
- **图片** `![alt](./x.png)`：相对 md 目录读文件转 data URI（远程 URL / 绝对路径 / 不存在 / 非图片格式 /
  >2MB 一律 exit 1，>500KB 警告）；mapper 挂 `data-src` 绕过 react-markdown 对 `data:` 的清洗
- **图标（0.5.0）** `:icon[circle-check]{v=success}` 与容器的 `icon=` 覆盖：图标集 `@keyline-icons/react`
  （MIT，1000 个，stroke/rounded）。`pnpm gen:icons` 用 react-dom/server 把组件渲染成 SVG 数据表
  `src/icons/keyline.generated.ts`（337KB，**只许 cli/ import**，build-lib 按模块 id 断言）；浏览器侧的内置
  图标（tldr 五变体 / 顶栏 / 排序 / 复制 / 外链）直接具名 import 组件，rollup 摇树后只留用到的
  那几个（实测共享 chunk 5.9KB）。名字 kebab-case，写错 exit 1 并给近似建议（`cli.mjs icons <关键词>`
  是主动查询入口）。emoji 门禁的报错改为直接给出等价 `:icon[…]`；codegen 末尾断言仓库里写死的图标名都存在
- **key**：`contentKey()` cyrb53 同步哈希（mapper 在浏览器里是同步插件，WebCrypto 只有异步 API）；
  mapper 通过 `MapperOptions{ prerender, render? }` 收表——CLI 传 render 现算填表，浏览器只查表，
  缺 key 报「未预渲染」
- **标题 id**：`src/runtime/slug.ts`（CJK 保留、标点删除、重复 -1/-2），mapper 写入 `hProperties.id`；
  CLI 锚点门禁 `[x](#id)` 与浏览器目录/跳转同源
- **代码块**：`@shikijs/transformers`——meta `{1,3-5}` 行高亮、`[!code ++/--/highlight/focus/error/warning/word:x]`
  注记；CLI 校验 meta 范围与注记 token
- **脚注**：remark-gfm 内置；`clobberPrefix` 置空、label 用 div、回跳字符 `↑`（`↩` 属 Extended_Pictographic）
- **产物形态**（`cli/finalize.ts`，chunk 装配与 `--template` 共用）：第 1 行索引注释给出 AI-READABLE 摘要与
  原文 Markdown 的行范围；`<head>` 顶部 `<script type="text/markdown" id="__SOURCE__">` 放原文（只转义
  `</script`、`<!--` 两处）；静态 `<title>` + `<meta name="description">`。**无损还原走
  `cli.mjs extract --in x.html --out x.md`**（读 `__PAYLOAD__` JSON，兼容 v1 产物）
- **顶栏 / 搜索 / 目录**：`src/components/top-bar.tsx`（自写 sticky 顶栏，属壳的一部分随 notes-base/report-base
  装配）+ `search-command.tsx`（yuerchu-ui CommandPalette，Cmd/Ctrl+K，索引打开时从 `<main>` DOM 抽取，
  过滤自己做）+ `toc.tsx`（yuerchu-ui TableOfContents，scroll-spy 内置，视口 ≥1280px 才显示；entry
  `page-toc` 仅顶层 h2 ≥ 3 时装配，`page-*` = 页面级部件族）。build-lib 断言 notes-base / report-base
  的 css 带上命令面板
- dev fixture：改 `src/fixtures/notes.md` 里的公式/mermaid/图片后跑 `pnpm gen:fixture-prerender`
  重生 `notes.prerender.json`，否则 `pnpm dev` 报「未预渲染」

### 加一种预渲染类型

1. `src/runtime/directives.ts` 的 `Prerender` 加表；`src/runtime/prerender.ts` 加 key/契约常量
2. `src/runtime/mapper.ts` 加节点处理（查表 / render 填表 / 改 hName+hProperties）
3. `cli/prerender.ts` 加渲染器（依赖动态 import；产物零外链断言）；`cli/validate-notes.ts` 加 feature；
   `cli/features.ts` 映射 entry
4. 组件 + entry + register-all + build-lib 摇树断言词表 + fixture + `pnpm gen:fixture-prerender`

## 文档类别（0.6.0 起）

frontmatter 的 `kind` 决定页头的类别章与必填项：

| kind | 页头章 | `mr` / `commit` | `type` |
|---|---|---|---|
| `notice` | 前端/后端/测试/运维须知 | 至少一个 | 必填：`frontend` / `backend` / `test` / `ops` |
| `doc` | 无 | 选填 | 不写 |
| `explainer` | 讲解 | 选填 | 不写 |
| `plan` | 方案 | 选填 | 不写 |
| `review` | 评审 | 选填 | 不写 |

省略 `kind` 时兼容旧写法：`type` 是须知领域 → `notice`；`type: doc` 或不写 → `doc`。checklist 的
localStorage key 须知沿用 `notes-<type>-<topic>`，其余是 `notes-<kind>-<topic>`（与旧 `type: doc` 一致）。

## 加一个新 directive

1. `src/runtime/directives.ts` 注册（名称/形态/属性 schema）+ `DIRECTIVE_ENTRY` 配 entry
   （漏配编译报错）——CLI 校验与推导自动跟上
2. `src/components/` 写组件（先用 yuerchu-ui 已有的组件；样式写同名 `.css`，`nv-*` 类名、只用 token）；
   `src/lib/entries/dir-<x>.ts` 写注册 entry；
   `src/lib/register-all.ts` 加 import（dev 全量）
3. `src/fixtures/notes.md` 补用例，`pnpm dev` 目检
4. `~/.claude/skills/html-notes/references/syntax.md` 补语法行
5. `pnpm release`（版本号在 package.json，payload 结构变更同步 bump `VIEWER_SCHEMA`）

## 表单 directive（0.3.0 起）

`:::form` + JSON fence → 参数表单 + 实时计算输出。单一真相源 `src/form/`：
schema.ts（FormSpec 校验器 + FORM_KIND_ENTRY）、expr.ts（受限单一 JS 表达式层）、
map-form.ts（mapper 特判：形态→结构→表达式→**枚举笛卡尔实跑** ≤512 全组合）。
控件按 kind 独立 entry（`form-<kind>` ×7），CLI 只装配 spec 实际用到的 kind。

**信任契约**：字符白名单+禁词是防呆不是沙箱——表达式作者=文档作者=运行 CLI 的本人，
与 chunk JS 同信任级。校验目标是事故（typo/缺档位）不是攻击者；不可信源表达式
必须换受限解释器（v2 边界）。详见 `src/form/expr.ts` 头注释。

## 组件交互演示与正文组件族（0.10.0 起）

- **`::demo[标题]{src="./demo.tsx" summary="…"}` / `:::demo`**：直接用公开开源的 `@yuerchu/ui`（`https://github.com/Yuerchu/ui`，69 个精选白名单组件，清单见 `src/lib/ui-catalog.ts`）与 `@keyline-icons/react` 写交互原型，无需手写原生 HTML/CSS。
  - CLI 使用纯 JS `sucrase`（零原生二进制、保住跨平台零 `node_modules` 分发 zip）把 TSX 编译为命名 `System.register` chunk；将 `import { Card, Button, Select, ListBoxItem } from '@yuerchu/ui'` 自动按导出名拆解为按组件 `ui-<slug>.js` 装配，将 `@keyline-icons/react` 从 CLI 图标表按需内联（零全表泄漏）。
  - 外层共享唯一一份 React / React Aria / Token，`DemoErrorBoundary` 故障隔离，支持全屏与重置；CLI 静态门禁禁外链、`fetch`/XHR/WebSocket、`eval`/`new Function`、`localStorage`/cookie。
  - 推荐外置 `.tsx` 文件（保住未编译前 Markdown 可读性与 Git diff），`cli.mjs extract` 按 sha256 无损写回原路径。
  - 运行 `cli.mjs ui [组件名|关键词]` 查询白名单组件与 props 契约。
- **正文组件族（未编译可读优先）**：新增 `:kbd[Cmd+K]`、`:::alert`、`:::diff`（包裹 ` ```diff `）、`:::json`（包裹 ` ```json `）、`:::stats`（Markdown 列表）、`:::dl`（`- 名称: 值`）、`:::timeline`（`- 日期 | 标题 | 说明 | 语气`），全部按需装配。
- **`:::embed` token 透传**：`XEmbed` 自动从外层抽取 `@yuerchu/ui` 的 `@layer theme` 变量注入 `srcdoc`（零重复体积），原生 HTML 嵌入可直接引用 `var(--surface)` / `var(--border)` / `var(--accent)` 并跟随主题切换。

## 加一门高亮语言

`src/highlight/languages.ts` 加 id → `node scripts/gen-grammar-entries.mjs`（重生 entry）→
`register-all.ts` 加 import → `scripts/gen-icons.mjs` 的 LANGUAGE_FILES 加图标映射并重跑 → release。

## 版本与升级

- `@yuerchu/ui` 更新后重跑 `pnpm update @yuerchu/ui` 拿到新组件；回归清单：断网 file:// 零外链 / 双主题 /
  print / 移动端 / tabs·checklist·排序·筛选·搜索交互（`node scripts/parity-check.mjs` + Playwright）
- 模板是产物快照：升级不影响已交付的 HTML
