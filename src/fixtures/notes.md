---
kind: notice
type: frontend
title: Tool Confirmation Schema Snapshot
topic: tool-confirmation
date: 2026-08-26
mr: "!42"
commit: 9a578801
summary: tool_call 新增 parameter_schema_snapshot 字段，确认面板改读快照；ToolCallChunkMessage.parameters_schema 移除
---

## TL;DR

:::tldr{variant=added title="parameter_schema_snapshot"}
`tool_call` 响应新增字段，类型 `dict | null`，确认时刻的参数 schema 快照。
:::

:::tldr{variant=removed title="parameters_schema"}
`ToolCallChunkMessage.parameters_schema` 已删除，读取它的代码会拿到 `undefined`。
:::

:::tldr{variant=risk title="兼容窗口" icon=flame}
双端未同步部署期间，旧前端读新后端会静默丢确认面板 schema——:badge[必须同版本上线]{v=danger}。
:::

## 一、字段契约

:::table{sortable filter="何时存在"}

| 字段 | 位置 | 类型 | 大小 | 何时存在 |
|------|------|------|------|---------|
| `parameter_schema_snapshot` | `ToolCall.snapshot` | `dict \| null` | :num[2,048]{v=2048} B | 非 null |
| `parameters_schema` | `ChunkMessage` | — | :num[512]{v=512} B | 已删除 |
| `requires_confirmation` | `ToolCall` | `bool` | :num[1]{v=1} B | 恒在 |
| `pauses_completion` | `ToolCall` | `bool` | :num[1]{v=1} B | 恒在 |

:::

## 二、代码迁移

代码改动直接用 `:::diff` 一屏对照，不必拆成 Before / After / Diff 多个 tab 来回切：

:::diff{title="confirmation-panel.ts"}
```diff
-const schema = chunk.parameters_schema
-if (schema) {
+const schema = toolCall.parameter_schema_snapshot
+if (schema !== null) {
   renderForm(schema)
 }
```
:::

多包管理器或跨平台命令切换才适合用 `::::tabs`：

::::tabs

:::tab{label="pnpm"}
```bash
pnpm update @foxline/sdk && pnpm typecheck
```
:::

:::tab{label="npm"}
```bash
npm update @foxline/sdk && npm run typecheck
```
:::

::::

## 三、数据流

全链路只读快照 :icon[circle-check]{v=success}，实时 schema 不再参与 :icon[circle-x]{v=danger}。

:::flow
::step[后端 ToolCall]{sub="生成快照" icon=database}
::step[Kafka 载体]{sub="不透传 schema" icon=git-branch}
::step[SSE chunk]{sub="只带 snapshot 引用" icon=broadcast}
::step[确认面板]{sub="读 snapshot 渲染" icon=eye}
:::

## 四、正确与错误用法

:::alert{tone=success title="正确"}
```python title="src/tools/confirmation.py"
snapshot = tool.parameter_schema_snapshot
if snapshot is None:
    raise RuntimeError("确认请求缺少 schema 快照")
```
:::

:::alert{tone=danger title="错误"}
```python title="src/tools/confirmation.py"
snapshot = tool.parameter_schema_snapshot or {}
```
`or {}` 把「缺失」静默吞成空表单，会让前端误判为「无参数」。
:::

## 五、迁移 Checklist

:::checklist
- [ ] TS 类型定义加 `parameter_schema_snapshot`
- [ ] 确认面板改读 snapshot
- [ ] chunk handler 删除 `parameters_schema` 读取
- [ ] 回归：无 schema 工具的确认弹窗
:::

## 六、验证步骤

:::steps
1. 本地起后端，触发一次带确认的工具调用
2. 检查 `/openapi.json` 中 `ToolCall` schema 含新字段
3. 前端确认面板渲染出参数表单
:::

## FAQ

:::faq

### 为什么不直接透传实时 schema？

确认是**时刻语义**：用户看到并批准的是快照那一刻的参数结构，实时 schema 可能在等待期间被工具作者改掉，产生「批准的不是执行的」。

### 旧数据怎么办？

历史 NULL 走 alembic 迁移回填，业务代码不留 `is None` 兜底链——见后端规范「历史数据缺失一律走迁移回填」。

:::

## 七、价格试算（表单 directive）

改动后的视频生成定价参数可在下方试算（读者可交互，输出实时重算；支持 YAML 与 JSON）：

