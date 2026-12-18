// 从 node_modules/@yuerchu/ui（公开 Apache-2.0 仓）提取白名单组件的导出名与 props 契约，
// 生成 src/lib/ui-catalog.generated.ts（仅 CLI 与 build-lib 使用，严禁进浏览器 chunk）。
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import ts from 'typescript'

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const uiCompDir = path.join(rootDir, 'node_modules', '@yuerchu', 'ui', 'src', 'components')
const catalogSrc = fs.readFileSync(path.join(rootDir, 'src', 'lib', 'ui-catalog.ts'), 'utf8')

// 从 ui-catalog.ts 提取白名单数组（单一真相源，避免 Node 直接跑 .ts）
const listMatch = catalogSrc.match(/UI_WHITELIST\s*=\s*\[([\s\S]*?)\]\s*as const/)
if (!listMatch) throw new Error('[gen-ui-catalog] 无法从 src/lib/ui-catalog.ts 解析 UI_WHITELIST')
const slugs = [...listMatch[1].matchAll(/'([a-z0-9-]+)'/g)].map((m) => m[1])
if (slugs.length === 0) throw new Error('[gen-ui-catalog] UI_WHITELIST 为空')

function firstLine(text) {
  return text
    .replace(/\r/g, '')
    .split('\n')
    .map((l) => l.replace(/^\s*\*\s?/, '').trim())
    .filter((l) => l !== '' && !l.startsWith('@'))
    .join(' ')
    .slice(0, 120)
}

function getJsDocInfo(node, sf) {
  const ranges = ts.getLeadingCommentRanges(sf.text, node.getFullStart()) ?? []
  for (let i = ranges.length - 1; i >= 0; i--) {
    const r = ranges[i]
    const raw = sf.text.slice(r.pos, r.end)
    if (!raw.startsWith('/**')) continue
    const inner = raw.slice(3, -2)
    const defMatch = inner.match(/@default\s+([^\r\n*]+)/)
    const catMatch = inner.match(/@category\s+([^\r\n*]+)/)
    return {
      description: firstLine(inner),
      defaultValue: defMatch ? defMatch[1].trim() : undefined,
      category: catMatch ? catMatch[1].trim() : undefined,
    }
  }
  return { description: '', defaultValue: undefined, category: undefined }
}

function extractLiteralValues(typeNode) {
  if (!typeNode) return undefined
  if (ts.isUnionTypeNode(typeNode)) {
    const vals = []
    for (const t of typeNode.types) {
      if (ts.isLiteralTypeNode(t) && ts.isStringLiteral(t.literal)) {
        vals.push(t.literal.text)
      } else if (t.kind === ts.SyntaxKind.UndefinedKeyword) {
        continue
      } else {
        return undefined
      }
    }
    return vals.length > 0 ? vals : undefined
  }
  return undefined
}

function compactType(typeNode, sf) {
  if (!typeNode) return 'unknown'
  const raw = typeNode.getText(sf).replace(/\s+/g, ' ').trim()
  return raw.length > 64 ? `${raw.slice(0, 61)}...` : raw
}

