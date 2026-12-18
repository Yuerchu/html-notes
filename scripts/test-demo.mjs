// 端到端回归测试（0.10.0）：::demo / :::demo 编译装配 + 7 种正文组件 + cli.mjs ui + extract 往返 + 12 项负例门禁。
// 用法: node scripts/test-demo.mjs
import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const distDir = process.env.HTML_NOTES_DIST_DIR ?? path.join(os.homedir(), '.claude', 'tools', 'html-notes')
const cli = path.join(distDir, 'cli.mjs')
const workDir = path.join(rootDir, 'temp', 'test-demo')

fs.rmSync(workDir, { recursive: true, force: true })
fs.mkdirSync(workDir, { recursive: true })

function runCli(args) {
  return spawnSync('node', [cli, ...args], { encoding: 'utf8', cwd: rootDir })
}

/* ---------- 1. 构造真实场景：多上游路由看板与试算器（对标截图） ---------- */
const routingDemoTsx = `import { useMemo, useState } from 'react'
import {
  Alert,
  Badge,
  Button,
  Card,
  Grid,
  ListBoxItem,
  NumberField,
  Segment,
  SegmentedControl,
  Select,
  Separator,
  Stack,
  Switch,
} from '@yuerchu/ui'
import { ChevronDown, ChevronUp, CircleCheck, RotateCcw } from '@keyline-icons/react'

interface Channel {
  id: string
  name: string
  priority: number
  online: boolean
  costFc: number
  costCny: number
  supportsAudio: boolean
}

const INITIAL_CHANNELS: Channel[] = [
  { id: 'relay_b', name: '中转站 B（5 折渠道）', priority: 30, online: true, costFc: 50, costCny: 1.75, supportsAudio: false },
  { id: 'relay_c', name: '中转站 C（8 折渠道）', priority: 20, online: true, costFc: 50, costCny: 2.8, supportsAudio: false },
  { id: 'official', name: '官方直连（原价兜底）', priority: 10, online: true, costFc: 60, costCny: 3.5, supportsAudio: true },
]

export default function RoutingDemo() {
  const [scenario, setScenario] = useState<'model_a' | 'seedance'>('model_a')
  const [maxCandidates, setMaxCandidates] = useState<string>('3')
  const [generateAudio, setGenerateAudio] = useState<string>('false')
  const [channels, setChannels] = useState<Channel[]>(INITIAL_CHANNELS)

  const sorted = useMemo(() => {
    const needAudio = generateAudio === 'true'
    const eligible = channels
      .filter((c) => c.online && (!needAudio || c.supportsAudio))
      .sort((a, b) => b.priority - a.priority)
      .slice(0, Number(maxCandidates))
    return { eligible, maxFc: eligible.reduce((m, c) => Math.max(m, c.costFc), 0) }
  }, [channels, maxCandidates, generateAudio])

  const updatePriority = (id: string, delta: number) => {
    setChannels((prev) => prev.map((c) => (c.id === id ? { ...c, priority: Math.max(0, c.priority + delta) } : c)))
  }

  return (
    <Stack gap={4}>
      <Stack direction="horizontal" gap={3} align="center" wrap>
        <SegmentedControl
          aria-label="场景切换"
          selectedKey={scenario}
          onSelectionChange={(k) => setScenario(String(k) as 'model_a' | 'seedance')}
        >
          <Segment id="model_a">模型 A（声音参数路由）</Segment>
          <Segment id="seedance">Seedance 2.5（多维过滤）</Segment>
        </SegmentedControl>
        <Select aria-label="最大候选数" selectedKey={maxCandidates} onSelectionChange={(k) => setMaxCandidates(String(k))}>
          <ListBoxItem id="1">1</ListBoxItem>
          <ListBoxItem id="2">2</ListBoxItem>
          <ListBoxItem id="3">3</ListBoxItem>
        </Select>
        <Button
          size="sm"
          variant="secondary"
          icon={<RotateCcw size={14} />}
          onPress={() => {
            setChannels(INITIAL_CHANNELS)
            setGenerateAudio('false')
            setMaxCandidates('3')
          }}
        >
          重置示例
        </Button>
      </Stack>

      <Separator />

      <Stack gap={2}>
        {channels
          .slice()
          .sort((a, b) => b.priority - a.priority)
          .map((ch) => {
            const rank = sorted.eligible.findIndex((e) => e.id === ch.id)
            return (
              <Card key={ch.id} heading={ch.name} description={\`type=\${ch.id} · 预估 FC=\${ch.costFc.toFixed(2)} · CNY=¥\${ch.costCny.toFixed(2)}\`}>
                <Stack direction="horizontal" gap={3} align="center" justify="between" wrap>
                  <Stack direction="horizontal" gap={2} align="center">
                    {rank === 0 ? (
                      <Badge tone="success">
                        <CircleCheck size={12} /> 首选 #1
                      </Badge>
                    ) : rank > 0 ? (
                      <Badge tone="accent">→ 备选 #{rank + 1}</Badge>
                    ) : (
                      <Badge tone="neutral">未命中</Badge>
                    )}
                    {!ch.supportsAudio && <Badge tone="neutral">仅 generate_audio = false</Badge>}
                  </Stack>
                  <Stack direction="horizontal" gap={2} align="center">
                    <Button size="sm" variant="secondary" aria-label="提高优先级" icon={<ChevronUp size={14} />} onPress={() => updatePriority(ch.id, 10)} />
                    <NumberField aria-label="优先级" value={ch.priority} onChange={(v) => setChannels((prev) => prev.map((c) => (c.id === ch.id ? { ...c, priority: v } : c)))} />
                    <Button size="sm" variant="secondary" aria-label="降低优先级" icon={<ChevronDown size={14} />} onPress={() => updatePriority(ch.id, -10)} />
                    <Switch
                      isSelected={ch.online}
                      onChange={(online) => setChannels((prev) => prev.map((c) => (c.id === ch.id ? { ...c, online } : c)))}
                    >
                      上线
                    </Switch>
                  </Stack>
                </Stack>
              </Card>
            )
          })}
      </Stack>

      <Grid columns={2} gap={3}>
        <Select label="generate_audio" selectedKey={generateAudio} onSelectionChange={(k) => setGenerateAudio(String(k))}>
          <ListBoxItem id="false">false（显式关闭声音）</ListBoxItem>
          <ListBoxItem id="true">true（开启声音）</ListBoxItem>
        </Select>
        <Alert tone={sorted.eligible.length > 0 ? 'success' : 'danger'} heading={\`当前场景：\${scenario}\`}>
          命中 {sorted.eligible.length} 条链路，预扣上界 {sorted.maxFc.toFixed(2)} FC。
        </Alert>
      </Grid>
    </Stack>
  )
}
`

