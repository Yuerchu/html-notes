import { useMemo, useState, type ComponentType } from 'react'
import { compileExpr, evaluateExpr, formatOutputValue, outcomeMessage } from '@/form/expr'
import type { FormField, FormSpec } from '@/form/schema'
import { getFormControl } from '@/lib/registry'
import './form.css'

/**
 * `:::form` → 参数表单 + 实时计算输出。spec 已由 mapForm 校验（CLI 第一道、
 * 浏览器兜底），这里只消费；字段渲染查 registry 的 formControls 表——
 * CLI 按 spec 实际出现的 kind 装配对应 form-<kind> entry。
 */

/** 各 form-<kind> 控件的统一 props 契约 */
export interface FormControlProps {
  field: FormField
  value: unknown
  onChange: (value: unknown) => void
}

export function XForm({ title, spec }: { id?: string; title?: string; spec?: string; kinds?: string }) {
  if (spec === undefined) {
    throw new Error('x-form 缺少 spec 数据——请联系发送者重新生成')
  }
  const parsed = useMemo(() => JSON.parse(spec) as FormSpec, [spec])
  const names = useMemo(() => parsed.fields.map((f) => f.name), [parsed])
  const compiled = useMemo(() => parsed.outputs.map((o) => compileExpr(names, o.expr)), [parsed, names])
  const [values, setValues] = useState<Record<string, unknown>>(() =>
    Object.fromEntries(parsed.fields.map((f) => [f.name, f.default])),
  )

  const args = names.map((n) => values[n])
  return (
    <section className="nv-form">
      {title !== undefined && <div className="nv-form__title">{title}</div>}
      <div className="nv-form__fields">
        {parsed.fields.map((field) => {
          const Control = getFormControl(field.kind) as unknown as ComponentType<FormControlProps>
          return (
            <Control
              key={field.name}
              field={field}
              value={values[field.name]}
              onChange={(v) => setValues((prev) => ({ ...prev, [field.name]: v }))}
            />
          )
        })}
      </div>
      <div className="nv-form__outputs" aria-live="polite">
        {parsed.outputs.map((out, i) => {
          const outcome = evaluateExpr(compiled[i]!, args)
          return (
            <div key={i} className="nv-form__output">
              <span className="nv-form__output-label">{out.label}</span>
              {outcome.kind === 'ok' ? (
                <span className="nv-form__output-value" data-emphasis={out.emphasis === true || undefined}>
                  {formatOutputValue(outcome.value, out.precision ?? 2)}
                  {out.unit !== undefined && <span className="nv-form__output-unit">{out.unit}</span>}
                </span>
              ) : (
                <span className="nv-form__output-error">{outcomeMessage(outcome)}</span>
              )}
            </div>
          )
        })}
      </div>
    </section>
  )
}