:::form{id=video-price title="视频生成价格试算"}
```yaml
fields:
  - kind: segment
    name: mode
    label: 档位
    default: std
    description: 专家档走高优先级队列
    options:
      - { value: std, label: 标准 }
      - { value: pro, label: 专家 }
  - kind: select
    name: duration
    label: 时长
    default: "5"
    options:
      - { value: "5", label: 5 秒 }
      - { value: "10", label: 10 秒 }
  - kind: switch
    name: audio
    label: 生成音频
    description: 附加费 2 积分
    default: false
  - kind: slider
    name: qty
    label: 数量
    min: 1
    max: 4
    step: 1
    default: 1
    unit: 个
outputs:
  - label: 预估价格
    expr: '((({std:4,pro:8})[mode]+(audio?2:0))*(({"5":1,"10":2})[duration])*qty)'
    unit: 积分
    precision: 2
    emphasis: true
```
:::

## 八、扩展语法（0.4.0）

行内公式 $E = mc^2$ 与块级公式（KaTeX 预渲染成 MathML，浏览器零 JS）：

$$
\int_0^1 x^2 \, dx = \frac{1}{3}
$$

字面美元符号写成 \$5，不会被当成公式；时间 14:01、比分 3:2 这类「冒号 + 数字」照常是文本。上文的价格试算见[第七节](#七价格试算表单-directive)，常见问题见[FAQ](#faq)[^1]。

```mermaid
graph TD
  A[前端提交表单] --> B{校验通过?}
  B -->|是| C[写入数据库]
  B -->|否| D[返回错误提示]
  C --> E[通知 Lark 群]
```

![示例图：16×16 棋盘格，随文档内联](./sample.png)

```typescript title="notation.ts" {2,4-5}
const before = loadSnapshot(id)
const after = normalize(before) // [!code focus]
const legacy = before.schema // [!code --]
const schema = after.schema // [!code ++]
return { schema, version: after.version }
```

## 九、嵌入（0.7.0）

内联 HTML 放进沙箱，写了 `scripts` 时读者确认后才运行脚本：

:::embed{title="状态灯" scripts}
```html
<style>.dot{display:inline-block;width:10px;height:10px;border-radius:50%;background:#16a34a;margin-right:6px}</style>
<p><span class="dot"></span>服务正常 · <button id="t">切换</button></p>
<script>
document.getElementById('t').onclick=()=>{const d=document.querySelector('.dot');d.style.background=d.style.background==='rgb(220, 38, 38)'?'#16a34a':'#dc2626'}
</script>
```
:::

整页 demo 放在独立文件里引用（可以单独在浏览器打开调试）；固定高度，看全貌用「全屏」：

::embed[密钥管理演示]{src="./demo.html" height=320 summary="三个页面之间切换；用量页有一个外部链接" scripts}

::webpage[示例网站]{src="https://example.com" height=360}

## 十、正文组件族（0.10.0）

页内搜索快捷键 :kbd[Cmd+K]，关闭全屏按 :kbd[Esc]。

:::alert{tone=warning title="并发回退注意"}
非幂等请求上游超时后直接失败，不切备选渠道。
:::

:::stats{cols=3}
- 首选估算 | 50.00 FC | delta=-16.7% positive=down | 较官方直连节省
- 预扣上界 | 60.00 FC | 按最贵候选锁定
- 候选链路 | 3 条 | B → C → 官方
:::

:::dl{variant=bordered}
- schema_id: `video-model-a`
- 路由接口: `POST /api/v1/generators/routing-dry-run`
- 扣费行为: 纯只读模拟，不建单、不调上游 :badge[无副作用]{v=success}
:::

:::diff{title="routing.yaml"}
```diff
 fallback_strategy: priority
-fallback_max_candidates: 2
+fallback_max_candidates: 3
 dry_run_enabled: true
```
:::

:::json{title="dry-run 响应示例" depth=2 searchable}
```json
{
  "schema_id": "video-model-a",
  "selected": "relay_b_video_a",
  "candidates": [
    { "id": "relay_b_video_a", "priority": 30, "estimate_fc": 50.0 },
    { "id": "official_video_a", "priority": 10, "estimate_fc": 60.0 }
  ]
}
```
:::

:::timeline
- 2026-12-10 | v0.9.0 上线 | 代码高亮迁至 CLI 预渲染 | success
- 2026-12-15 14:30 | 路由试算上线 | 新增 dry-run 接口与候选链路回退
:::

[^1]: 脚注示例——回跳字符用 ↑（默认的 U+21A9 属于 Extended_Pictographic，正文里也写不了）。

> 本文档由 html-notes 渲染。
