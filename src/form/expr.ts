import { compileAstExpr, JS_RESERVED_WORDS } from './expr-eval'

/**
 * 受限单一 JS 表达式层（v1 契约）——CLI 校验与浏览器求值的单一真相源。
 *
 * 实现采用纯 AST 解析与求值（`./expr-eval`，零 `eval` / `new Function`），确保在
 * Lark 移动端预览等禁止 `'unsafe-eval'` 的严格 CSP 沙箱里与桌面端表现一致。
 *
 * 校验目标是**事故**——typo、枚举映射缺档位、误用 API——同时通过白名单全局与
 * 禁用原型链属性（constructor/prototype/__proto__）避免意外越界。
 */

/**
 * v1 字符白名单（不含分号 → 只能是单一表达式）。JS 正则 \w/\d 天然 ASCII。
 */
export const EXPR_CHARSET_SOURCE = String.raw`^[\w\s\d+\-*/().{}\[\]:,'\"<>=!?&|^~%]+$`
export const EXPR_CHARSET_RE = new RegExp(EXPR_CHARSET_SOURCE)

/** 拒绝的独立关键词（大小写敏感；小写 function 不在其列，回调合法） */
export const FORBIDDEN_KEYWORDS = [
  'import', 'require', 'eval', 'Function', 'fetch', 'document', 'window',
  'global', 'globalThis', 'process', 'constructor', 'prototype', '__proto__', 'this',
] as const

const FORBIDDEN_RE = new RegExp(String.raw`\b(${FORBIDDEN_KEYWORDS.join('|')})\b`)

/** 白名单外的首个字符及其位置；合法则 null。 */
export function charsetViolation(expr: string): { char: string; index: number } | null {
  if (EXPR_CHARSET_RE.test(expr)) return null
  for (let i = 0; i < expr.length; i++) {
    if (!EXPR_CHARSET_RE.test(expr[i]!)) return { char: expr[i]!, index: i }
  }
  return null
}

/** 首个禁止关键词及其位置（词边界匹配）；无则 null。 */
export function forbiddenKeyword(expr: string): { keyword: string; index: number } | null {
  const m = FORBIDDEN_RE.exec(expr)
  return m ? { keyword: m[1]!, index: m.index } : null
}

const NAME_RE = /^[A-Za-z_][A-Za-z0-9_]*$/
/** 禁词之外还会遮蔽表达式内建消费面的标识符（Math 查表、NaN/Infinity 判定等） */
const NAME_BLOCKLIST = new Set<string>([
  ...FORBIDDEN_KEYWORDS, 'Math', 'NaN', 'Infinity', 'undefined', 'arguments',
  'true', 'false', 'null',
])

/** 字段名不合法时返回错误文案；合法返回 null。 */
export function fieldNameError(name: string): string | null {
  if (!NAME_RE.test(name)) {
    return `「${name}」不是合法的 JS 标识符（须匹配 ^[A-Za-z_][A-Za-z0-9_]*$）`
  }
  if (NAME_BLOCKLIST.has(name)) {
    return `「${name}」与禁止关键词或内建全局冲突，换一个名字`
  }
  if (JS_RESERVED_WORDS.has(name)) {
    return `「${name}」是 JS 保留字，不能作为字段名`
  }
  return null
}

export type CompiledExpr = (...values: unknown[]) => unknown

/** 编译为求值函数（零 eval/new Function；仅注入声明字段与安全内建全局 → 未声明变量 ReferenceError）。语法错抛 SyntaxError。 */
export function compileExpr(names: readonly string[], expr: string): CompiledExpr {
  return compileAstExpr(names, expr)
}

export type EvalOutcome =
  | { kind: 'ok'; value: number }
  | { kind: 'nan' }
  | { kind: 'infinite' }
  | { kind: 'not-number'; value: string }
  | { kind: 'error'; message: string }

export function evaluateExpr(fn: CompiledExpr, values: readonly unknown[]): EvalOutcome {
  let result: unknown
  try {
    result = fn(...values)
  } catch (e) {
    return { kind: 'error', message: e instanceof Error ? e.message : String(e) }
  }
  if (typeof result !== 'number') return { kind: 'not-number', value: String(result) }
  if (Number.isNaN(result)) return { kind: 'nan' }
  if (!Number.isFinite(result)) return { kind: 'infinite' }
  return { kind: 'ok', value: result }
}

/** 非 ok 结果的人话文案（CLI 报错与浏览器输出卡片共用）。 */
export function outcomeMessage(o: Exclude<EvalOutcome, { kind: 'ok' }>): string {
  switch (o.kind) {
    case 'nan':
      return '当前参数组合缺少定义（多半是枚举映射缺档位，或把枚举值当数字/布尔用了）'
    case 'infinite':
      return '结果溢出（非有限数）'
    case 'not-number':
      return `结果不是数字（得到 ${o.value}）`
    case 'error':
      return `计算失败: ${o.message}`
  }
}

/** 输出值展示格式（zh-CN 千分位 + 精度上限）。 */
export function formatOutputValue(value: number, precision = 2): string {
  return new Intl.NumberFormat('zh-CN', { maximumFractionDigits: precision }).format(value)
}
