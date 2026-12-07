/**
 * 零 eval / 零 new Function 的受限单一 JS 表达式解析器与求值器。
 *
 * 替代 `new Function(...)`，消除 IM 移动端预览（如 Lark 移动端 WebView）等
 * 禁用 `'unsafe-eval'` 的严格 CSP 沙箱下的 EvalError 崩溃。
 *
 * 支持 fox-js-expression-v1 全集：字面量、数组/对象字面量（含展开与计算属性）、
 * 算术/位/比较/逻辑/空值合并/三元/幂运算、成员与下标访问、可选链 `?.`、
 * 函数调用、箭头函数与 `function(...) { return ... }` 回调/IIFE（含默认参数与剩余参数）、
 * 以及纯计算内建全局（Math/Number/String/Boolean/Array/Object/JSON 等）。
 */

/** ECMAScript 严格模式保留字（不含字面量 true/false/null 与非保留词）。 */
export const JS_RESERVED_WORDS = new Set<string>([
  'await', 'break', 'case', 'catch', 'class', 'const', 'continue', 'debugger',
  'default', 'delete', 'do', 'else', 'enum', 'export', 'extends', 'finally',
  'for', 'function', 'if', 'import', 'in', 'instanceof', 'new', 'return',
  'super', 'switch', 'this', 'throw', 'try', 'typeof', 'var', 'void',
  'while', 'with', 'yield',
  // 严格模式未来保留字
  'implements', 'interface', 'let', 'package', 'private', 'protected', 'public', 'static',
])

const RESERVED_IDENTIFIERS = new Set<string>([
  ...JS_RESERVED_WORDS,
  'true', 'false', 'null',
])

const BLOCKED_PROPS = new Set<string>(['constructor', 'prototype', '__proto__'])

const SAFE_GLOBALS: Record<string, unknown> = Object.assign(Object.create(null) as Record<string, unknown>, {
  Math,
  Number,
  String,
  Boolean,
  Array,
  Object,
  JSON,
  NaN,
  Infinity,
  undefined,
  isNaN,
  isFinite,
  parseInt,
  parseFloat,
})

const MAX_CALL_DEPTH = 64

/* ---------- 1. Lexer ---------- */

type Token =
  | { kind: 'num'; value: number; pos: number }
  | { kind: 'str'; value: string; pos: number }
  | { kind: 'id'; value: string; pos: number }
  | { kind: 'op'; value: string; pos: number }
  | { kind: 'eof'; pos: number }

const THREE_CHAR_OPS = new Set(['===', '!==', '>>>', '...'])
const TWO_CHAR_OPS = new Set(['**', '<=', '>=', '==', '!=', '&&', '||', '??', '<<', '>>', '=>'])
const ONE_CHAR_OPS = new Set([
  '+', '-', '*', '/', '%', '<', '>', '&', '|', '^', '~', '!', '?', ':', ',', '.', '(', ')', '[', ']', '{', '}', '=',
])

function isIdStart(ch: string): boolean {
  const c = ch.charCodeAt(0)
  return (c >= 65 && c <= 90) || (c >= 97 && c <= 122) || c === 95 || c === 36
}

function isIdPart(ch: string): boolean {
  const c = ch.charCodeAt(0)
  return isIdStart(ch) || (c >= 48 && c <= 57)
}

function isDigit(ch: string | undefined): boolean {
  if (ch === undefined) return false
  const c = ch.charCodeAt(0)
  return c >= 48 && c <= 57
}

function isHex(ch: string | undefined): boolean {
  if (ch === undefined) return false
  const c = ch.charCodeAt(0)
  return (c >= 48 && c <= 57) || (c >= 65 && c <= 70) || (c >= 97 && c <= 102)
}

