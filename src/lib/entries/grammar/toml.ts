// 由 scripts/gen-grammar-entries.mjs 生成，勿手改。
import grammar from '@shikijs/langs/toml'
import { registerGrammar } from '@/lib/registry'

registerGrammar('toml', grammar)
