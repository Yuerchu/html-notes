import { fieldNameError } from './expr'

/**
 * :::form 的 JSON spec schema（FORM_SPEC_VERSION 1）——CLI 校验与 runtime 渲染的
 * 单一真相源。校验器手写（判别式联合逐字段查 + 严格未知键拒绝），模式同
 * report/schema.ts：错误带 `fields[2].options[1]` 式路径。
 * 未知键拒绝是刻意的——`defalut` 这类 typo 若被忽略，症状是"值算错"级静默错误。
 */

export const FORM_SPEC_VERSION = 1

export const FIELD_KINDS = [
  'select', 'segment', 'radio', 'checkbox-multi', 'switch', 'slider', 'number',
] as const
export type FieldKind = (typeof FIELD_KINDS)[number]

/**
 * kind → 装配 entry 的映射（CLI feature 推导用）。
 * `satisfies Record<FieldKind, …>` 保证新增 kind 忘配 entry 直接编译报错。
 */
export const FORM_KIND_ENTRY = {
  select: 'form-select',
  segment: 'form-segment',
  radio: 'form-radio',
  'checkbox-multi': 'form-checkbox',
  switch: 'form-switch',
  slider: 'form-slider',
  number: 'form-number',
} satisfies Record<FieldKind, string>

export interface FormOption {
  value: string
  label: string
}

interface FormFieldCommon {
  name: string
  label: string
  description?: string
}

export type FormField =
  | (FormFieldCommon & { kind: 'select' | 'segment' | 'radio'; options: FormOption[]; default: string })
  | (FormFieldCommon & { kind: 'checkbox-multi'; options: FormOption[]; default: string[] })
  | (FormFieldCommon & { kind: 'switch'; default: boolean })
  | (FormFieldCommon & {
      kind: 'slider' | 'number'
      min: number
      max: number
      step?: number
      default: number
      unit?: string
    })

/** 控件实现用的窄化别名（FormField 判别式联合的成员投影） */
export type EnumFormField = Extract<FormField, { kind: 'select' | 'segment' | 'radio' }>
export type MultiFormField = Extract<FormField, { kind: 'checkbox-multi' }>
export type SwitchFormField = Extract<FormField, { kind: 'switch' }>
export type RangeFormField = Extract<FormField, { kind: 'slider' | 'number' }>

export interface FormOutput {
  label: string
  /** 受限单一 JS 表达式（v1 契约），变量 = 字段 name */
  expr: string
  unit?: string
  /** 展示精度（maximumFractionDigits），缺省 2 */
  precision?: number
  emphasis?: boolean
}

export interface FormSpec {
  version?: number
  fields: FormField[]
  outputs: FormOutput[]
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v)
}

function rejectUnknownKeys(
  obj: Record<string, unknown>,
  allowed: readonly string[],
  path: string,
  errors: string[],
): void {
  for (const key of Object.keys(obj)) {
    if (!allowed.includes(key)) {
      errors.push(`${path}: 未知键「${key}」。允许: ${allowed.join(', ')}`)
    }
  }
}

const OPTION_KEYS = ['value', 'label'] as const
const COMMON_KEYS = ['kind', 'name', 'label', 'description'] as const
const KEYS_BY_KIND: Record<FieldKind, readonly string[]> = {
  select: [...COMMON_KEYS, 'options', 'default'],
  segment: [...COMMON_KEYS, 'options', 'default'],
  radio: [...COMMON_KEYS, 'options', 'default'],
  'checkbox-multi': [...COMMON_KEYS, 'options', 'default'],
  switch: [...COMMON_KEYS, 'default'],
  slider: [...COMMON_KEYS, 'min', 'max', 'step', 'default', 'unit'],
  number: [...COMMON_KEYS, 'min', 'max', 'step', 'default', 'unit'],
}
const OUTPUT_KEYS = ['label', 'expr', 'unit', 'precision', 'emphasis'] as const
const SPEC_KEYS = ['version', 'fields', 'outputs'] as const