function readNumber(src: string, start: number): { value: number; next: number } {
  let i = start
  const len = src.length

  if (src[i] === '0' && i + 1 < len && /[xXbBoO]/.test(src[i + 1]!)) {
    const prefix = src[i + 1]!.toLowerCase()
    const valid = prefix === 'x' ? isHex : prefix === 'b' ? (c?: string) => c === '0' || c === '1' : (c?: string) => c !== undefined && c >= '0' && c <= '7'
    i += 2
    const digitsStart = i
    let prevUnderscore = false
    while (i < len && (valid(src[i]) || src[i] === '_')) {
      if (src[i] === '_') {
        if (i === digitsStart || prevUnderscore) throw new SyntaxError(`非法数字分隔符 @${i}`)
        prevUnderscore = true
      } else {
        prevUnderscore = false
      }
      i++
    }
    if (i === digitsStart || prevUnderscore) throw new SyntaxError(`非法数字字面量 @${start}`)
    if (i < len && isIdStart(src[i]!)) throw new SyntaxError(`数字后紧跟非法标识符 @${i}`)
    return { value: Number(src.slice(start, i).replaceAll('_', '')), next: i }
  }

  const readDigits = (allowLeadingZero: boolean): number => {
    const s = i
    let prevUnderscore = false
    while (i < len && (isDigit(src[i]) || src[i] === '_')) {
      if (src[i] === '_') {
        if (i === s || prevUnderscore) throw new SyntaxError(`非法数字分隔符 @${i}`)
        prevUnderscore = true
      } else {
        prevUnderscore = false
      }
      i++
    }
    if (prevUnderscore) throw new SyntaxError(`非法数字分隔符 @${i - 1}`)
    if (!allowLeadingZero && i - s > 1 && src[s] === '0') {
      throw new SyntaxError(`严格模式禁止前导零数字 @${s}`)
    }
    return i - s
  }

  if (src[i] === '.') {
    i++
    if (readDigits(true) === 0) throw new SyntaxError(`非法小数 @${start}`)
  } else {
    readDigits(false)
    if (i < len && src[i] === '.') {
      i++
      readDigits(true)
    }
  }

  if (i < len && (src[i] === 'e' || src[i] === 'E')) {
    i++
    if (i < len && (src[i] === '+' || src[i] === '-')) i++
    if (readDigits(true) === 0) throw new SyntaxError(`非法指数部分 @${start}`)
  }

  if (i < len && (isIdStart(src[i]!) || src[i] === '.')) {
    throw new SyntaxError(`非法数字字面量 @${start}`)
  }
  const value = Number(src.slice(start, i).replaceAll('_', ''))
  if (Number.isNaN(value)) throw new SyntaxError(`非法数字字面量 @${start}`)
  return { value, next: i }
}

function readString(src: string, start: number): { value: string; next: number } {
  const quote = src[start]!
  let i = start + 1
  const len = src.length
  let out = ''
  while (i < len) {
    const ch = src[i]!
    if (ch === quote) return { value: out, next: i + 1 }
    if (ch === '\n' || ch === '\r') throw new SyntaxError(`未闭合的字符串 @${start}`)
    if (ch === '\\') {
      i++
      if (i >= len) throw new SyntaxError(`未闭合的字符串 @${start}`)
      const esc = src[i]!
      switch (esc) {
        case 'n': out += '\n'; i++; break
        case 'r': out += '\r'; i++; break
        case 't': out += '\t'; i++; break
        case 'b': out += '\b'; i++; break
        case 'f': out += '\f'; i++; break
        case 'v': out += '\v'; i++; break
        case '\\': out += '\\'; i++; break
        case "'": out += "'"; i++; break
        case '"': out += '"'; i++; break
        case '\n': i++; break
        case '\r': i += src[i + 1] === '\n' ? 2 : 1; break
        case '0':
          if (isDigit(src[i + 1])) throw new SyntaxError(`严格模式禁止八进制转义 @${i}`)
          out += '\0'
          i++
          break
        case 'x': {
          const hex = src.slice(i + 1, i + 3)
          if (!/^[0-9a-fA-F]{2}$/.test(hex)) throw new SyntaxError(`非法十六进制转义 @${i}`)
          out += String.fromCharCode(Number.parseInt(hex, 16))
          i += 3
          break
        }
        case 'u': {
          if (src[i + 1] === '{') {
            const close = src.indexOf('}', i + 2)
            if (close === -1) throw new SyntaxError(`未闭合的 Unicode 转义 @${i}`)
            const hex = src.slice(i + 2, close)
            if (!/^[0-9a-fA-F]+$/.test(hex)) throw new SyntaxError(`非法 Unicode 转义 @${i}`)
            const cp = Number.parseInt(hex, 16)
            if (cp > 0x10ffff) throw new SyntaxError(`Unicode 码位越界 @${i}`)
            out += String.fromCodePoint(cp)
            i = close + 1
          } else {
            const hex = src.slice(i + 1, i + 5)
            if (!/^[0-9a-fA-F]{4}$/.test(hex)) throw new SyntaxError(`非法 Unicode 转义 @${i}`)
            out += String.fromCharCode(Number.parseInt(hex, 16))
            i += 5
          }
          break
        }
        default:
          if (esc >= '1' && esc <= '9') throw new SyntaxError(`严格模式禁止八进制转义 @${i}`)
          out += esc
          i++
      }
    } else {
      out += ch
      i++
    }
  }
  throw new SyntaxError(`未闭合的字符串 @${start}`)
}

