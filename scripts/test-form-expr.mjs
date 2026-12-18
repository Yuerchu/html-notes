// 表单表达式单测 + 与 V8 原生求值的差分对拍 + V8 引擎级禁用 codeGeneration（模拟 Lark 移动端无 unsafe-eval CSP）测试。
// 由 scripts/release.mjs 调用，也可直接 `node scripts/test-form-expr.mjs` 运行。
import assert from 'node:assert/strict'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import vm from 'node:vm'
import { build } from 'esbuild'

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

// 把 src/form/map-form.ts + src/form/expr.ts 打包成内存 CJS 代码，方便在普通环境与禁 eval 的 vm.Context 两侧加载
const bundled = await build({
  stdin: {
    contents: `
      export * from './src/form/expr.ts'
      export * from './src/form/map-form.ts'
    `,
    resolveDir: rootDir,
    loader: 'ts',
  },
  bundle: true,
  format: 'cjs',
  platform: 'neutral',
  target: 'es2022',
  write: false,
  logLevel: 'warning',
})
const bundleCode = bundled.outputFiles[0].text

/** 在 V8 引擎级禁止字符串代码生成（等价 CSP 无 'unsafe-eval'）的独立 vm.Context 中加载模块 */
function loadInNoEvalContext() {
  const mod = { exports: {} }
  const ctx = vm.createContext(
    { module: mod, exports: mod.exports, Intl },
    { codeGeneration: { strings: false, wasm: false } },
  )
  // 先自证：该 context 确实会像 Lark 移动端 CSP 一样拒绝 new Function / eval
  assert.throws(
    () => vm.runInContext('new Function("x", "\\"use strict\\";")', ctx),
    /Code generation from strings disallowed/,
    'vm.Context 未能禁用 codeGeneration.strings，测试前提失效',
  )
  vm.runInContext(bundleCode, ctx, { filename: 'form-expr-bundle.cjs' })
  return mod.exports
}

const noEvalMod = loadInNoEvalContext()

/* ---------- 1. fieldNameError（在禁 eval 环境中直接跑） ---------- */
{
  const { fieldNameError } = noEvalMod
  // 真实事故中的字段名全部合法
  for (const ok of ['user_bal', 'model_key', 'cards', 'dpr', 'fixed', 'mode', 'duration', 'audio', 'qty', '_a1', 'a$b']) {
    if (ok === 'a$b') {
      assert.match(fieldNameError(ok), /不是合法的 JS 标识符/)
    } else {
      assert.equal(fieldNameError(ok), null, `合法字段名 ${ok} 不应报错`)
    }
  }
  for (const badId of ['', '1abc', 'a-b', 'a b', '中文']) {
    assert.match(fieldNameError(badId), /不是合法的 JS 标识符/, `非法标识符 ${badId}`)
  }
  for (const blocked of ['Math', 'NaN', 'Infinity', 'undefined', 'arguments', 'true', 'false', 'null', 'eval', 'Function', 'this', 'window', '__proto__']) {
    assert.match(fieldNameError(blocked), /禁止关键词或内建全局冲突/, `禁词/内建 ${blocked}`)
  }
  // 严格模式保留字：用宿主 V8 的 new Function 校验全集与 fieldNameError 一致
  const strictReserved = [
    'break', 'case', 'catch', 'class', 'const', 'continue', 'debugger', 'default',
    'delete', 'do', 'else', 'enum', 'export', 'extends', 'finally', 'for', 'function',
    'if', 'in', 'instanceof', 'new', 'return', 'super', 'switch', 'throw', 'try',
    'typeof', 'var', 'void', 'while', 'with', 'yield',
    'implements', 'interface', 'let', 'package', 'private', 'protected', 'public', 'static',
  ]
  for (const kw of strictReserved) {
    assert.throws(() => new Function(kw, '"use strict";'), `V8 应拒绝保留字 ${kw}`)
    assert.match(fieldNameError(kw), /是 JS 保留字/, `fieldNameError 应拒绝保留字 ${kw}`)
  }
  // await 在模块严格语义下也保留
  assert.match(fieldNameError('await'), /是 JS 保留字/)
}

