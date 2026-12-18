import YAML from 'yaml'
import {
  charsetViolation,
  compileExpr,
  evaluateExpr,
  forbiddenKeyword,
  outcomeMessage,
  type CompiledExpr,
} from './expr'
import { validateFormSpec, type FormField, type FormSpec } from './schema'

/**
 * :::form 的 mapper 特判（checklist 先例）：形态校验（恰好一个 json fence）→
 * JSON 解析 → 结构校验 → 表达式静态检查 → 枚举笛卡尔实跑，全部通过后把
 * fence 从 children splice 掉、spec 写入 hProperties——fence 不当代码块渲染、
 * 不误触发 hasCode（不拖 code-block/grammar/图标进装配）。
 * CLI（analyzeMarkdown）与浏览器 runtime（directiveMapper）共用本函数。
 */

/** 全量笛卡尔实跑的组合数上限；超过降级为 default + 逐字段遍历（warning） */
export const MAX_FORM_COMBOS = 512

interface Position {
  start: { line: number; column: number }
}

interface Node {
  type: string
  lang?: string | null
  value?: string
  position?: Position
  data?: { hName?: string; hProperties?: Record<string, unknown> }
  children?: Node[]
}

function at(node: Node, message: string): string {
  const line = node.position?.start.line
  return line !== undefined ? `第 ${line} 行: ${message}` : message
}

function axisValues(f: FormField): unknown[] {
  switch (f.kind) {
    case 'select':
    case 'segment':
    case 'radio':
      return f.options.map((o) => o.value)
    case 'switch':
      return [false, true]
    case 'checkbox-multi': {
      // 幂集：表达式对多选的消费（includes/length/查表）在任意子集上都必须有定义
      let subsets: string[][] = [[]]
      for (const o of f.options) {
        subsets = subsets.concat(subsets.map((s) => [...s, o.value]))
      }
      return subsets
    }
    case 'slider':
    case 'number':
      return [...new Set([f.default, f.min, f.max])]
  }
}

/** 降级模式下单字段的遍历值（checkbox 不展开幂集，取空/单选/default） */
function sweepValues(f: FormField): unknown[] {
  if (f.kind !== 'checkbox-multi') return axisValues(f)
  const candidates = [[], ...f.options.map((o) => [o.value]), f.default]
  const seen = new Set<string>()
  return candidates.filter((c) => {
    const key = JSON.stringify(c)
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })
}

function describeCombo(names: readonly string[], values: readonly unknown[]): string {
  return names.map((n, i) => `${n}=${JSON.stringify(values[i])}`).join(', ')
}

/** 枚举全组合（调用前须确认组合数 ≤ MAX_FORM_COMBOS） */
function cartesian(axes: unknown[][]): unknown[][] {
  let combos: unknown[][] = [[]]
  for (const axis of axes) {
    combos = combos.flatMap((c) => axis.map((v) => [...c, v]))
  }
  return combos
}