function tokenize(src: string): Token[] {
  const tokens: Token[] = []
  let i = 0
  const len = src.length
  while (i < len) {
    const ch = src[i]!
    if (ch === ' ' || ch === '\t' || ch === '\n' || ch === '\r' || ch === '\f' || ch === '\v') {
      i++
      continue
    }
    if (ch === '/' && src[i + 1] === '/') {
      i += 2
      while (i < len && src[i] !== '\n' && src[i] !== '\r') i++
      continue
    }
    if (ch === '/' && src[i + 1] === '*') {
      const close = src.indexOf('*/', i + 2)
      if (close === -1) throw new SyntaxError(`未闭合的块注释 @${i}`)
      i = close + 2
      continue
    }
    if (isDigit(ch) || (ch === '.' && isDigit(src[i + 1]))) {
      const { value, next } = readNumber(src, i)
      tokens.push({ kind: 'num', value, pos: i })
      i = next
      continue
    }
    if (ch === "'" || ch === '"') {
      const { value, next } = readString(src, i)
      tokens.push({ kind: 'str', value, pos: i })
      i = next
      continue
    }
    if (isIdStart(ch)) {
      const start = i
      i++
      while (i < len && isIdPart(src[i]!)) i++
      tokens.push({ kind: 'id', value: src.slice(start, i), pos: start })
      continue
    }
    // `?.` 仅在后不接数字时是可选链（`a?.5:1` 是三元 + 小数 .5）
    if (ch === '?' && src[i + 1] === '.' && !isDigit(src[i + 2])) {
      tokens.push({ kind: 'op', value: '?.', pos: i })
      i += 2
      continue
    }
    const tri = src.slice(i, i + 3)
    if (THREE_CHAR_OPS.has(tri)) {
      tokens.push({ kind: 'op', value: tri, pos: i })
      i += 3
      continue
    }
    const bi = src.slice(i, i + 2)
    if (TWO_CHAR_OPS.has(bi)) {
      tokens.push({ kind: 'op', value: bi, pos: i })
      i += 2
      continue
    }
    if (ONE_CHAR_OPS.has(ch)) {
      tokens.push({ kind: 'op', value: ch, pos: i })
      i++
      continue
    }
    throw new SyntaxError(`非法字符 ${JSON.stringify(ch)} @${i}`)
  }
  tokens.push({ kind: 'eof', pos: len })
  return tokens
}

/* ---------- 2. AST & Recursive-Descent Parser ---------- */

type SpreadItem = { spread: ExprNode }
type ArgItem = ExprNode | SpreadItem

type ObjProp =
  | { kind: 'prop'; key: ExprNode | string; computed: boolean; value: ExprNode }
  | { kind: 'spread'; arg: ExprNode }

type ChainOp =
  | { kind: 'member'; prop: string; optional: boolean }
  | { kind: 'computed'; expr: ExprNode; optional: boolean }
  | { kind: 'call'; args: ArgItem[]; optional: boolean }

interface ParamNode {
  name: string
  rest: boolean
  defaultValue: ExprNode | null
}

type ExprNode =
  | { type: 'Literal'; value: number | string | boolean | null }
  | { type: 'Identifier'; name: string }
  | { type: 'Paren'; expr: ExprNode }
  | { type: 'Array'; elements: (ArgItem | null)[] }
  | { type: 'Object'; props: ObjProp[] }
  | { type: 'Unary'; op: '+' | '-' | '!' | '~' | 'typeof' | 'void'; arg: ExprNode }
  | { type: 'Binary'; op: string; left: ExprNode; right: ExprNode }
  | { type: 'Logical'; op: '&&' | '||' | '??'; left: ExprNode; right: ExprNode }
  | { type: 'Conditional'; test: ExprNode; consequent: ExprNode; alternate: ExprNode }
  | { type: 'Sequence'; expressions: ExprNode[] }
  | { type: 'Chain'; base: ExprNode; ops: ChainOp[] }
  | { type: 'Function'; name: string | null; params: ParamNode[]; body: ExprNode }

class Parser {
  private readonly tokens: Token[]
  private pos = 0

  constructor(tokens: Token[]) {
    this.tokens = tokens
  }

  private peek(offset = 0): Token {
    return this.tokens[this.pos + offset] ?? this.tokens[this.tokens.length - 1]!
  }

  private next(): Token {
    const t = this.peek()
    if (t.kind !== 'eof') this.pos++
    return t
  }

  private isOp(val: string, offset = 0): boolean {
    const t = this.peek(offset)
    return t.kind === 'op' && t.value === val
  }

  private isId(val: string, offset = 0): boolean {
    const t = this.peek(offset)
    return t.kind === 'id' && t.value === val
  }

  private expectOp(val: string): void {
    const t = this.next()
    if (t.kind !== 'op' || t.value !== val) {
      throw new SyntaxError(`期望「${val}」，实际 ${this.describe(t)} @${t.pos}`)
    }
  }

  private describe(t: Token): string {
    if (t.kind === 'eof') return 'EOF'
    return JSON.stringify(String(t.value))
  }

