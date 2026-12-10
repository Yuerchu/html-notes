# HTML Notes Preview (Antigravity Plugin)

Antigravity App 自定义 `.html` / `.htm` 文件查看器插件（基于 MCP Apps `file` entrypoint），按 Apache-2.0 随 `html-notes` 同仓开源。

## 功能

- **单击直接渲染预览**：在 Antigravity 对话或文件树中左键单击 `.html` / `.htm`，直接在右侧边栏渲染网页，不再退回纯文本源码。
- **原生宿主桥接（`window.__HTML_NOTES_HOST__`）**：为 `html-notes` 文档注入 Antigravity 的主题同步与 AI 对话能力——顶栏「问 AI」自动切换为宿主原生操作，正文划词支持 Plan Mode 风格批注并按单条/批量分流（「发给 Antigravity / 引用到输入框」或「复制给作者」）。
- **预览 / 源码切换**：右下角浮条（`Alt+S` 快捷键）一键在网页预览与源码之间切换；对 `html-notes` 文档在源码视图中额外支持直接切换 **Markdown 原文（`__SOURCE__`）** 与 **完整 HTML** 并一键复制。
- **复制文件 & 浏览器打开**：浮条一键「复制文件」直接写入系统文件剪贴板（Windows `CF_HDROP` / macOS `POSIX file` / Linux `text/uri-list`），确认文档无误后可直接切到飞书 / 聊天窗口 `Ctrl+V` 发送文件附件；也支持一键在系统默认浏览器中打开。

> **注意**：本插件会全局接管 Antigravity 中 `.html` / `.htm` 文件的默认查看器。查看普通前端 HTML 源码时，按 `Alt+S` 或点右下角浮条切换到「源码」即可。

## 安装

### 方式一：下载预构建包（推荐，零依赖构建）

从 [GitHub Releases](https://github.com/Yuerchu/html-notes/releases) 下载 `html-notes-antigravity-plugin-<version>.zip`，解压后执行：

```bash
agy plugin install ./html-notes-antigravity-plugin-<version>
```

### 方式二：从源码构建并安装

```bash
pnpm install
pnpm build:plugin
agy plugin validate --strict ./plugins/antigravity
agy plugin install ./plugins/antigravity
```