function runEvalChecks(spec: FormSpec, errors: string[], warnings: string[]): void {
  const names = spec.fields.map((f) => f.name)
  const compiled: { label: string; fn: CompiledExpr }[] = []
  for (const [i, out] of spec.outputs.entries()) {
    const path = `outputs[${i}](${out.label})`
    const bad = charsetViolation(out.expr)
    if (bad !== null) {
      errors.push(
        `${path}.expr: 含 v1 白名单外字符 ${JSON.stringify(bad.char)}@${bad.index}` +
          '——v1 只允许单一表达式（无分号/无语句），多步中间值用 IIFE 形参传递',
      )
      continue
    }
    const kw = forbiddenKeyword(out.expr)
    if (kw !== null) {
      errors.push(`${path}.expr: 含禁止关键词 ${JSON.stringify(kw.keyword)}@${kw.index}`)
      continue
    }
    try {
      compiled.push({ label: out.label, fn: compileExpr(names, out.expr) })
    } catch (e) {
      errors.push(`${path}.expr: 编译失败: ${e instanceof Error ? e.message : String(e)}`)
    }
  }
  if (errors.length > 0) return

  const axes = spec.fields.map(axisValues)
  const defaults = spec.fields.map((f) => f.default as unknown)
  let comboCount = 1
  for (const axis of axes) {
    comboCount *= axis.length
    if (comboCount > MAX_FORM_COMBOS) break
  }
  let combos: unknown[][]
  if (comboCount <= MAX_FORM_COMBOS) {
    combos = [defaults, ...cartesian(axes)]
  } else {
    warnings.push(
      `form 枚举组合数超过 ${MAX_FORM_COMBOS}，降级为 default + 逐字段遍历（覆盖不到跨字段组合，请自行确认映射完备）`,
    )
    combos = [defaults]
    for (const [i, f] of spec.fields.entries()) {
      for (const v of sweepValues(f)) {
        const combo = [...defaults]
        combo[i] = v
        combos.push(combo)
      }
    }
  }

  for (const { label, fn } of compiled) {
    for (const combo of combos) {
      const outcome = evaluateExpr(fn, combo)
      if (outcome.kind !== 'ok') {
        errors.push(
          `输出「${label}」在组合 { ${describeCombo(names, combo)} } 上求值非法: ${outcomeMessage(outcome)}`,
        )
        break // 同一输出只报首个失败组合，避免刷屏
      }
    }
  }
}

/**
 * 校验一段 form spec 文本（支持 YAML 或 JSON；结构 + 表达式 + 枚举实跑）。
 * 通过时返回 spec 与去重后的 kind 清单（CLI 装配与 collectAssemblyErrors 的口径）。
 */
export function collectFormErrors(specText: string, format: 'json' | 'yaml' = 'json'): {
  errors: string[]
  warnings: string[]
  spec: FormSpec | null
  kinds: string[]
} {
  let raw: unknown
  try {
    raw = format === 'yaml' ? YAML.parse(specText) : JSON.parse(specText)
  } catch (e) {
    return {
      errors: [`form spec ${format.toUpperCase()} 解析失败: ${e instanceof Error ? e.message : String(e)}`],
      warnings: [],
      spec: null,
      kinds: [],
    }
  }
  const errors = validateFormSpec(raw)
  const warnings: string[] = []
  if (errors.length > 0) return { errors, warnings, spec: null, kinds: [] }
  const spec = raw as FormSpec
  runEvalChecks(spec, errors, warnings)
  if (errors.length > 0) return { errors, warnings, spec: null, kinds: [] }
  return { errors, warnings, spec, kinds: [...new Set(spec.fields.map((f) => f.kind))] }
}

/**
 * mapper 内的 :::form 特判入口。校验通过时把 json fence 从 children 移除，
 * spec/kinds 写入 hProperties；失败时向 errors 追加带行号的错误。
 */
export function mapForm(node: Node, errors: string[], warnings: string[]): void {
  const children = node.children ?? []
  const fence = children.find((c) => c.type === 'code')
  const extras = children.filter((c) => c !== fence)
  if (fence === undefined) {
    errors.push(at(node, ':::form 内必须包含一个 ```yaml 或 ```json 代码块（fields/outputs 声明，推荐 yaml）'))
    return
  }
  const lang = (fence.lang ?? '').toLowerCase()
  if (lang !== 'json' && lang !== 'yaml' && lang !== 'yml') {
    errors.push(at(fence, `:::form 内的代码块语言必须是 yaml 或 json，实际「${fence.lang ?? '(无)'}」`))
    return
  }
  if (extras.length > 0) {
    errors.push(
      at(extras[0]!, ':::form 内只允许恰好一个 yaml/json 代码块，不允许其他内容（说明文字写在容器外）'),
    )
    return
  }

  const result = collectFormErrors(fence.value ?? '', lang === 'json' ? 'json' : 'yaml')
  errors.push(...result.errors.map((e) => at(fence, `:::form ${e}`)))
  warnings.push(...result.warnings.map((w) => at(fence, `:::form ${w}`)))
  if (result.spec === null) return

  node.data!.hProperties!['spec'] = JSON.stringify(result.spec)
  node.data!.hProperties!['kinds'] = result.kinds.join(',')
  node.children = []
}
