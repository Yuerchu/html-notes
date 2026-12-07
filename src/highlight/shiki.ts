import themeDark from '@shikijs/themes/github-dark'
import themeLight from '@shikijs/themes/github-light'
import {
  transformerMetaHighlight,
  transformerNotationDiff,
  transformerNotationErrorLevel,
  transformerNotationFocus,
  transformerNotationHighlight,
  transformerNotationWordHighlight,
} from '@shikijs/transformers'
import { createHighlighterCore, type HighlighterCore, type LanguageRegistration } from 'shiki/core'
import { createJavaScriptRegexEngine } from 'shiki/engine/javascript'
import { PLAIN, type GrammarId } from './languages'

/**
 * CLI 侧 Shiki 预渲染引擎（shiki/core + JS regex 引擎，零 WASM）。
 * 仅在 CLI 侧经动态 import 惰性加载，浏览器 chunk 一个字节都不带（build-lib 有断言）。
 *
 * 双主题一次渲染：defaultColor:false，token 带 --shiki-light/--shiki-dark
 * 两个变量，亮暗切换由 code-block.css 选边、浏览器零运行时成本。
 */

const GRAMMAR_LOADERS: Record<GrammarId, () => Promise<{ default: LanguageRegistration[] }>> = {
  bash: () => import('@shikijs/langs/bash'),
  c: () => import('@shikijs/langs/c'),
  cpp: () => import('@shikijs/langs/cpp'),
  css: () => import('@shikijs/langs/css'),
  diff: () => import('@shikijs/langs/diff'),
  docker: () => import('@shikijs/langs/docker'),
  html: () => import('@shikijs/langs/html'),
  ini: () => import('@shikijs/langs/ini'),
  javascript: () => import('@shikijs/langs/javascript'),
  json: () => import('@shikijs/langs/json'),
  powershell: () => import('@shikijs/langs/powershell'),
  python: () => import('@shikijs/langs/python'),
  rust: () => import('@shikijs/langs/rust'),
  sql: () => import('@shikijs/langs/sql'),
  toml: () => import('@shikijs/langs/toml'),
  tsx: () => import('@shikijs/langs/tsx'),
  typescript: () => import('@shikijs/langs/typescript'),
  yaml: () => import('@shikijs/langs/yaml'),
}

const THEMES = { light: 'github-light', dark: 'github-dark' } as const

/**
 * 行装饰（只加 class，样式在 code-block.css）：meta {1,3-5} 行高亮；代码内注记
 * [!code ++/--/highlight/focus/error/warning/word:x]。CLI 校验期已拦非法写法。
 */
const TRANSFORMERS = [
  transformerMetaHighlight(),
  transformerNotationDiff(),
  transformerNotationHighlight(),
  transformerNotationFocus(),
  transformerNotationErrorLevel(),
  transformerNotationWordHighlight(),
]

let highlighter: HighlighterCore | null = null
const loadedLangs = new Set<string>()

/** 确保 highlighter 已启动且所需语言 grammar 已加载（幂等）。 */
export async function ensureHighlighter(languages: Iterable<string>): Promise<void> {
  if (highlighter === null) {
    highlighter = await createHighlighterCore({
      themes: [themeLight, themeDark],
      langs: [],
      engine: createJavaScriptRegexEngine(),
    })
  }
  const missing: GrammarId[] = []
  for (const lang of languages) {
    if (lang !== PLAIN && !loadedLangs.has(lang) && lang in GRAMMAR_LOADERS) {
      missing.push(lang as GrammarId)
    }
  }
  if (missing.length > 0) {
    const mods = await Promise.all(missing.map((id) => GRAMMAR_LOADERS[id]()))
    await highlighter.loadLanguage(...mods.flatMap((m) => m.default))
    for (const id of missing) loadedLangs.add(id)
  }
}

/** 同步把一段代码高亮为带 <pre class="shiki"> 的 HTML。调用前须 ensureHighlighter。 */
export function highlightCode(code: string, language: string, meta?: string): string {
  if (!highlighter) throw new Error('内部错误: shiki 未预加载（preloadRenderers 未调用）')
  const loaded = highlighter.getLoadedLanguages()
  const lang = loaded.includes(language) ? language : 'text'
  return highlighter.codeToHtml(code, {
    lang,
    themes: THEMES,
    defaultColor: false,
    meta: meta !== undefined ? { __raw: meta } : undefined,
    transformers: TRANSFORMERS,
  })
}