  private assertBindingName(name: string, pos: number): void {
    if (RESERVED_IDENTIFIERS.has(name) || name === 'eval' || name === 'arguments') {
      throw new SyntaxError(`「${name}」不能作为严格模式形参名 @${pos}`)
    }
  }

  parseRoot(): ExprNode {
    const expr = this.parseSequence()
    const tail = this.peek()
    if (tail.kind !== 'eof') {
      throw new SyntaxError(`意外的符号 ${this.describe(tail)} @${tail.pos}`)
    }
    return expr
  }

  private parseSequence(): ExprNode {
    const first = this.parseAssignment()
    if (!this.isOp(',')) return first
    const expressions = [first]
    while (this.isOp(',')) {
      this.next()
      expressions.push(this.parseAssignment())
    }
    return { type: 'Sequence', expressions }
  }

  private parseAssignment(): ExprNode {
    // 单形参箭头函数：x => expr
    const t0 = this.peek(0)
    if (t0.kind === 'id' && this.isOp('=>', 1)) {
      this.assertBindingName(t0.value, t0.pos)
      this.next()
      this.next()
      const body = this.parseFunctionBody(true)
      return { type: 'Function', name: null, params: [{ name: t0.value, rest: false, defaultValue: null }], body }
    }
    // 括号形参箭头函数：(a, b = 1, ...rest) => expr
    if (this.isOp('(')) {
      const arrow = this.tryParseParenArrow()
      if (arrow !== null) return arrow
    }
    return this.parseConditional()
  }

  private tryParseParenArrow(): ExprNode | null {
    const saved = this.pos
    this.next() // '('
    const params: ParamNode[] = []
    const seen = new Set<string>()
    let ok = true
    if (!this.isOp(')')) {
      while (true) {
        let rest = false
        if (this.isOp('...')) {
          rest = true
          this.next()
        }
        const nameTok = this.peek()
        if (nameTok.kind !== 'id') {
          ok = false
          break
        }
        if (RESERVED_IDENTIFIERS.has(nameTok.value) || nameTok.value === 'eval' || nameTok.value === 'arguments') {
          ok = false
          break
        }
        if (seen.has(nameTok.value)) {
          ok = false
          break
        }
        seen.add(nameTok.value)
        this.next()
        let defaultValue: ExprNode | null = null
        if (this.isOp('=')) {
          if (rest) {
            ok = false
            break
          }
          this.next()
          try {
            defaultValue = this.parseAssignment()
          } catch {
            ok = false
            break
          }
        }
        params.push({ name: nameTok.value, rest, defaultValue })
        if (this.isOp(',')) {
          if (rest) {
            ok = false
            break
          }
          this.next()
          if (this.isOp(')')) break
        } else {
          break
        }
      }
    }
    if (ok && this.isOp(')') && this.isOp('=>', 1)) {
      this.next() // ')'
      this.next() // '=>'
      const body = this.parseFunctionBody(true)
      return { type: 'Function', name: null, params, body }
    }
    this.pos = saved
    return null
  }

  private parseFunctionBody(allowExpr: boolean): ExprNode {
    if (this.isOp('{')) {
      this.next()
      if (!this.isId('return')) {
        const t = this.peek()
        throw new SyntaxError(`v1 函数体只支持单一 return 表达式，实际 ${this.describe(t)} @${t.pos}`)
      }
      this.next()
      const expr = this.parseSequence()
      this.expectOp('}')
      return expr
    }
    if (!allowExpr) {
      const t = this.peek()
      throw new SyntaxError(`期望「{」，实际 ${this.describe(t)} @${t.pos}`)
    }
    return this.parseAssignment()
  }

  private parseConditional(): ExprNode {
    const test = this.parseLogical()
    if (!this.isOp('?')) return test
    this.next()
    const consequent = this.parseAssignment()
    this.expectOp(':')
    const alternate = this.parseAssignment()
    return { type: 'Conditional', test, consequent, alternate }
  }

  private parseLogical(): ExprNode {
    let left = this.parseBitwiseOr()
    if (this.isOp('??')) {
      while (this.isOp('??')) {
        this.next()
        const right = this.parseBitwiseOr()
        left = { type: 'Logical', op: '??', left, right }
      }
      if (this.isOp('&&') || this.isOp('||')) {
        throw new SyntaxError(`「??」与「&&/||」混用必须加括号 @${this.peek().pos}`)
      }
      return left
    }
    if (this.isOp('&&') || this.isOp('||')) {
      while (this.isOp('&&')) {
        this.next()
        left = { type: 'Logical', op: '&&', left, right: this.parseBitwiseOr() }
      }
      while (this.isOp('||')) {
        this.next()
        let right = this.parseBitwiseOr()
        while (this.isOp('&&')) {
          this.next()
          right = { type: 'Logical', op: '&&', left: right, right: this.parseBitwiseOr() }
        }
        left = { type: 'Logical', op: '||', left, right }
      }
      if (this.isOp('??')) {
        throw new SyntaxError(`「??」与「&&/||」混用必须加括号 @${this.peek().pos}`)
      }
    }
    return left
  }

