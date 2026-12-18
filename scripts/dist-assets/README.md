# html-notes {{version}}（预构建分发包）

把 markdown（或报表 JSON）编译成零依赖、可离线打开、能在 IM 文件预览里直接看的单文件交互 HTML。
源码仓库（Apache-2.0）：https://github.com/Yuerchu/html-notes

## 安装

1. 需要 Node.js ≥ 22.18（`node -v` 确认）。
2. 将本压缩包解压到任意目录（例如 `~/.claude/tools/html-notes/`）。
3. 验证：

```bash
node cli.mjs --version
```

## 用法

```bash
node cli.mjs notes    --in x.md    --out x.html --open   # markdown → HTML
node cli.mjs report   --in x.json  --out x.html          # 报表 JSON → HTML
node cli.mjs validate --in x.md                          # 只校验
node cli.mjs extract  --in x.html  --out x.md            # 从 HTML 还原源文件
node cli.mjs icons    check                              # 搜索 :icon[…] 可用的图标名
node cli.mjs ui       select                             # 查询 ::demo 可用的 @yuerchu/ui 组件与 props
```

- 校验失败按 stderr 的行号改 markdown 重跑；不要手改 HTML。
- 图片写相对 md 文件的本地路径，会内联进 HTML；公式 `$…$`、` ```mermaid `、脚注、站内锚点都支持。
- 产物第 1 行是给 AI/工具的索引注释：摘要与原文 Markdown 各在第几行，之后是运行时代码不必读。

## 升级

整目录覆盖（`cli.mjs`、`manifest.json`、`shell.html`、`chunks/` 必须同一版本，CLI 会自检）。
已生成的 HTML 是自包含快照，升级不影响。
