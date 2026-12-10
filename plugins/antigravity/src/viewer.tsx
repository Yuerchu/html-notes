import { ArrowUpRight, Check, Code, Copy, Minus, Quote, Send, X } from '@keyline-icons/react'
import { App } from '@modelcontextprotocol/ext-apps'
import { Button } from '@yuerchu/ui/components/button/button'
import { CopyButton } from '@yuerchu/ui/components/copy-button/copy-button'
import { Segment, SegmentedControl } from '@yuerchu/ui/components/segmented-control/segmented-control'
import { Spinner } from '@yuerchu/ui/components/spinner/spinner'
import { TextField } from '@yuerchu/ui/components/text-field/text-field'
import { Toolbar, ToolbarSeparator } from '@yuerchu/ui/components/toolbar/toolbar'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { I18nProvider, type Key } from 'react-aria-components'
import { createRoot } from 'react-dom/client'
import { enableShadowDOM } from 'react-stately/private/flags/flags'
import type { HostAiPayload, HtmlNotesHostBridge } from '../../../src/lib/host-bridge'
import './viewer.css'

// React Aria 的 usePress / getEventTarget 默认按轻 DOM 检查 event.target，
// 挂载在 ShadowRoot 内时 document 上的 pointerup 会被浏览器重定向为宿主元素导致点击被吞。
// 启动前显式开启 React Aria 官方 Shadow DOM 支持（改用 composedPath()[0] 与跨影子树 nodeContains）。
enableShadowDOM()

interface FileArg {
  name?: string
  resourceUri?: string
}

type ViewMode = 'preview' | 'source'
type SourceTab = 'markdown' | 'html'

interface ViewerState {
  phase: 'loading' | 'ready' | 'error'
  loadingTitle: string
  errorTitle: string
  errorDetail: string
  theme: 'light' | 'dark'
  fileName: string
  html: string
  markdownSource: string | null
  mode: ViewMode
  sourceTab: SourceTab
  bridgeConsumed: boolean
  hostDisplayName: string
  canAttach: boolean
  canMessage: boolean
}

const app = new App({ name: 'HTML Notes Preview', version: '0.9.0' }, {}, { autoResize: false })

const themeSubscribers = new Set<(theme: 'light' | 'dark') => void>()
const stateListeners = new Set<() => void>()

let viewerState: ViewerState = {
  phase: 'loading',
  loadingTitle: '正在加载 HTML 预览…',
  errorTitle: '',
  errorDetail: '',
  theme: 'dark',
  fileName: '',
  html: '',
  markdownSource: null,
  mode: 'preview',
  sourceTab: 'html',
  bridgeConsumed: false,
  hostDisplayName: 'Antigravity',
  canAttach: false,
  canMessage: false,
}

let currentUri = ''
let connectReadyResolve!: () => void
const connectReady = new Promise<void>((resolve) => {
  connectReadyResolve = resolve
})

function updateState(patch: Partial<ViewerState>) {
  viewerState = { ...viewerState, ...patch }
  for (const listener of stateListeners) listener()
}