/* ---------- 2. 表达式求值：在禁 eval 环境与 V8 原生 new Function 逐条差分对拍 ---------- */
{
  const { compileExpr, evaluateExpr } = noEvalMod
  const cases = [
    // 基础算术与优先级
    { names: ['a', 'b'], expr: 'a + b * 2 - (a / b) % 3', vals: [10, 4] },
    { names: ['a'], expr: '2 ** 3 ** 2 + (-a) ** 2 + 2 ** -3', vals: [3] },
    { names: ['a'], expr: '+a + -a + ~a + (!a ? 1 : 0) + (void a === undefined ? 5 : 0)', vals: [7] },
    { names: ['a', 'b'], expr: '(a << 2) + (b >> 1) + ((-8) >>> 1) + (a & b) + (a | b) + (a ^ b)', vals: [5, 3] },
    // 数字与字符串字面量
    { names: [], expr: '.5 + 5. + 1e2 + 1.5e-1 + 0x10 + 0b101 + 0o10 + 1_000', vals: [] },
    { names: [], expr: `('a\\'b' + "c\\"d\\n\\x41\\u0042\\u{43}").length`, vals: [] },
    // 比较与逻辑短路
    { names: ['x'], expr: 'x === 0 ? 0 : 100 / x', vals: [0] },
    { names: ['x'], expr: 'x === 0 ? 0 : 100 / x', vals: [4] },
    { names: ['a'], expr: 'a?.5:1', vals: [true] },
    { names: ['a'], expr: 'a?.5:1', vals: [false] },
    { names: ['a', 'b'], expr: '(a || b) ?? 99', vals: [0, 7] },
    { names: ['a', 'b'], expr: '(a ?? 10) + (b ?? 20)', vals: [null, 0] },
    { names: ['a', 'b'], expr: 'a && b ? 1 : 2', vals: [false, 1] },
    { names: ['a', 'b'], expr: 'a || b && 3', vals: [0, 2] },
    // 对象 / 数组 / 展开 / 计算属性 / 保留字键
    { names: ['k'], expr: '({default: 10, class: 20, "5": 30, [k]: 40})[k]', vals: ['dyn'] },
    { names: ['a'], expr: '({...({x: 1, y: 2}), y: a}).y + [1, ...[2, 3], ].length', vals: [9] },
    { names: ['a', 'b'], expr: '({a, b}).a + ({a, b}).b', vals: [3, 4] },
    { names: ['k'], expr: '(k in ({a: 1, b: 2})) ? 1 : 0', vals: ['a'] },
    // IIFE、箭头函数、classic function、默认参数、剩余参数、数组高阶方法
    { names: ['x'], expr: '((base, rate = 1.2) => base * rate)(x)', vals: [50] },
    { names: ['x'], expr: '((base) => { return base * 2 + 1 })(x)', vals: [15] },
    { names: ['x'], expr: '(function(n) { return n * n })(x)', vals: [6] },
    { names: ['xs'], expr: 'xs.reduce((s, k) => s + ({a: 10, b: 25, c: 5})[k], 0)', vals: [['a', 'c']] },
    { names: ['xs'], expr: 'xs.reduce(function(s, k) { return s + (k === "a" ? 3 : 7) }, 0)', vals: [['a', 'b', 'a']] },
    { names: ['xs'], expr: 'xs.includes("4k") ? 10 : 0', vals: [['hd', '4k']] },
    { names: ['xs'], expr: '((...nums) => nums.reduce((s, v) => s + v, 0))(1, ...xs, 4)', vals: [[2, 3]] },
    // 可选链与 Math / Number / Object / Array 内建
    { names: ['k'], expr: '({a: {v: 42}})[k]?.v ?? -1', vals: ['missing'] },
    { names: ['k'], expr: '({a: {v: 42}})[k]?.v ?? -1', vals: ['a'] },
    { names: ['x'], expr: 'Math.round(Math.max(0, Math.min(100, Math.ceil(x / 3) * 2.5)))', vals: [17] },
    { names: ['x'], expr: 'typeof undeclared_xyz === "undefined" ? Number(x) + parseInt("12", 10) : 0', vals: ['3.5'] },
    { names: ['xs'], expr: 'Array.isArray(xs) ? Object.keys({a: 1, b: 2}).length + xs.length : 0', vals: [[1, 2, 3]] },
    // 注释与逗号表达式
    { names: ['a'], expr: '(/* comment */ a + 1, a * 2)', vals: [9] },
  ]
  for (const c of cases) {
    const nativeFn = new Function(...c.names, `"use strict"; return (${c.expr})`)
    const astFn = compileExpr(c.names, c.expr)
    const expected = nativeFn(...c.vals)
    const actual = astFn(...c.vals)
    assert.deepEqual(actual, expected, `差分不一致: expr=${c.expr} vals=${JSON.stringify(c.vals)}`)
    const outcome = evaluateExpr(astFn, c.vals)
    assert.equal(outcome.kind, 'ok', `evaluateExpr 应 ok: expr=${c.expr}`)
    assert.equal(outcome.value, expected)
  }

  // 语法错必须抛 SyntaxError（与旧契约一致）
  const badSyntax = [
    '-2 ** 2',
    'a ?? b || c',
    'a || b ?? c',
    '010',
    '"unterminated',
    '1 +',
    '(a, a) => a',
    '((x) => { const y = 1; return y })(1)',
    'a = 1',
    'class',
  ]
  for (const expr of badSyntax) {
    assert.throws(() => compileExpr(['a', 'b'], expr), /SyntaxError/, `应抛 SyntaxError: ${expr}`)
  }

  // 运行期错误与原型链防护
  assert.throws(() => compileExpr(['a'], 'not_declared + a')(1), /ReferenceError/)
  assert.throws(() => compileExpr(['o'], 'o["con" + "structor"]')({}), /TypeError/)
  assert.throws(() => compileExpr(['o'], 'o["__pro" + "to__"]')({}), /TypeError/)
  assert.throws(() => compileExpr([], '(function f(n) { return f(n + 1) })(0)')(), /RangeError/)
  assert.throws(() => compileExpr(['o'], '(o?.a).b')(null), /TypeError/)
}

