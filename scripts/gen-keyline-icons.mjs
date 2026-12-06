// 把 @keyline-icons/react（MIT）的 1000 个 React 组件渲染成 SVG 数据表，供 CLI 侧
// `:icon[name]` 预渲染查表。产物：src/icons/keyline.generated.ts（进版本控制）。
//
// 为什么用 react-dom/server 渲染而不是解析源码：浏览器侧的内置图标（tldr/compare/…）
// 直接 import 同一批组件，codegen 走组件渲染 = 两端逐字同源，图标库升级也不会漂移。
// React 只在本脚本（开发机）用，CLI 与产物都只碰生成出来的纯数据。
//
// 用法: pnpm gen:icons
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import * as Icons from '@keyline-icons/react'

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

/**
 * PascalCase → kebab-case。连续大写先断（ArrowUTurnLeft → arrow-u-turn-left），
 * 再断小写/数字到大写的边界（CircleCheck → circle-check；Grid2x2 保持 grid2x2）。
 */
function kebab(name) {
  return name
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1-$2')
    .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
    .toLowerCase()
}

// 每个图标根节点自带的表现属性（stroke 系一般相同，fill 系不同）——去重成表，
// 1000 份重复属性串压成个位数，数据表体积减半。
const OMIT_ATTRS = new Set(['xmlns', 'viewBox', 'width', 'height', 'aria-hidden', 'focusable'])

function splitSvg(markup, name) {
  const m = /^<svg\s([^>]*)>([\s\S]*)<\/svg>$/.exec(markup)
  if (!m) throw new Error(`[gen-keyline-icons] ${name} 渲染结果不是单个 <svg>：${markup.slice(0, 120)}`)
  const attrs = []
  for (const a of m[1].matchAll(/([a-zA-Z-]+)="([^"]*)"/g)) {
    if (!OMIT_ATTRS.has(a[1])) attrs.push(`${a[1]}="${a[2]}"`)
  }
  return { attrs: attrs.join(' '), inner: m[2] }
}

const names = Object.keys(Icons)
  .filter((n) => typeof Icons[n] === 'function')
  .sort()
if (names.length === 0) throw new Error('[gen-keyline-icons] @keyline-icons/react 未导出任何组件')

const attrSets = []
const icons = {}
const seen = new Map()
for (const name of names) {
  const slug = kebab(name)
  const clash = seen.get(slug)
  if (clash !== undefined) {
    throw new Error(`[gen-keyline-icons] 图标名冲突: ${clash} 与 ${name} 都映射到「${slug}」——改 kebab() 规则`)
  }
  seen.set(slug, name)
  const { attrs, inner } = splitSvg(renderToStaticMarkup(createElement(Icons[name])), name)
  let idx = attrSets.indexOf(attrs)
  if (idx === -1) idx = attrSets.push(attrs) - 1
  icons[slug] = [idx, inner]
}

const out = `// 由 scripts/gen-keyline-icons.mjs 生成，勿手改；升级图标库后重跑 pnpm gen:icons。
// 图标来自 @keyline-icons/react ${JSON.parse(fs.readFileSync(path.join(rootDir, 'node_modules', '@keyline-icons', 'react', 'package.json'), 'utf8')).version}（MIT），stroke / rounded 一种风格。
// 只被 CLI 侧 import（浏览器内置图标直接 import React 组件）——build-lib 有断言禁止本表进 chunk。

/** 根节点表现属性去重表（ICONS 的第 0 位是本数组下标） */
export const ICON_ATTRS: readonly string[] = ${JSON.stringify(attrSets, null, 2)}

/** kebab 图标名 → [根属性下标, 内部 SVG 元素] */
export const ICONS: Record<string, readonly [number, string]> = ${JSON.stringify(icons)}
`
const outFile = path.join(rootDir, 'src', 'icons', 'keyline.generated.ts')
fs.mkdirSync(path.dirname(outFile), { recursive: true })
fs.writeFileSync(outFile, out)
console.log(
  `keyline.generated.ts: ${names.length} icons, ${attrSets.length} attr sets, ${Math.round(out.length / 1024)}KB`,
)

// 仓库里写死的图标名（emoji 报错给的替换建议、fixture 用到的）必须真实存在：
// 图标库升级删名字的话，CLI 会建议一个不存在的图标，作者照抄再吃一次 exit 1。
// 升级图标库 = 重跑本脚本 = 立刻发现。
const REFERENCED = [
  { file: path.join(rootDir, 'cli', 'validate-notes.ts'), re: /^\s*'[^']+': '([a-z0-9-]+)',$/gm, what: 'EMOJI_ICON_HINT' },
  { file: path.join(rootDir, 'src', 'fixtures', 'notes.md'), re: /:icon\[([a-z0-9-]+)\]|\bicon=([a-z0-9-]+)/g, what: 'fixture' },
]
const dangling = []
for (const { file, re, what } of REFERENCED) {
  const text = fs.readFileSync(file, 'utf8')
  for (const m of text.matchAll(re)) {
    const name = m[1] ?? m[2]
    if (name !== undefined && !Object.hasOwn(icons, name)) dangling.push(`${what}: ${name}`)
  }
}
if (dangling.length > 0) {
  throw new Error(`[gen-keyline-icons] 引用了不存在的图标: ${[...new Set(dangling)].join(', ')}`)
}