function parseComponentFile(slug) {
  const file = path.join(uiCompDir, slug, `${slug}.tsx`)
  if (!fs.existsSync(file)) {
    throw new Error(`[gen-ui-catalog] 白名单组件 ${slug} 缺少入口文件 ${file}`)
  }
  const source = fs.readFileSync(file, 'utf8')
  const sf = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX)

  // 文件级 @packageDocumentation 说明与 @category
  let category = '其他'
  let summary = ''
  const fileComments = source.matchAll(/\/\*\*([\s\S]*?)\*\//g)
  for (const m of fileComments) {
    const body = m[1]
    if (body.includes('@packageDocumentation') || body.includes('@category')) {
      const cat = body.match(/@category\s+([^\r\n*]+)/)
      if (cat) category = cat[1].trim()
      if (!summary) summary = firstLine(body)
      break
    }
  }

  // 收集本文件声明的所有 interface Props（名称 → PropDoc[]）
  const interfaces = new Map()
  for (const stmt of sf.statements) {
    if (ts.isInterfaceDeclaration(stmt)) {
      const props = []
      for (const member of stmt.members) {
        if (!ts.isPropertySignature(member) || !member.name) continue
        const propName = ts.isIdentifier(member.name)
          ? member.name.text
          : ts.isStringLiteral(member.name)
            ? member.name.text
            : null
        if (!propName) continue
        const doc = getJsDocInfo(member, sf)
        const values = extractLiteralValues(member.type)
        props.push({
          name: propName,
          type: compactType(member.type, sf),
          ...(values ? { values } : {}),
          ...(member.questionToken ? {} : { required: true }),
          ...(doc.defaultValue !== undefined ? { default: doc.defaultValue } : {}),
          ...(doc.description ? { description: doc.description } : {}),
        })
      }
      interfaces.set(stmt.name.text, props)
    }
  }

  // 收集值导出（忽略 export type / interface）
  const exports = []
  const seen = new Set()
  const addExport = (name, doc, propsName, reExportFrom) => {
    if (seen.has(name)) return
    seen.add(name)
    const props = (propsName ? interfaces.get(propsName) : undefined) ?? interfaces.get(`${name}Props`) ?? []
    exports.push({
      name,
      ...(doc.description ? { description: doc.description } : {}),
      ...(reExportFrom ? { reExportFrom } : {}),
      props,
    })
  }

  for (const stmt of sf.statements) {
    const isExported = stmt.modifiers?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword) ?? false
    if (isExported && ts.isFunctionDeclaration(stmt) && stmt.name) {
      let propsName
      const p0 = stmt.parameters[0]
      if (p0?.type && ts.isTypeReferenceNode(p0.type) && ts.isIdentifier(p0.type.typeName)) {
        propsName = p0.type.typeName.text
      }
      addExport(stmt.name.text, getJsDocInfo(stmt, sf), propsName)
    } else if (isExported && ts.isVariableStatement(stmt)) {
      const doc = getJsDocInfo(stmt, sf)
      for (const decl of stmt.declarationList.declarations) {
        if (ts.isIdentifier(decl.name)) {
          addExport(decl.name.text, doc, undefined)
        }
      }
    } else if (isExported && ts.isClassDeclaration(stmt) && stmt.name) {
      addExport(stmt.name.text, getJsDocInfo(stmt, sf), undefined)
    } else if (ts.isExportDeclaration(stmt) && !stmt.isTypeOnly && stmt.exportClause && ts.isNamedExports(stmt.exportClause)) {
      const reExportFrom = stmt.moduleSpecifier && ts.isStringLiteral(stmt.moduleSpecifier) ? stmt.moduleSpecifier.text : undefined
      for (const el of stmt.exportClause.elements) {
        if (el.isTypeOnly) continue
        addExport(el.name.text, { description: '' }, undefined, reExportFrom)
      }
    }
  }

  if (exports.length === 0) {
    throw new Error(`[gen-ui-catalog] 组件 ${slug} 未找到任何值导出`)
  }
  return {
    slug,
    category,
    summary: summary || exports[0].description || slug,
    exports,
  }
}

const components = {}
const exportToSlug = {}
const exportSource = {}
const collisions = []

for (const slug of slugs) {
  const info = parseComponentFile(slug)
  components[slug] = {
    slug: info.slug,
    category: info.category,
    summary: info.summary,
    exports: info.exports.map(({ reExportFrom: _r, ...rest }) => rest),
  }
  for (const exp of info.exports) {
    // 跳过明显的内部 Context（不暴露到 barrel 顶层，避免冲突）
    if (exp.name.endsWith('Context')) continue
    const prevSlug = exportToSlug[exp.name]
    if (prevSlug !== undefined && prevSlug !== slug) {
      const prevFrom = exportSource[exp.name]
      // 同一上游透传符号（如 DialogTrigger 来自 react-aria-components 或同一组件子导出）安全归属首个声明组件
      if (exp.reExportFrom !== undefined && exp.reExportFrom === prevFrom) continue
      collisions.push(`「${exp.name}」: ${prevSlug}(${prevFrom ?? 'local'}) vs ${slug}(${exp.reExportFrom ?? 'local'})`)
      continue
    }
    exportToSlug[exp.name] = slug
    exportSource[exp.name] = exp.reExportFrom
  }
}
if (collisions.length > 0) {
  throw new Error(`[gen-ui-catalog] 导出名冲突:\n  ${collisions.join('\n  ')}`)
}

const outPath = path.join(rootDir, 'src', 'lib', 'ui-catalog.generated.ts')
const header = `// 由 scripts/gen-ui-catalog.mjs 自动生成，请勿手改。
// 仅限 cli/ 与构建脚本 import；严禁进入浏览器 chunk（build-lib.mjs 强制断言）。

export interface UiPropMeta {
  name: string
  type: string
  values?: string[]
  required?: boolean
  default?: string
  description?: string
}

export interface UiExportMeta {
  name: string
  description?: string
  props: UiPropMeta[]
}

export interface UiComponentMeta {
  slug: string
  category: string
  summary: string
  exports: UiExportMeta[]
}

export const UI_CATALOG: Record<string, UiComponentMeta> = ${JSON.stringify(components, null, 2)}

export const UI_EXPORT_TO_SLUG: Record<string, string> = ${JSON.stringify(exportToSlug, null, 2)}
`

fs.writeFileSync(outPath, header)
const totalExports = Object.keys(exportToSlug).length
const kb = Math.round(Buffer.byteLength(header, 'utf8') / 1024)
console.log(`[gen-ui-catalog] 完成: ${slugs.length} 组件, ${totalExports} 个顶层导出, ${kb}KB → src/lib/ui-catalog.generated.ts`)