/* ---------- 3. 真实事故文档与 fixture 的 :::form 全量笛卡尔实跑（在禁 eval 环境中） ---------- */
{
  const { collectFormErrors, compileExpr } = noEvalMod

  const dossierForm = {
    fields: [
      { name: 'user_bal', label: '用户当前余额 (FC)', kind: 'number', default: 50, min: 0, max: 300, step: 1 },
      {
        name: 'model_key', label: '调用模型 / 入口', kind: 'select', default: 'gpt_img',
        options: [
          { label: 'GPT Image 2.5 1K', value: 'gpt_img' },
          { label: '模板 干净电商主图 1K', value: 'tpl_1k' },
          { label: 'Seed Audio 1.5 5s', value: 'seed_aud' },
          { label: 'Gemini 3.1 Pro', value: 'gem_pro' },
          { label: 'Gemini 3.8 Flash', value: 'gem_flash' },
          { label: 'DeepSeek Pro', value: 'ds_pro' },
        ],
      },
    ],
    outputs: [
      { label: '后端强制冻结额度', expr: "({'gpt_img':74.74,'tpl_1k':75.75,'seed_aud':90.00,'gem_pro':82.70,'gem_flash':25.85,'ds_pro':26.56})[model_key]", unit: 'FC', precision: 2 },
      { label: '真实结算成本', expr: "({'gpt_img':0.63,'tpl_1k':1.63,'seed_aud':1.25,'gem_pro':1.59,'gem_flash':0.34,'ds_pro':0.35})[model_key]", unit: 'FC', precision: 2 },
      { label: '余额缺口', expr: "Math.max(0, ({'gpt_img':74.74,'tpl_1k':75.75,'seed_aud':90.00,'gem_pro':82.70,'gem_flash':25.85,'ds_pro':26.56})[model_key] - user_bal)", unit: 'FC', precision: 2, emphasis: true },
      { label: '冻结 / 实扣倍率', expr: "({'gpt_img':119.1,'tpl_1k':46.4,'seed_aud':72.0,'gem_pro':52.1,'gem_flash':76.6,'ds_pro':76.1})[model_key]", unit: 'x', precision: 1 },
    ],
  }

  const perfAuditForm = {
    fields: [
      { kind: 'slider', name: 'cards', label: '已加载模板卡片数', min: 24, max: 1000, step: 1, default: 378, unit: '张' },
      {
        kind: 'segment', name: 'dpr', label: '屏幕 DPR', default: '2',
        options: [
          { value: '1', label: '1x' },
          { value: '1.5', label: '1.5x' },
          { value: '2', label: '2x' },
        ],
      },
      { kind: 'switch', name: 'fixed', label: '应用修复方案', default: false },
    ],
    outputs: [
      { label: '估算页面父容器高度', expr: 'Math.round(1300 + cards * 81)', unit: 'px', precision: 0 },
      { label: '双 Canvas 理论内存', expr: "2 * 1440 * ({'1':1,'1.5':2.25,'2':4})[dpr] * (fixed ? 852 : (1300 + cards * 81)) * 4 / 1048576", unit: 'MB', precision: 1, emphasis: true },
      { label: '单次 Resize 调用数', expr: 'fixed ? 0 : Math.round((1440 / 16) * ((1300 + cards * 81) / 16))', unit: '次', precision: 0 },
      { label: '预估 JS Long Task', expr: 'fixed ? 0 : Math.round(cards * 1.47)', unit: 'ms', precision: 0 },
      { label: '累计解析 JSON', expr: 'Math.ceil(cards / 24) * (fixed ? 17.1 : 532.4) / 1024', unit: 'MB', precision: 2 },
      { label: '预计 ?_rsc= 预取数', expr: 'fixed ? 5 : Math.round(5 + cards * 1.85)', unit: '条', precision: 0 },
      { label: '解码 RGBA 位图内存', expr: 'cards * (fixed ? 0.55 : 1.72)', unit: 'MB', precision: 1 },
    ],
  }

  const fixtureForm = {
    fields: [
      { kind: 'segment', name: 'mode', label: '档位', default: 'std', options: [{ value: 'std', label: '标准' }, { value: 'pro', label: '专家' }] },
      { kind: 'select', name: 'duration', label: '时长', default: '5', options: [{ value: '5', label: '5 秒' }, { value: '10', label: '10 秒' }] },
      { kind: 'switch', name: 'audio', label: '生成音频', default: false },
      { kind: 'slider', name: 'qty', label: '数量', min: 1, max: 4, step: 1, default: 1, unit: '个' },
    ],
    outputs: [
      { label: '预估价格', expr: '(({std:4,pro:8})[mode]+(audio?2:0))*(({"5":1,"10":2})[duration])*qty', unit: '积分', precision: 2, emphasis: true },
    ],
  }

  for (const [label, spec] of [['dossier', dossierForm], ['perf-audit', perfAuditForm], ['fixture', fixtureForm]]) {
    const res = collectFormErrors(JSON.stringify(spec))
    assert.deepEqual([...res.errors], [], `${label} form 在禁 eval CSP 环境下校验失败: ${res.errors.join('; ')}`)
    const names = spec.fields.map((f) => f.name)
    const defaults = spec.fields.map((f) => f.default)
    for (const out of spec.outputs) {
      const expected = new Function(...names, `"use strict"; return (${out.expr})`)(...defaults)
      const actual = compileExpr(names, out.expr)(...defaults)
      assert.equal(actual, expected, `${label}/${out.label} 默认值计算不一致`)
    }
  }

  // YAML 格式在禁 eval CSP 环境下同样通过
  const yamlRes = collectFormErrors(
    `fields:\n  - { kind: segment, name: mode, label: 档位, default: std, options: [{ value: std, label: 标准 }, { value: pro, label: 专家 }] }\noutputs:\n  - { label: 价格, expr: '({std: 4, pro: 8})[mode]', unit: FC }\n`,
    'yaml',
  )
  assert.deepEqual([...yamlRes.errors], [], `YAML form 校验失败: ${yamlRes.errors.join('; ')}`)
}

console.log('[test-form-expr] ALL PASSED (含 V8 codeGeneration.strings=false 无 unsafe-eval CSP 实测)')