function setHostTheme(theme: string | undefined) {
  const next: 'light' | 'dark' = theme === 'light' ? 'light' : 'dark'
  chromeHost.setAttribute('data-theme', next)
  updateState({ theme: next })
  for (const cb of themeSubscribers) {
    try {
      cb(next)
    } catch {
      // ignore subscriber errors
    }
  }
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

function decodeBase64Utf8(b64: string): string {
  const binary = atob(b64)
  const len = binary.length
  const bytes = new Uint8Array(len)
  for (let i = 0; i < len; i++) {
    bytes[i] = binary.charCodeAt(i)
  }
  return new TextDecoder('utf-8').decode(bytes)
}

function ensureStorageShim() {
  try {
    const probe = '__agy_html_preview_probe__'
    window.localStorage.setItem(probe, '1')
    window.localStorage.removeItem(probe)
  } catch {
    const map = new Map<string, string>()
    const shim: Storage = {
      get length() {
        return map.size
      },
      clear() {
        map.clear()
      },
      getItem(key: string) {
        return map.has(key) ? map.get(key)! : null
      },
      key(index: number) {
        return Array.from(map.keys())[index] ?? null
      },
      removeItem(key: string) {
        map.delete(key)
      },
      setItem(key: string, value: string) {
        map.set(String(key), String(value))
      },
    }
    try {
      Object.defineProperty(window, 'localStorage', {
        value: shim,
        configurable: true,
      })
    } catch {
      // Ignore if non-configurable in this host
    }
  }
}

function extractHtmlNotesMarkdown(parsedDoc: Document): string | null {
  const srcScript = parsedDoc.querySelector('script#__SOURCE__[type="text/markdown"]')
  if (!srcScript || !srcScript.textContent) return null
  return srcScript.textContent
    .replace(/<\\\/script>/gi, '</script>')
    .replace(/<\\!--/g, '<!--')
    .trimStart()
}

function isExecutableScriptType(typeAttr: string | null): boolean {
  if (!typeAttr) return true
  const normalized = typeAttr.trim().toLowerCase().split(';')[0].trim()
  return (
    normalized === '' ||
    normalized === 'text/javascript' ||
    normalized === 'application/javascript' ||
    normalized === 'application/ecmascript' ||
    normalized === 'text/ecmascript' ||
    normalized === 'module'
  )
}

async function openCurrentInBrowser(): Promise<void> {
  if (!viewerState.html) return
  const res = await app.callServerTool({
    name: 'open_in_browser',
    arguments: {
      name: viewerState.fileName || 'preview.html',
      html: viewerState.html,
    },
  })
  if (res.isError) {
    throw new Error('open_in_browser returned error')
  }
}

async function copyCurrentFileToClipboard(): Promise<void> {
  if (!viewerState.html) return
  const res = await app.callServerTool({
    name: 'copy_file',
    arguments: {
      name: viewerState.fileName || 'preview.html',
      html: viewerState.html,
    },
  })
  if (res.isError) {
    throw new Error('copy_file returned error')
  }
}

function installHostBridge() {
  themeSubscribers.clear()
  const caps = app.getHostCapabilities()
  const rawName = app.getHostVersion()?.name || 'Antigravity'
  const displayName = /antigravity/i.test(rawName) ? 'Antigravity' : rawName
  const canAttach = Boolean(caps?.updateModelContext)
  const canMessage = Boolean(caps?.message)

  const ai: NonNullable<HtmlNotesHostBridge['ai']> = {}
  if (canAttach) {
    ai.attachContext = async (payload: HostAiPayload) => {
      await app.updateModelContext({
        content: [{ type: 'text', text: payload.prompt }],
      })
    }
  }
  if (canMessage) {
    ai.sendPrompt = async (payload: HostAiPayload) => {
      await app.sendMessage({
        role: 'user',
        content: [{ type: 'text', text: payload.prompt }],
      })
    }
    ai.askInNewChat = async (payload: HostAiPayload) => {
      await app.sendMessage({
        role: 'user',
        content: [{ type: 'text', text: payload.prompt }],
        _meta: { 'com.google.antigravity/message': { target: 'new' } },
      } as Parameters<typeof app.sendMessage>[0])
    }
  }

  updateState({
    bridgeConsumed: false,
    hostDisplayName: displayName,
    canAttach,
    canMessage,
  })

  window.__HTML_NOTES_HOST__ = {
    version: 1,
    name: displayName,
    limits: {
      externalFrames: false,
      popups: false,
    },
    theme: {
      current: () => viewerState.theme,
      subscribe: (cb) => {
        themeSubscribers.add(cb)
        return () => themeSubscribers.delete(cb)
      },
    },
    ai: canAttach || canMessage ? ai : undefined,
    openExternal: openCurrentInBrowser,
    onReady: () => {
      updateState({ bridgeConsumed: true })
    },
  }
}

function mountHtmlIntoDocument(htmlText: string): string | null {
  ensureStorageShim()
  installHostBridge()

  const parser = new DOMParser()
  const parsed = parser.parseFromString(htmlText, 'text/html')
  const markdownSource = extractHtmlNotesMarkdown(parsed)

  for (const attr of Array.from(document.documentElement.attributes)) {
    document.documentElement.removeAttribute(attr.name)
  }
  for (const attr of Array.from(parsed.documentElement.attributes)) {
    document.documentElement.setAttribute(attr.name, attr.value)
  }

  document.head.replaceChildren()
  document.body.replaceChildren()
  for (const attr of Array.from(document.body.attributes)) {
    document.body.removeAttribute(attr.name)
  }
  for (const attr of Array.from(parsed.body.attributes)) {
    document.body.setAttribute(attr.name, attr.value)
  }

  const scriptsToRun: { el: HTMLScriptElement; target: HTMLElement }[] = []

  function cloneInto(sourceParent: HTMLElement, targetParent: HTMLElement) {
    for (const child of Array.from(sourceParent.childNodes)) {
      if (child.nodeType === Node.ELEMENT_NODE) {
        const el = child as Element
        const tag = el.tagName.toUpperCase()
        if (tag === 'BASE') continue
        if (tag === 'SCRIPT') {
          const scriptEl = el as HTMLScriptElement
          if (isExecutableScriptType(scriptEl.getAttribute('type'))) {
            scriptsToRun.push({ el: scriptEl, target: targetParent })
            continue
          }
          targetParent.appendChild(document.importNode(scriptEl, true))
          continue
        }
        const imported = document.importNode(el, true) as Element
        const nestedScripts = Array.from(imported.querySelectorAll('script')).filter((s) =>
          isExecutableScriptType(s.getAttribute('type')),
        )
        for (const ns of nestedScripts) {
          scriptsToRun.push({ el: ns, target: targetParent })
          ns.remove()
        }
        targetParent.appendChild(imported)
      } else {
        targetParent.appendChild(document.importNode(child, true))
      }
    }
  }

  cloneInto(parsed.head, document.head)
  cloneInto(parsed.body, document.body)

  for (const { el, target } of scriptsToRun) {
    const fresh = document.createElement('script')
    for (const attr of Array.from(el.attributes)) {
      fresh.setAttribute(attr.name, attr.value)
    }
    if (el.textContent) {
      fresh.textContent = el.textContent
    }
    try {
      target.appendChild(fresh)
    } catch (err) {
      console.error('[html-notes-preview] script execution error:', err)
    }
  }

  return markdownSource
}

async function loadFile(file: FileArg | undefined) {
  const uri = file?.resourceUri
  if (!uri) return
  if (uri === currentUri && viewerState.html) return

  currentUri = uri
  const fileName = file?.name || 'preview.html'
  updateState({
    phase: 'loading',
    fileName,
    loadingTitle: `正在加载 ${fileName}…`,
  })

  try {
    await connectReady
    const res = await app.readServerResource({ uri })
    const entry = res?.contents?.[0]
    if (!entry) {
      throw new Error('Host returned empty resource contents.')
    }
    let htmlText = ''
    if ('text' in entry && typeof entry.text === 'string') {
      htmlText = entry.text
    } else if ('blob' in entry && typeof entry.blob === 'string') {
      htmlText = decodeBase64Utf8(entry.blob)
    } else {
      throw new Error('Resource response contained neither text nor blob.')
    }

    const markdownSource = mountHtmlIntoDocument(htmlText)
    updateState({
      phase: 'ready',
      html: htmlText,
      markdownSource,
      sourceTab: markdownSource !== null ? 'markdown' : 'html',
      mode: 'preview',
    })
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err)
    updateState({
      phase: 'error',
      errorTitle: '无法加载 HTML 文件',
      errorDetail: message,
    })
  }
}