function validateOptions(f: Record<string, unknown>, path: string, errors: string[]): FormOption[] {
  const raw = f['options']
  if (!Array.isArray(raw) || raw.length === 0) {
    errors.push(`${path}.options: 必须是非空数组`)
    return []
  }
  const seen = new Set<string>()
  const options: FormOption[] = []
  for (const [i, o] of raw.entries()) {
    const p = `${path}.options[${i}]`
    if (!isRecord(o)) {
      errors.push(`${p}: 必须是 {value, label} 对象`)
      continue
    }
    rejectUnknownKeys(o, OPTION_KEYS, p, errors)
    if (typeof o['value'] !== 'string' || o['value'] === '') {
      errors.push(`${p}.value: 必须是非空字符串`)
      continue
    }
    if (typeof o['label'] !== 'string' || o['label'] === '') {
      errors.push(`${p}.label: 必须是非空字符串`)
    }
    if (seen.has(o['value'])) errors.push(`${p}.value: 重复的选项值「${o['value']}」`)
    seen.add(o['value'])
    options.push({ value: o['value'], label: String(o['label']) })
  }
  return options
}

function isFiniteNumber(v: unknown): v is number {
  return typeof v === 'number' && Number.isFinite(v)
}

function validateField(raw: unknown, path: string, errors: string[]): void {
  if (!isRecord(raw)) {
    errors.push(`${path}: 字段必须是对象`)
    return
  }
  const kind = raw['kind']
  if (typeof kind !== 'string' || !(FIELD_KINDS as readonly string[]).includes(kind)) {
    errors.push(`${path}.kind: 未知 kind「${String(kind)}」，合法值: ${FIELD_KINDS.join(', ')}`)
    return
  }
  rejectUnknownKeys(raw, KEYS_BY_KIND[kind as FieldKind], path, errors)

  const name = raw['name']
  if (typeof name !== 'string') {
    errors.push(`${path}.name: 缺失或非字符串`)
  } else {
    const nameErr = fieldNameError(name)
    if (nameErr !== null) errors.push(`${path}.name: ${nameErr}`)
  }
  if (typeof raw['label'] !== 'string' || raw['label'] === '') {
    errors.push(`${path}.label: 缺失或为空`)
  }
  if (raw['description'] !== undefined && typeof raw['description'] !== 'string') {
    errors.push(`${path}.description: 必须是字符串`)
  }

  const def = raw['default']
  switch (kind as FieldKind) {
    case 'select':
    case 'segment':
    case 'radio': {
      const options = validateOptions(raw, path, errors)
      if (typeof def !== 'string') {
        errors.push(`${path}.default: 必填，且必须是字符串（选项 value 之一）`)
      } else if (options.length > 0 && !options.some((o) => o.value === def)) {
        errors.push(`${path}.default: 「${def}」不在选项 value 中`)
      }
      break
    }
    case 'checkbox-multi': {
      const options = validateOptions(raw, path, errors)
      if (!Array.isArray(def) || def.some((v) => typeof v !== 'string')) {
        errors.push(`${path}.default: 必填，且必须是字符串数组（可为 []）`)
      } else {
        for (const v of def as string[]) {
          if (options.length > 0 && !options.some((o) => o.value === v)) {
            errors.push(`${path}.default: 「${v}」不在选项 value 中`)
          }
        }
        if (new Set(def as string[]).size !== (def as string[]).length) {
          errors.push(`${path}.default: 含重复值`)
        }
      }
      break
    }
    case 'switch':
      if (typeof def !== 'boolean') {
        errors.push(`${path}.default: 必填，且必须是布尔值`)
      }
      break
    case 'slider':
    case 'number': {
      const min = raw['min']
      const max = raw['max']
      if (!isFiniteNumber(min)) errors.push(`${path}.min: 必填，且必须是有限数字`)
      if (!isFiniteNumber(max)) errors.push(`${path}.max: 必填，且必须是有限数字`)
      if (isFiniteNumber(min) && isFiniteNumber(max) && min >= max) {
        errors.push(`${path}: min（${min}）必须小于 max（${max}）`)
      }
      if (raw['step'] !== undefined && (!isFiniteNumber(raw['step']) || raw['step'] <= 0)) {
        errors.push(`${path}.step: 必须是正数`)
      }
      if (!isFiniteNumber(def)) {
        errors.push(`${path}.default: 必填，且必须是有限数字`)
      } else if (isFiniteNumber(min) && isFiniteNumber(max) && (def < min || def > max)) {
        errors.push(`${path}.default: ${def} 不在 [${min}, ${max}] 内`)
      }
      if (raw['unit'] !== undefined && typeof raw['unit'] !== 'string') {
        errors.push(`${path}.unit: 必须是字符串`)
      }
      break
    }
  }
}