  private parseBitwiseOr(): ExprNode {
    let left = this.parseBitwiseXor()
    while (this.isOp('|')) {
      this.next()
      left = { type: 'Binary', op: '|', left, right: this.parseBitwiseXor() }
    }
    return left
  }

  private parseBitwiseXor(): ExprNode {
    let left = this.parseBitwiseAnd()
    while (this.isOp('^')) {
      this.next()
      left = { type: 'Binary', op: '^', left, right: this.parseBitwiseAnd() }
    }
    return left
  }

  private parseBitwiseAnd(): ExprNode {
    let left = this.parseEquality()
    while (this.isOp('&')) {
      this.next()
      left = { type: 'Binary', op: '&', left, right: this.parseEquality() }
    }
    return left
  }

  private parseEquality(): ExprNode {
    let left = this.parseRelational()
    while (this.isOp('==') || this.isOp('!=') || this.isOp('===') || this.isOp('!==')) {
      const op = (this.next() as { kind: 'op'; value: string }).value
      left = { type: 'Binary', op, left, right: this.parseRelational() }
    }
    return left
  }

  private parseRelational(): ExprNode {
    let left = this.parseShift()
    while (
      this.isOp('<') ||
      this.isOp('<=') ||
      this.isOp('>') ||
      this.isOp('>=') ||
      this.isId('in') ||
      this.isId('instanceof')
    ) {
      const tok = this.next()
      const op = tok.kind === 'op' || tok.kind === 'id' ? tok.value : ''
      left = { type: 'Binary', op, left, right: this.parseShift() }
    }
    return left
  }

  private parseShift(): ExprNode {
    let left = this.parseAdditive()
    while (this.isOp('<<') || this.isOp('>>') || this.isOp('>>>')) {
      const op = (this.next() as { kind: 'op'; value: string }).value
      left = { type: 'Binary', op, left, right: this.parseAdditive() }
    }
    return left
  }

  private parseAdditive(): ExprNode {
    let left = this.parseMultiplicative()
    while (this.isOp('+') || this.isOp('-')) {
      const op = (this.next() as { kind: 'op'; value: string }).value
      left = { type: 'Binary', op, left, right: this.parseMultiplicative() }
    }
    return left
  }

  private parseMultiplicative(): ExprNode {
    let left = this.parseExponentiation()
    while (this.isOp('*') || this.isOp('/') || this.isOp('%')) {
      const op = (this.next() as { kind: 'op'; value: string }).value
      left = { type: 'Binary', op, left, right: this.parseExponentiation() }
    }
    return left
  }

  private parseExponentiation(): ExprNode {
    const left = this.parseUnary()
    if (this.isOp('**')) {
      if (left.type === 'Unary') {
        throw new SyntaxError(`一元运算符直接作用于「**」左操作数时必须加括号 @${this.peek().pos}`)
      }
      this.next()
      const right = this.parseExponentiation()
      return { type: 'Binary', op: '**', left, right }
    }
    return left
  }

  private parseUnary(): ExprNode {
    if (this.isOp('+') || this.isOp('-') || this.isOp('!') || this.isOp('~')) {
      const op = (this.next() as { kind: 'op'; value: '+' | '-' | '!' | '~' }).value
      return { type: 'Unary', op, arg: this.parseUnary() }
    }
    if (this.isId('typeof') || this.isId('void')) {
      const op = (this.next() as { kind: 'id'; value: 'typeof' | 'void' }).value
      return { type: 'Unary', op, arg: this.parseUnary() }
    }
    return this.parseMemberOrCall()
  }

  private parseMemberOrCall(): ExprNode {
    const base = this.parsePrimary()
    const ops: ChainOp[] = []
    while (true) {
      if (this.isOp('.')) {
        this.next()
        const prop = this.next()
        if (prop.kind !== 'id') throw new SyntaxError(`期望属性名，实际 ${this.describe(prop)} @${prop.pos}`)
        ops.push({ kind: 'member', prop: prop.value, optional: false })
      } else if (this.isOp('?.')) {
        this.next()
        if (this.isOp('[')) {
          this.next()
          const expr = this.parseSequence()
          this.expectOp(']')
          ops.push({ kind: 'computed', expr, optional: true })
        } else if (this.isOp('(')) {
          ops.push({ kind: 'call', args: this.parseCallArgs(), optional: true })
        } else {
          const prop = this.next()
          if (prop.kind !== 'id') throw new SyntaxError(`期望属性名，实际 ${this.describe(prop)} @${prop.pos}`)
          ops.push({ kind: 'member', prop: prop.value, optional: true })
        }
      } else if (this.isOp('[')) {
        this.next()
        const expr = this.parseSequence()
        this.expectOp(']')
        ops.push({ kind: 'computed', expr, optional: false })
      } else if (this.isOp('(')) {
        ops.push({ kind: 'call', args: this.parseCallArgs(), optional: false })
      } else {
        break
      }
    }
    return ops.length === 0 ? base : { type: 'Chain', base, ops }
  }