// --- React Chrome mounted inside isolated Shadow DOM ---

function useViewerState(): ViewerState {
  const [snap, setSnap] = useState<ViewerState>(viewerState)
  useEffect(() => {
    const onChange = () => setSnap(viewerState)
    stateListeners.add(onChange)
    return () => {
      stateListeners.delete(onChange)
    }
  }, [])
  return snap
}

interface FallbackSelection {
  text: string
  top: number
  left: number
}

function ViewerChrome() {
  const state = useViewerState()
  const [collapsed, setCollapsed] = useState(false)
  const [copyingFile, setCopyingFile] = useState(false)
  const [copyFileState, setCopyFileState] = useState<'idle' | 'copied' | 'error'>('idle')
  const [openingBrowser, setOpeningBrowser] = useState(false)
  const [browserLabel, setBrowserLabel] = useState('浏览器')
  const [fallbackSel, setFallbackSel] = useState<FallbackSelection | null>(null)
  const [asking, setAsking] = useState(false)
  const [question, setQuestion] = useState('')
  const askInputRef = useRef<HTMLInputElement>(null)
  const copyFileTimerRef = useRef<number | undefined>(undefined)
  const browserTimerRef = useRef<number | undefined>(undefined)

  useEffect(
    () => () => {
      window.clearTimeout(copyFileTimerRef.current)
      window.clearTimeout(browserTimerRef.current)
    },
    [],
  )

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.altKey && !e.ctrlKey && !e.metaKey && e.key.toLowerCase() === 's') {
        e.preventDefault()
        updateState({ mode: viewerState.mode === 'preview' ? 'source' : 'preview' })
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  // Fallback selection toolbar (only active when document did NOT consume __HTML_NOTES_HOST__)
  useEffect(() => {
    if (state.bridgeConsumed || state.mode !== 'preview' || state.phase !== 'ready') {
      setFallbackSel(null)
      setAsking(false)
      setQuestion('')
      return
    }
    if (!state.canAttach && !state.canMessage) return

    const onSelectionChange = () => {
      if (asking) return
      const sel = document.getSelection()
      if (!sel || sel.isCollapsed || sel.rangeCount === 0) {
        setFallbackSel(null)
        return
      }
      const text = sel.toString().trim()
      if (!text) {
        setFallbackSel(null)
        return
      }
      const rect = sel.getRangeAt(0).getBoundingClientRect()
      if (rect.width === 0 && rect.height === 0) {
        setFallbackSel(null)
        return
      }
      const top = Math.max(8, Math.min(window.innerHeight - 56, rect.bottom + 8))
      const left = Math.max(8, Math.min(window.innerWidth - 280, rect.left))
      setFallbackSel({ text, top, left })
    }

    const onMouseDown = (e: MouseEvent) => {
      if (asking && e.target !== chromeHost) {
        setAsking(false)
        setQuestion('')
        setFallbackSel(null)
      }
    }

    document.addEventListener('selectionchange', onSelectionChange)
    document.addEventListener('mousedown', onMouseDown)
    return () => {
      document.removeEventListener('selectionchange', onSelectionChange)
      document.removeEventListener('mousedown', onMouseDown)
    }
  }, [state.bridgeConsumed, state.mode, state.phase, state.canAttach, state.canMessage, asking])

  useEffect(() => {
    if (asking) {
      window.setTimeout(() => askInputRef.current?.focus(), 0)
    }
  }, [asking])

  const handleCopyFile = useCallback(async () => {
    if (copyingFile || !viewerState.html) return
    setCopyingFile(true)
    try {
      await copyCurrentFileToClipboard()
      setCopyFileState('copied')
    } catch (err) {
      console.error('[html-notes-preview] copy_file_to_clipboard failed:', err)
      setCopyFileState('error')
    } finally {
      setCopyingFile(false)
      window.clearTimeout(copyFileTimerRef.current)
      copyFileTimerRef.current = window.setTimeout(() => setCopyFileState('idle'), 1800)
    }
  }, [copyingFile])

  const handleOpenBrowser = useCallback(async () => {
    if (openingBrowser || !viewerState.html) return
    setOpeningBrowser(true)
    try {
      await openCurrentInBrowser()
      setBrowserLabel('已打开')
    } catch (err) {
      console.error('[html-notes-preview] open_in_browser failed:', err)
      setBrowserLabel('打开失败')
    } finally {
      setOpeningBrowser(false)
      window.clearTimeout(browserTimerRef.current)
      browserTimerRef.current = window.setTimeout(() => setBrowserLabel('浏览器'), 1800)
    }
  }, [openingBrowser])

  const handleFallbackAttach = useCallback(async () => {
    if (!fallbackSel) return
    const quoted = fallbackSel.text
      .split('\n')
      .map((line) => `> ${line}`)
      .join('\n')
    const title = document.title || state.fileName || 'HTML 文档'
    try {
      await app.updateModelContext({
        content: [{ type: 'text', text: `引用自《${title}》（${state.fileName}）：\n\n${quoted}` }],
      })
      document.getSelection()?.removeAllRanges()
      setFallbackSel(null)
    } catch (err) {
      console.error('[html-notes-preview] fallback attach failed:', err)
    }
  }, [fallbackSel, state.fileName])

  const handleFallbackSend = useCallback(async () => {
    const q = question.trim()
    if (!q || !fallbackSel) return
    const quoted = fallbackSel.text
      .split('\n')
      .map((line) => `> ${line}`)
      .join('\n')
    const title = document.title || state.fileName || 'HTML 文档'
    try {
      await app.sendMessage({
        role: 'user',
        content: [
          {
            type: 'text',
            text: `关于《${title}》（${state.fileName}）中的这段内容：\n\n${quoted}\n\n我的问题：\n${q}`,
          },
        ],
      })
      document.getSelection()?.removeAllRanges()
      setAsking(false)
      setQuestion('')
      setFallbackSel(null)
    } catch (err) {
      console.error('[html-notes-preview] fallback ask failed:', err)
    }
  }, [question, fallbackSel, state.fileName])

  const displayedSource = useMemo(() => {
    return state.sourceTab === 'markdown' && state.markdownSource !== null
      ? state.markdownSource
      : state.html
  }, [state.sourceTab, state.markdownSource, state.html])

  const sourceMeta = useMemo(() => {
    if (state.mode !== 'source') return ''
    const lines = displayedSource.split('\n').length
    const bytes = new TextEncoder().encode(displayedSource).length
    return `${lines.toLocaleString()} 行 · ${formatBytes(bytes)}`
  }, [state.mode, displayedSource])

  return (
    <I18nProvider locale="zh-CN">
      <div className="hp-root" data-theme={state.theme}>
        {state.phase === 'loading' && (
          <div className="hp-overlay">
            <Spinner size="md" aria-label={state.loadingTitle} />
            <p className="hp-overlay__title">{state.loadingTitle}</p>
          </div>
        )}

        {state.phase === 'error' && (
          <div className="hp-overlay">
            <p className="hp-overlay__title">{state.errorTitle}</p>
            <p className="hp-overlay__detail">{state.errorDetail}</p>
          </div>
        )}

        {state.phase === 'ready' && state.mode === 'source' && (
          <section className="hp-source" aria-label="源代码视图">
            <header className="hp-source__header">
              <div className="hp-source__info">
                <span className="hp-source__filename">{state.fileName || 'preview.html'}</span>
                <span className="hp-source__meta">{sourceMeta}</span>
              </div>
              <div className="hp-source__actions">
                {state.markdownSource !== null && (
                  <SegmentedControl
                    aria-label="源码内容切换"
                    size="sm"
                    selectedKey={state.sourceTab}
                    onSelectionChange={(key: Key) => {
                      if (key === 'markdown' || key === 'html') updateState({ sourceTab: key })
                    }}
                  >
                    <Segment id="markdown">Markdown 原文</Segment>
                    <Segment id="html">完整 HTML</Segment>
                  </SegmentedControl>
                )}
                <CopyButton value={displayedSource} label="复制" size="sm" variant="secondary" />
              </div>
            </header>
            <pre className="hp-source__body">{displayedSource}</pre>
          </section>
        )}

        {fallbackSel && !state.bridgeConsumed && state.mode === 'preview' && (
          <div
            className="hp-sel-anchor"
            style={{ top: fallbackSel.top, left: fallbackSel.left }}
            onMouseDown={(e) => {
              if ((e.target as HTMLElement).tagName !== 'INPUT') e.preventDefault()
            }}
          >
            <Toolbar variant="floating" size="sm" aria-label="划词操作" className="hp-floating">
              {!asking ? (
                <>
                  {state.canAttach && (
                    <Button
                      icon={<Quote size={14} />}
                      onPress={() => {
                        void handleFallbackAttach()
                      }}
                    >
                      引用到 {state.hostDisplayName}
                    </Button>
                  )}
                  {state.canMessage && (
                    <Button icon={<Send size={14} />} onPress={() => setAsking(true)}>
                      提问
                    </Button>
                  )}
                </>
              ) : (
                <>
                  <TextField
                    ref={askInputRef}
                    aria-label="输入问题"
                    placeholder="输入问题，Enter 发送…"
                    size="sm"
                    className="hp-sel-bar__input"
                    value={question}
                    onChange={setQuestion}
                    onKeyDown={(e) => {
                      if (e.key === 'Escape') {
                        e.preventDefault()
                        setAsking(false)
                        setQuestion('')
                        setFallbackSel(null)
                      } else if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
                        e.preventDefault()
                        void handleFallbackSend()
                      }
                    }}
                  />
                  <Button
                    variant="primary"
                    isDisabled={!question.trim()}
                    onPress={() => {
                      void handleFallbackSend()
                    }}
                  >
                    发送
                  </Button>
                  <Button
                    icon={<X size={14} />}
                    aria-label="取消"
                    onPress={() => {
                      setAsking(false)
                      setQuestion('')
                      setFallbackSel(null)
                    }}
                  />
                </>
              )}
            </Toolbar>
          </div>
        )}

        {state.phase !== 'loading' && (
          <div className="hp-toolbar-anchor">
            <Toolbar variant="floating" size="sm" aria-label="HTML 预览工具条" className="hp-floating">
              {!collapsed && (
                <>
                  <SegmentedControl
                    aria-label="视图切换"
                    size="sm"
                    selectedKey={state.mode}
                    onSelectionChange={(key: Key) => {
                      if (key === 'preview' || key === 'source') updateState({ mode: key })
                    }}
                  >
                    <Segment id="preview">预览</Segment>
                    <Segment id="source">源码</Segment>
                  </SegmentedControl>
                  <ToolbarSeparator />
                  <Button
                    icon={copyFileState === 'copied' ? <Check size={14} /> : <Copy size={14} />}
                    isPending={copyingFile}
                    onPress={() => {
                      void handleCopyFile()
                    }}
                  >
                    {copyFileState === 'copied' ? '已复制' : copyFileState === 'error' ? '复制失败' : '复制文件'}
                  </Button>
                  <Button
                    icon={<ArrowUpRight size={14} />}
                    isPending={openingBrowser}
                    onPress={() => {
                      void handleOpenBrowser()
                    }}
                  >
                    {browserLabel}
                  </Button>
                </>
              )}
              <Button
                icon={collapsed ? <Code size={14} /> : <Minus size={14} />}
                aria-label={collapsed ? '展开预览工具条' : '收起预览工具条'}
                onPress={() => setCollapsed((v) => !v)}
              />
            </Toolbar>
          </div>
        )}
      </div>
    </I18nProvider>
  )
}