function validateOutput(raw: unknown, path: string, errors: string[]): void {
  if (!isRecord(raw)) {
    errors.push(`${path}: output 必须是对象`)
    return
  }
  rejectUnknownKeys(raw, OUTPUT_KEYS, path, errors)
  if (typeof raw['label'] !== 'string' || raw['label'] === '') {
    errors.push(`${path}.label: 缺失或为空`)
  }
  if (typeof raw['expr'] !== 'string' || raw['expr'].trim() === '') {
    errors.push(`${path}.expr: 缺失或为空`)
  }
  if (raw['unit'] !== undefined && typeof raw['unit'] !== 'string') {
    errors.push(`${path}.unit: 必须是字符串`)
  }
  if (
    raw['precision'] !== undefined &&
    (!isFiniteNumber(raw['precision']) ||
      !Number.isInteger(raw['precision']) ||
      raw['precision'] < 0 ||
      raw['precision'] > 12)
  ) {
    errors.push(`${path}.precision: 必须是 0-12 的整数`)
  }
  if (raw['emphasis'] !== undefined && typeof raw['emphasis'] !== 'boolean') {
    errors.push(`${path}.emphasis: 必须是布尔值`)
  }
}

/**
 * 结构校验（不含表达式求值——那在 map-form.ts 的 collectFormErrors）。
 * 返回错误清单（空 = 通过）。
 */
export function validateFormSpec(data: unknown): string[] {
  const errors: string[] = []
  if (!isRecord(data)) return ['form spec 必须是 JSON 对象（{ fields, outputs }）']
  rejectUnknownKeys(data, SPEC_KEYS, 'spec', errors)
  if (data['version'] !== undefined && data['version'] !== FORM_SPEC_VERSION) {
    errors.push(`version 必须为 ${FORM_SPEC_VERSION}，实际 ${String(data['version'])}`)
  }
  if (!Array.isArray(data['fields']) || data['fields'].length === 0) {
    errors.push('fields 必须是非空数组')
  } else {
    for (const [i, f] of data['fields'].entries()) {
      validateField(f, `fields[${i}]`, errors)
    }
    // name 全表单唯一（仅对已通过单字段校验的 name 查重，避免连带噪音）
    const names = data['fields']
      .filter((f): f is Record<string, unknown> => isRecord(f))
      .map((f) => f['name'])
      .filter((n): n is string => typeof n === 'string')
    const seen = new Set<string>()
    for (const n of names) {
      if (seen.has(n)) errors.push(`fields: 字段名「${n}」重复`)
      seen.add(n)
    }
  }
  if (!Array.isArray(data['outputs']) || data['outputs'].length === 0) {
    errors.push('outputs 必须是非空数组')
  } else {
    for (const [i, o] of data['outputs'].entries()) {
      validateOutput(o, `outputs[${i}]`, errors)
    }
  }
  return errors
}