  private parseCallArgs(): ArgItem[] {
    this.expectOp('(')
    const args: ArgItem[] = []
    if (!this.isOp(')')) {
      while (true) {
        if (this.isOp('...')) {
          this.next()
          args.push({ spread: this.parseAssignment() })
        } else {
          args.push(this.parseAssignment())
        }
        if (this.isOp(',')) {
          this.next()
          if (this.isOp(')')) break
        } else {
          break
        }
      }
    }
    this.expectOp(')')
    return args
  }

  private parsePrimary(): ExprNode {
    const t = this.peek()
    if (t.kind === 'num' || t.kind === 'str') {
      this.next()
      return { type: 'Literal', value: t.value }
    }
    if (t.kind === 'id') {
      if (t.value === 'true') { this.next(); return { type: 'Literal', value: true } }
      if (t.value === 'false') { this.next(); return { type: 'Literal', value: false } }
      if (t.value === 'null') { this.next(); return { type: 'Literal', value: null } }
      if (t.value === 'function') return this.parseFunctionExpr()
      if (JS_RESERVED_WORDS.has(t.value)) {
        throw new SyntaxError(`意外的保留字「${t.value}」@${t.pos}`)
      }
      this.next()
      return { type: 'Identifier', name: t.value }
    }
    if (this.isOp('(')) {
      this.next()
      const expr = this.parseSequence()
      this.expectOp(')')
      return { type: 'Paren', expr }
    }
    if (this.isOp('[')) return this.parseArray()
    if (this.isOp('{')) return this.parseObject()
    throw new SyntaxError(`意外的符号 ${this.describe(t)} @${t.pos}`)
  }

  private parseFunctionExpr(): ExprNode {
    this.next() // 'function'
    let name: string | null = null
    const nextTok = this.peek()
    if (nextTok.kind === 'id') {
      this.assertBindingName(nextTok.value, nextTok.pos)
      name = nextTok.value
      this.next()
    }
    this.expectOp('(')
    const params: ParamNode[] = []
    const seen = new Set<string>()
    if (!this.isOp(')')) {
      while (true) {
        let rest = false
        if (this.isOp('...')) {
          rest = true
          this.next()
        }
        const p = this.next()
        if (p.kind !== 'id') throw new SyntaxError(`期望形参名，实际 ${this.describe(p)} @${p.pos}`)
        this.assertBindingName(p.value, p.pos)
        if (seen.has(p.value)) throw new SyntaxError(`重复的形参名「${p.value}」@${p.pos}`)
        seen.add(p.value)
        let defaultValue: ExprNode | null = null
        if (this.isOp('=')) {
          if (rest) throw new SyntaxError(`剩余参数不能有默认值 @${p.pos}`)
          this.next()
          defaultValue = this.parseAssignment()
        }
        params.push({ name: p.value, rest, defaultValue })
        if (this.isOp(',')) {
          if (rest) throw new SyntaxError(`剩余参数必须是最后一个形参 @${p.pos}`)
          this.next()
          if (this.isOp(')')) break
        } else {
          break
        }
      }
    }
    this.expectOp(')')
    const body = this.parseFunctionBody(false)
    return { type: 'Function', name, params, body }
  }

  private parseArray(): ExprNode {
    this.expectOp('[')
    const elements: (ArgItem | null)[] = []
    while (!this.isOp(']')) {
      if (this.isOp(',')) {
        this.next()
        elements.push(null)
        continue
      }
      if (this.isOp('...')) {
        this.next()
        elements.push({ spread: this.parseAssignment() })
      } else {
        elements.push(this.parseAssignment())
      }
      if (this.isOp(',')) {
        this.next()
      } else {
        break
      }
    }
    this.expectOp(']')
    return { type: 'Array', elements }
  }