const demoMd = `---
kind: plan
title: 多上游路由与试算器设计
topic: routing-demo-e2e
date: 2026-12-18
summary: 验证 ::demo 外置 TSX、内联 :::demo 与正文组件族端到端链路
---

## 一、交互演示

快捷键 :kbd[Cmd+K] 搜索。

::demo[多上游路由看板与试算器交互原型]{src="./routing-demo.tsx" summary="切换模型场景、调整优先级与上下线，实时查看命中链路与预扣上界"}

## 二、内联轻量演示

:::demo{title="计数器" summary="验证内联 TSX 编译"}
\`\`\`tsx
import { useState } from 'react'
import { Button, Stack, Badge } from '@yuerchu/ui'
export default function Counter() {
  const [n, setN] = useState(0)
  return (
    <Stack direction="horizontal" gap={2} align="center">
      <Button size="sm" onPress={() => setN((v) => v + 1)}>+1</Button>
      <Badge tone="accent">{n}</Badge>
    </Stack>
  )
}
\`\`\`
:::
`

fs.writeFileSync(path.join(workDir, 'routing-demo.tsx'), routingDemoTsx)
fs.writeFileSync(path.join(workDir, 'doc.md'), demoMd)

const outHtml = path.join(workDir, 'doc.html')
const res = runCli(['notes', '--in', path.join(workDir, 'doc.md'), '--out', outHtml])
assert.equal(res.status, 0, `正常编译应成功:\n${res.stderr}`)