// --- Bootstrap Shadow DOM root on documentElement (never cleared when mounting target HTML) ---
const chromeHost = document.createElement('div')
chromeHost.id = '__agy_html_notes_preview_chrome__'
chromeHost.style.cssText = 'all: initial; position: fixed; z-index: 2147483647; pointer-events: none; inset: 0;'
chromeHost.setAttribute('data-theme', viewerState.theme)
const shadow = chromeHost.attachShadow({ mode: 'open' })

const shadowCssEl = document.getElementById('__HP_SHADOW_CSS__')
const styleTag = document.createElement('style')
styleTag.textContent = shadowCssEl?.textContent ?? ''
shadow.appendChild(styleTag)

const mountPoint = document.createElement('div')
shadow.appendChild(mountPoint)
document.documentElement.appendChild(chromeHost)

createRoot(mountPoint).render(<ViewerChrome />)

// --- MCP App lifecycle ---
app.ontoolinput = ({ arguments: args }) => {
  const file = (args as { file?: FileArg } | undefined)?.file
  if (file?.resourceUri) {
    void loadFile(file)
  }
}

app.ontoolresult = (result) => {
  const file = (result.structuredContent as { file?: FileArg } | undefined)?.file
  if (file?.resourceUri) {
    void loadFile(file)
  }
}

app.onhostcontextchanged = (ctx) => {
  if (ctx.theme) setHostTheme(ctx.theme)
}

async function init() {
  try {
    await app.connect()
    const ctx = app.getHostContext()
    setHostTheme(ctx?.theme)
    connectReadyResolve()
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err)
    updateState({
      phase: 'error',
      errorTitle: '连接 Antigravity 失败',
      errorDetail: message,
    })
  }
}

void init()
