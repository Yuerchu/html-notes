// 从 src/highlight/languages.ts 的 GRAMMAR_IDS 生成 src/lib/entries/grammar/<id>.ts。
// 与 gen-icons.mjs 同款 codegen 模式：产物进版本控制，白名单变更后重跑。
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const langsSrc = fs.readFileSync(path.join(rootDir, 'src', 'highlight', 'languages.ts'), 'utf8')
const m = langsSrc.match(/GRAMMAR_IDS = \[([\s\S]*?)\]/)
if (!m) throw new Error('languages.ts 里找不到 GRAMMAR_IDS')
const ids = [...m[1].matchAll(/'([a-z]+)'/g)].map((x) => x[1])

const dir = path.join(rootDir, 'src', 'lib', 'entries', 'grammar')
fs.rmSync(dir, { recursive: true, force: true })
fs.mkdirSync(dir, { recursive: true })
for (const id of ids) {
  fs.writeFileSync(
    path.join(dir, `${id}.ts`),
    `// 由 scripts/gen-grammar-entries.mjs 生成，勿手改。
import grammar from '@shikijs/langs/${id}'
import { registerGrammar } from '@/lib/registry'

registerGrammar('${id}', grammar)
`,
  )
}
console.log(`grammar entries: ${ids.length} 个 → src/lib/entries/grammar/`)