const html = fs.readFileSync(outHtml, 'utf8')
console.log(`[test-demo] 路由试算器单文件体积: ${Math.round(html.length / 1024)}KB`)

// 断言：仅装配用到的 ui-*，未用到的 ui-kanban / ui-chart / ui-tree 绝不进入产物
assert.match(res.stderr, /ui-card/, '应装配 ui-card')
assert.match(res.stderr, /ui-segmented-control/, '应装配 ui-segmented-control')
assert.match(res.stderr, /ui-number-field/, '应装配 ui-number-field')
assert.match(res.stderr, /rt-react/, '应装配 rt-react')
assert.match(res.stderr, /rt-jsx/, '应装配 rt-jsx')
assert.doesNotMatch(res.stderr, /ui-kanban/, '未用到的 ui-kanban 不得装配')
assert.doesNotMatch(res.stderr, /ui-chart/, '未用到的 ui-chart 不得装配')
assert.doesNotMatch(res.stderr, /ui-tree/, '未用到的 ui-tree 不得装配')

// 断言：产物包含两个编译后的 System.register("nv:demo-...") 且不含 compiled 字段泄漏到 __PAYLOAD__
const demoScripts = [...html.matchAll(/System\.register\("(nv:demo-[a-z0-9-]+\.js)",(\[[^\]]*\]),function\(_export\)\{[\s\S]*?\}\}\);/g)]
assert.equal(demoScripts.length, 2, `应注入 2 个编译后的 demo chunk，实际 ${demoScripts.length}`)
const payloadJson = html.match(/id="__PAYLOAD__">([\s\S]*?)<\/script>/)?.[1]
assert.ok(payloadJson, '应含 __PAYLOAD__')
const payload = JSON.parse(payloadJson)
assert.equal(payload.viewer_schema, 7, 'viewer_schema 应为 7')
assert.ok(payload.prerender.demos['./routing-demo.tsx'], '外置 demo 应保存在 prerender.demos 供 extract')
assert.equal(payload.prerender.demos['./routing-demo.tsx'].compiled, undefined, 'compiled 不得写入 __PAYLOAD__')
assert.equal(Object.keys(payload.prerender.demos).length, 1, '内联 demo 不得冗余写入 prerender.demos')