  private parseObject(): ExprNode {
    this.expectOp('{')
    const props: ObjProp[] = []
    while (!this.isOp('}')) {
      if (this.isOp('...')) {
        this.next()
        props.push({ kind: 'spread', arg: this.parseAssignment() })
      } else if (this.isOp('[')) {
        this.next()
        const key = this.parseAssignment()
        this.expectOp(']')
        this.expectOp(':')
        props.push({ kind: 'prop', key, computed: true, value: this.parseAssignment() })
      } else {
        const keyTok = this.next()
        if (keyTok.kind === 'str' || keyTok.kind === 'num') {
          this.expectOp(':')
          props.push({ kind: 'prop', key: String(keyTok.value), computed: false, value: this.parseAssignment() })
        } else if (keyTok.kind === 'id') {
          if (this.isOp(':')) {
            this.next()
            props.push({ kind: 'prop', key: keyTok.value, computed: false, value: this.parseAssignment() })
          } else {
            if (RESERVED_IDENTIFIERS.has(keyTok.value)) {
              throw new SyntaxError(`对象简写属性不能是保留字「${keyTok.value}」@${keyTok.pos}`)
            }
            props.push({
              kind: 'prop',
              key: keyTok.value,
              computed: false,
              value: { type: 'Identifier', name: keyTok.value },
            })
          }
        } else {
          throw new SyntaxError(`期望对象属性名，实际 ${this.describe(keyTok)} @${keyTok.pos}`)
        }
      }
      if (this.isOp(',')) {
        this.next()
      } else {
        break
      }
    }
    this.expectOp('}')
    return { type: 'Object', props }
  }
}

/* ---------- 3. Evaluator ---------- */

interface Scope {
  bindings: Map<string, unknown>
  parent: Scope | null
}

function lookupScope(scope: Scope | null, name: string): { found: boolean; value: unknown } {
  let cur = scope
  while (cur !== null) {
    if (cur.bindings.has(name)) return { found: true, value: cur.bindings.get(name) }
    cur = cur.parent
  }
  if (name in SAFE_GLOBALS) return { found: true, value: SAFE_GLOBALS[name] }
  return { found: false, value: undefined }
}

function isSpread(item: ArgItem): item is SpreadItem {
  return 'spread' in item
}

function spreadInto(target: unknown[], val: unknown): void {
  if (val === null || val === undefined || typeof (val as Iterable<unknown>)[Symbol.iterator] !== 'function') {
    throw new TypeError('展开目标不可迭代')
  }
  for (const item of val as Iterable<unknown>) target.push(item)
}

interface EvalCtx {
  depth: number
}

