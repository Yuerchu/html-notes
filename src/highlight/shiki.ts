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
import { createHighlighterCore, type HighlighterCore } from 'shiki/core'
import { createJavaScriptRegexEngine } from 'shiki/engine/javascript'
import { registeredGrammars } from '@/lib/registry'

/**
 * 整站唯一的 shiki highlighter（shiki/core + JS regex 引擎，零 WASM，
 * 照抄 meridian 的思路）。grammar **不在本模块 import**——由 grammar/<id> entry
 * 副作用注册进 registry，CLI 按文档 fence 语言装配；dev 走 register-all 全量。
 * start() 用注册表快照装配，之后 highlight() 同步调用。
 *
 * 双主题一次渲染：defaultColor:false，token 带 --shiki-light/--shiki-dark
 * 两个变量，亮暗由 index.css 选边、零运行时成本。
 */

// 白名单/别名/resolveLanguage 在 languages.ts（与 CLI 校验共享，勿在此重复）
export { PLAIN, resolveLanguage } from './languages'

let highlighter: HighlighterCore | null = null
let starting: Promise<void> | null = null

/** 启动 highlighter（幂等）。以调用时 registry 里的 grammar 装配。 */
export function start(): Promise<void> {
  starting ??= createHighlighterCore({
    themes: [themeLight, themeDark],
    langs: registeredGrammars(),
    engine: createJavaScriptRegexEngine(),
  }).then((core) => {
    highlighter = core
  })
  return starting
}

const THEMES = { light: 'github-light', dark: 'github-dark' } as const

/**
 * 行装饰（只加 class，样式在 index.base.css）：meta {1,3-5} 行高亮；代码内注记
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

/** 整块代码 → 带 <pre><code> 的 HTML。start() resolve 之前返回空串。 */
export function highlight(code: string, language: string, meta?: string): string {
  if (!highlighter) return ''
  // 装配的 grammar 集合与文档语言集合由 CLI 同一份推导保证一致；
  // 万一不一致（手改产物），降级 plaintext 而非抛错——高亮缺失可读，白屏不可读
  const loaded = highlighter.getLoadedLanguages()
  const lang = loaded.includes(language) ? language : 'text'
  try {
    return highlighter.codeToHtml(code, {
      lang,
      themes: THEMES,
      defaultColor: false,
      meta: meta !== undefined ? { __raw: meta } : undefined,
      transformers: TRANSFORMERS,
    })
  } catch {
    return ''
  }
}