// 断言：在真实依赖解析器里加载 doc.html 内全部真实 System.register chunk（含真实 rt-react / rt-jsx / ui-* / shared-* / demo-*），
// 并调用真实导出的 React 组件函数，确保不存在 undefined.call、缺导出或 JSX 运行时断裂（防假绿）。
{
  const mods = new Map()
  const resolved = new Map()
  const normalizeId = (id) => {
    let name = id
    if (name.startsWith('./')) name = name.slice(2)
    if (!name.startsWith('nv:')) name = `nv:${name}`
    return name
  }
  const fakeWindow = {
    innerWidth: 1280,
    innerHeight: 800,
    screen: { orientation: { angle: 0, addEventListener() {}, removeEventListener() {} } },
    visualViewport: { width: 1280, height: 800, scale: 1, addEventListener() {}, removeEventListener() {} },
    addEventListener() {},
    removeEventListener() {},
    matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }),
    location: { href: 'http://localhost/', protocol: 'http:', host: 'localhost', pathname: '/', search: '', hash: '' },
    navigator: { userAgent: 'node-test', language: 'zh-CN', languages: ['zh-CN'], maxTouchPoints: 0 },
    document: {
      readyState: 'complete',
      documentElement: { lang: 'zh-CN', dataset: {}, style: {} },
      createElement: () => ({ style: {}, setAttribute() {}, appendChild() {} }),
      head: { appendChild() {} },
      body: { style: {}, appendChild() {} },
      addEventListener() {},
      removeEventListener() {},
      hasFocus: () => false,
    },
    getComputedStyle: () => ({ getPropertyValue: () => '' }),
    requestAnimationFrame: (cb) => setTimeout(cb, 0),
    cancelAnimationFrame: (id) => clearTimeout(id),
    setTimeout,
    clearTimeout,
    HTMLElement: class {},
    SVGElement: class {},
    Element: class {},
    Node: class {},
    CSS: { supports: () => true },
  }
  const System = {
    register(id, deps, factory) {
      mods.set(normalizeId(id), { deps: deps.map(normalizeId), factory })
    },
  }
  // 从 doc.html 抽取全部命名 System.register 块并注册（跳过 loader/glue 脚本）
  const scriptBlocks = [...html.matchAll(/<script>\n(System\.register\("nv:[\s\S]*?)\n<\/script>/g)]
  assert.ok(scriptBlocks.length > 10, `doc.html 应含真实 SystemJS chunks，实际 ${scriptBlocks.length}`)
  for (const m of scriptBlocks) {
    const code = m[1].replaceAll('<\\/script', '</script').replaceAll('<\\!--', '<!--')
    new Function('System', 'window', 'document', 'navigator', 'HTMLElement', 'SVGElement', 'Element', 'Node', code)(
      System,
      fakeWindow,
      fakeWindow.document,
      fakeWindow.navigator,
      fakeWindow.HTMLElement,
      fakeWindow.SVGElement,
      fakeWindow.Element,
      fakeWindow.Node,
    )
  }

  function loadModule(id) {
    if (resolved.has(id)) return resolved.get(id)
    const rec = mods.get(id)
    assert.ok(rec, `缺失 chunk: ${id}`)
    const ns = {}
    resolved.set(id, ns)
    const exp = (k, v) => {
      if (typeof k === 'object' && k !== null) Object.assign(ns, k)
      else ns[k] = v
      return v
    }
    const decl = rec.factory(exp)
    const setters = decl.setters ?? []
    rec.deps.forEach((depId, i) => {
      const depNs = loadModule(depId)
      if (setters[i]) setters[i](depNs)
    })
    decl.execute()
    return ns
  }

  // 1) 验证真实 rt-react 与 rt-jsx 导出具名函数
  const rtReact = loadModule('nv:rt-react.js')
  const rtJsx = loadModule('nv:rt-jsx.js')
  assert.equal(typeof rtReact.useState, 'function', 'nv:rt-react.js 必须具名导出 useState')
  assert.equal(typeof rtReact.useMemo, 'function', 'nv:rt-react.js 必须具名导出 useMemo')
  assert.equal(typeof rtReact.createElement, 'function', 'nv:rt-react.js 必须具名导出 createElement')
  assert.equal(typeof rtJsx.jsx, 'function', 'nv:rt-jsx.js 必须具名导出 jsx')
  assert.equal(typeof rtJsx.jsxs, 'function', 'nv:rt-jsx.js 必须具名导出 jsxs')

  // 2) 加载全部编译后的 demo 模块并真正执行其组件函数（挂载最小 React hook dispatcher）
  const demoIds = [...mods.keys()].filter((k) => k.startsWith('nv:demo-'))
  assert.equal(demoIds.length, 2, `应加载 2 个 demo 模块，实际 ${demoIds.length}`)
  const internals = rtReact.__CLIENT_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE ?? rtReact.default.__CLIENT_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE
  assert.ok(internals, '应能拿到真实 React internals')
  const prevH = internals.H
  internals.H = {
    useState: (init) => [typeof init === 'function' ? init() : init, () => {}],
    useMemo: (fn) => fn(),
    useCallback: (fn) => fn,
    useRef: (init) => ({ current: init }),
    useEffect: () => {},
    useLayoutEffect: () => {},
    useId: () => ':r0:',
    useContext: (ctx) => ctx._currentValue,
  }
  const collectTypes = (el, texts = []) => {
    if (el == null || typeof el === 'boolean') return texts
    if (typeof el === 'string' || typeof el === 'number') {
      texts.push(String(el))
      return texts
    }
    if (Array.isArray(el)) {
      for (const c of el) collectTypes(c, texts)
      return texts
    }
    if (typeof el === 'object' && 'type' in el) {
      assert.ok(
        typeof el.type === 'string' || typeof el.type === 'function' || typeof el.type === 'symbol' || typeof el.type === 'object',
        `React 元素 type 非法（组件未正确导出）: ${String(el.type)}`,
      )
      if (el.props?.heading) collectTypes(el.props.heading, texts)
      if (el.props?.children !== undefined) collectTypes(el.props.children, texts)
    }
    return texts
  }
  try {
    const allTexts = []
    for (const id of demoIds) {
      const mod = loadModule(id)
      assert.equal(typeof mod.default, 'function', `${id}: 应导出默认 React 组件函数`)
      const tree = mod.default({})
      assert.ok(tree && typeof tree === 'object' && tree.$$typeof, `${id}: 执行组件应返回合法 React 元素`)
      collectTypes(tree, allTexts)
    }
    const joined = allTexts.join(' ')
    assert.ok(joined.includes('中转站 B（5 折渠道）'), 'RoutingDemo 渲染树应包含渠道卡片标题')
    assert.ok(joined.includes('+1'), 'Counter 渲染树应包含 +1 按钮文字')
  } finally {
    internals.H = prevH
  }
}

/* ---------- 2. extract 无损还原（.md + ./routing-demo.tsx） ---------- */
const extractDir = path.join(workDir, 'extracted')
const extRes = runCli(['extract', '--in', outHtml, '--out', path.join(extractDir, 'doc.md')])
assert.equal(extRes.status, 0, `extract 应成功:\n${extRes.stderr}`)
assert.equal(
  fs.readFileSync(path.join(extractDir, 'routing-demo.tsx'), 'utf8'),
  routingDemoTsx,
  'extract 还原的 routing-demo.tsx 应逐字节一致',
)

/* ---------- 3. cli.mjs ui 子命令 ---------- */
const uiIndex = runCli(['ui'])
assert.equal(uiIndex.status, 0)
assert.match(uiIndex.stdout, /69 个 @yuerchu\/ui 白名单组件/)
const uiSelect = runCli(['ui', 'select'])
assert.equal(uiSelect.status, 0)
assert.match(uiSelect.stdout, /Select/)
const uiSearch = runCli(['ui', '表格'])
assert.equal(uiSearch.status, 0)
assert.match(uiSearch.stdout, /table/)

/* ---------- 4. 负例门禁矩阵（全部必须 fail-loud exit 1/2） ---------- */
const NEGATIVE_CASES = [
  {
    name: '未知 @yuerchu/ui 导出',
    md: ':::demo{title=x summary=s}\n```tsx\nimport { NotExistBtn } from "@yuerchu/ui"\nexport default function D(){ return <NotExistBtn/> }\n```\n:::\n',
    expect: /不存在导出「NotExistBtn」/,
  },
  {
    name: '白名单外组件深路径',
    md: ':::demo{title=x summary=s}\n```tsx\nimport { EmojiPicker } from "@yuerchu/ui/components/emoji-picker"\nexport default function D(){ return <EmojiPicker/> }\n```\n:::\n',
    expect: /不在 html-notes 白名单内/,
  },
  {
    name: '未授权第三方包导入',
    md: ':::demo{title=x summary=s}\n```tsx\nimport _ from "lodash"\nexport default function D(){ return <div>{String(_)}</div> }\n```\n:::\n',
    expect: /不允许导入「lodash」/,
  },
  {
    name: '禁止 fetch 网络请求',
    md: ':::demo{title=x summary=s}\n```tsx\nexport default function D(){ fetch("https://a.com"); return <div/> }\n```\n:::\n',
    expect: /禁止发起网络请求/,
  },
  {
    name: '禁止 localStorage（飞书沙箱兼容）',
    md: ':::demo{title=x summary=s}\n```tsx\nexport default function D(){ const x = localStorage.getItem("k"); return <div>{x}</div> }\n```\n:::\n',
    expect: /禁止访问 localStorage/,
  },
  {
    name: '禁止 eval 动态求值',
    md: ':::demo{title=x summary=s}\n```tsx\nexport default function D(){ return <div>{eval("1+1")}</div> }\n```\n:::\n',
    expect: /禁止使用 eval/,
  },
  {
    name: '缺少 export default',
    md: ':::demo{title=x summary=s}\n```tsx\nexport function D(){ return <div/> }\n```\n:::\n',
    expect: /缺少默认导出/,
  },
  {
    name: 'demo 含 emoji',
    md: ':::demo{title=x summary=s}\n```tsx\nexport default function D(){ return <div>🚀</div> }\n```\n:::\n',
    expect: /含 emoji/,
  },
  {
    name: ':::json 非法 JSON',
    md: ':::json\n```json\n{ bad }\n```\n:::\n',
    expect: /不是合法 JSON/,
  },
  {
    name: ':::timeline 非法日期',
    md: ':::timeline\n- 2026-99-99 | 事件\n:::\n',
    expect: /无法解析日期/,
  },
  {
    name: ':::stats 缺少分隔符',
    md: ':::stats\n- 只有标签没有值\n:::\n',
    expect: /:::stats 条目格式应为/,
  },
  {
    name: ':::dl 缺少冒号',
    md: ':::dl\n- 缺少冒号的条目\n:::\n',
    expect: /:::dl 条目缺少冒号/,
  },
  {
    name: '已弃用的 ::::compare 给出迁移指引',
    md: '::::compare\n:::good\nok\n:::\n::::\n',
    expect: /「compare」已弃用.*:::diff/,
  },
  {
    name: '::::cards 拒绝 3 列',
    md: '::::cards{cols=3}\n:::tldr{variant=info}\na\n:::\n::::\n',
    expect: /cols="3" 非法/,
  },
  {
    name: ':::stats 拒绝 4 列',
    md: ':::stats{cols=4}\n- a | 1\n:::\n',
    expect: /cols="4" 非法/,
  },
  {
    name: ':::faq 单层写法缺答案报错',
    md: ':::faq\n### 只有问题没有答案\n:::\n',
    expect: /缺少答案正文/,
  },
]

const FM = '---\nkind: doc\ntitle: neg\ntopic: neg-case\ndate: 2026-12-18\nsummary: s\n---\n\n'
for (const c of NEGATIVE_CASES) {
  const f = path.join(workDir, 'neg.md')
  fs.writeFileSync(f, FM + c.md)
  const r = runCli(['validate', '--in', f])
  assert.equal(r.status, 1, `负例「${c.name}」应 exit 1，实际 ${r.status}\nstderr: ${r.stderr}`)
  assert.match(r.stderr, c.expect, `负例「${c.name}」报错未命中预期:\n${r.stderr}`)
}

// --template 拒绝包含 ::demo 的文档
const tplRes = runCli([
  'notes',
  '--in',
  path.join(workDir, 'doc.md'),
  '--out',
  path.join(workDir, 'tpl.html'),
  '--template',
  path.join(distDir, 'templates', 'viewer.html'),
])
assert.equal(tplRes.status, 2, '含 ::demo 使用 --template 应 exit 2')
assert.match(tplRes.stderr, /不支持 --template/)

console.log(`[test-demo] ALL PASSED (1 真实路由试算器 + 1 内联 demo + extract 往返 + ui 子命令 + ${NEGATIVE_CASES.length + 1} 项负例门禁)`)