function evalNode(node: ExprNode, scope: Scope, ctx: EvalCtx): unknown {
  switch (node.type) {
    case 'Literal':
      return node.value
    case 'Paren':
      return evalNode(node.expr, scope, ctx)
    case 'Identifier': {
      const hit = lookupScope(scope, node.name)
      if (!hit.found) throw new ReferenceError(`${node.name} is not defined`)
      return hit.value
    }
    case 'Sequence': {
      let result: unknown
      for (const e of node.expressions) result = evalNode(e, scope, ctx)
      return result
    }
    case 'Array': {
      const out: unknown[] = []
      for (const el of node.elements) {
        if (el === null) out.length += 1
        else if (isSpread(el)) spreadInto(out, evalNode(el.spread, scope, ctx))
        else out.push(evalNode(el, scope, ctx))
      }
      return out
    }
    case 'Object': {
      const obj: Record<string, unknown> = {}
      for (const prop of node.props) {
        if (prop.kind === 'spread') {
          const src = evalNode(prop.arg, scope, ctx)
          if (src !== null && src !== undefined && typeof src === 'object') {
            for (const [k, v] of Object.entries(src as Record<string, unknown>)) {
              if (BLOCKED_PROPS.has(k)) throw new TypeError(`禁止写入属性「${k}」`)
              Object.defineProperty(obj, k, { value: v, enumerable: true, writable: true, configurable: true })
            }
          }
        } else {
          const key = prop.computed ? String(evalNode(prop.key as ExprNode, scope, ctx)) : (prop.key as string)
          if (BLOCKED_PROPS.has(key)) throw new TypeError(`禁止写入属性「${key}」`)
          const value = evalNode(prop.value, scope, ctx)
          Object.defineProperty(obj, key, { value, enumerable: true, writable: true, configurable: true })
        }
      }
      return obj
    }
    case 'Unary': {
      if (node.op === 'typeof') {
        if (node.arg.type === 'Identifier') {
          const hit = lookupScope(scope, node.arg.name)
          return hit.found ? typeof hit.value : 'undefined'
        }
        return typeof evalNode(node.arg, scope, ctx)
      }
      const v = evalNode(node.arg, scope, ctx)
      switch (node.op) {
        case '+': return +(v as number)
        case '-': return -(v as number)
        case '!': return !v
        case '~': return ~(v as number)
        case 'void': return undefined
      }
    }
    case 'Logical': {
      const left = evalNode(node.left, scope, ctx)
      if (node.op === '&&') return left ? evalNode(node.right, scope, ctx) : left
      if (node.op === '||') return left ? left : evalNode(node.right, scope, ctx)
      return left !== null && left !== undefined ? left : evalNode(node.right, scope, ctx)
    }
    case 'Conditional':
      return evalNode(node.test, scope, ctx)
        ? evalNode(node.consequent, scope, ctx)
        : evalNode(node.alternate, scope, ctx)
    case 'Binary': {
      const l = evalNode(node.left, scope, ctx) as any
      const r = evalNode(node.right, scope, ctx) as any
      switch (node.op) {
        case '+': return l + r
        case '-': return l - r
        case '*': return l * r
        case '/': return l / r
        case '%': return l % r
        case '**': return l ** r
        case '<<': return l << r
        case '>>': return l >> r
        case '>>>': return l >>> r
        case '<': return l < r
        case '<=': return l <= r
        case '>': return l > r
        case '>=': return l >= r
        case '==': return l == r
        case '!=': return l != r
        case '===': return l === r
        case '!==': return l !== r
        case '&': return l & r
        case '^': return l ^ r
        case '|': return l | r
        case 'in': {
          if (r === null || (typeof r !== 'object' && typeof r !== 'function')) {
            throw new TypeError(`Cannot use 'in' operator to search for '${String(l)}' in ${String(r)}`)
          }
          const k = String(l)
          if (BLOCKED_PROPS.has(k)) return false
          return k in r
        }
        case 'instanceof': {
          if (typeof r !== 'function') throw new TypeError("Right-hand side of 'instanceof' is not callable")
          return l instanceof r
        }
        default:
          throw new SyntaxError(`不支持的运算符「${node.op}」`)
      }
    }
    case 'Chain': {
      let current = evalNode(node.base, scope, ctx)
      let thisArg: unknown = undefined
      for (const op of node.ops) {
        if (op.optional && (current === null || current === undefined)) return undefined
        if (op.kind === 'member') {
          if (current === null || current === undefined) {
            throw new TypeError(`Cannot read properties of ${String(current)} (reading '${op.prop}')`)
          }
          if (BLOCKED_PROPS.has(op.prop)) throw new TypeError(`禁止访问属性「${op.prop}」`)
          thisArg = current
          current = (current as Record<string, unknown>)[op.prop]
        } else if (op.kind === 'computed') {
          if (current === null || current === undefined) {
            throw new TypeError(`Cannot read properties of ${String(current)}`)
          }
          const rawKey = evalNode(op.expr, scope, ctx)
          const propKey = typeof rawKey === 'symbol' ? rawKey : String(rawKey)
          if (typeof propKey === 'string' && BLOCKED_PROPS.has(propKey)) {
            throw new TypeError(`禁止访问属性「${propKey}」`)
          }
          thisArg = current
          current = (current as Record<PropertyKey, unknown>)[propKey]
        } else {
          if (typeof current !== 'function') throw new TypeError('调用目标不是函数')
          const args: unknown[] = []
          for (const a of op.args) {
            if (isSpread(a)) spreadInto(args, evalNode(a.spread, scope, ctx))
            else args.push(evalNode(a, scope, ctx))
          }
          if (++ctx.depth > MAX_CALL_DEPTH) {
            ctx.depth--
            throw new RangeError('表达式调用深度超限')
          }
          try {
            current = Reflect.apply(current as (...a: unknown[]) => unknown, thisArg, args)
          } finally {
            ctx.depth--
          }
          thisArg = undefined
        }
      }
      return current
    }
    case 'Function': {
      const fn = (...callArgs: unknown[]): unknown => {
        if (++ctx.depth > MAX_CALL_DEPTH) {
          ctx.depth--
          throw new RangeError('表达式调用深度超限')
        }
        try {
          const bindings = new Map<string, unknown>()
          const fnScope: Scope = { bindings, parent: scope }
          if (node.name !== null) bindings.set(node.name, fn)
          for (let i = 0; i < node.params.length; i++) {
            const p = node.params[i]!
            if (p.rest) {
              bindings.set(p.name, callArgs.slice(i))
            } else {
              const raw = i < callArgs.length ? callArgs[i] : undefined
              bindings.set(
                p.name,
                raw === undefined && p.defaultValue !== null ? evalNode(p.defaultValue, fnScope, ctx) : raw,
              )
            }
          }
          return evalNode(node.body, fnScope, ctx)
        } finally {
          ctx.depth--
        }
      }
      return fn
    }
  }
}

/** 将单一 JS 表达式编译为纯 AST 求值闭包（不调用 eval / new Function）。语法错抛 SyntaxError。 */
export function compileAstExpr(names: readonly string[], expr: string): (...values: unknown[]) => unknown {
  const ast = new Parser(tokenize(expr)).parseRoot()
  return (...values: unknown[]) => {
    const bindings = new Map<string, unknown>()
    for (let i = 0; i < names.length; i++) {
      bindings.set(names[i]!, values[i])
    }
    return evalNode(ast, { bindings, parent: null }, { depth: 0 })
  }
}
