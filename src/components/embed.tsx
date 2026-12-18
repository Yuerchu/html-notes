import { ArrowUpRight, Globe, Maximize2, Minimize, Play, TriangleAlert } from '@keyline-icons/react'
import { Button } from '@yuerchu/ui/components/button/button'
import { CopyButton } from '@yuerchu/ui/components/copy-button/copy-button'
import { Dialog, DialogFooter } from '@yuerchu/ui/components/dialog/dialog'
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { hostLimits, openInBrowserHint } from '@/lib/host'
import { usePrerender } from '@/runtime/prerender-context'
import './embed.css'

/**
 * 嵌入 HTML（`:::embed` 内联 / `::embed{src=…}` 引用文件）与外部网页（`::webpage`），0.7.0。
 *
 * 嵌入的 HTML 放进沙箱 iframe（srcdoc，不给 allow-same-origin、不给 allow-popups）：碰不到外层页面的
 * DOM、存储与样式，也不能自己开窗口。iframe 里注入一段「桥」脚本（CSP nonce 放行），负责：
 * - 主题：外层 postMessage 下发，子页面 <html> 上设 data-theme / 同名 class / color-scheme（不重载、不丢状态）
 * - 链接：拦下外部链接的点击交给外层，外层弹确认框写明「这是外部链接」，读者同意才打开
 * - Esc：转给外层退出全屏
 * 作者写了 scripts，读者点「运行交互演示」后才放开作者的脚本（CSP 换成 'unsafe-inline'）；没写或没同意时，
 * 作者的 <script> 去掉、内联事件被 CSP 拦下，只是静态预览。两种状态下都注入同一条 CSP：除 data:/blob:
 * 外不许任何请求（脚本里的 fetch 也拦），产物零外部请求。
 *
 * 高度固定 + 页内全屏：按内容自动撑高会和 100vh 布局形成正反馈、越撑越高（维护者需求文档实测）。
 */

/* ---------- 当前主题（跟随顶栏切换与系统偏好） ---------- */

const DARK_QUERY = '(prefers-color-scheme: dark)'

function subscribeTheme(callback: () => void): () => void {
  const media = window.matchMedia(DARK_QUERY)
  media.addEventListener('change', callback)
  const observer = new MutationObserver(callback)
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
  return () => {
    media.removeEventListener('change', callback)
    observer.disconnect()
  }
}

function getTheme(): 'light' | 'dark' {
  const explicit = document.documentElement.dataset['theme']
  if (explicit === 'light' || explicit === 'dark') return explicit
  return window.matchMedia(DARK_QUERY).matches ? 'dark' : 'light'
}

function useResolvedTheme(): 'light' | 'dark' {
  return useSyncExternalStore(subscribeTheme, getTheme, () => 'light')
}

/* ---------- srcdoc 生成 ---------- */

function csp(nonce: string, running: boolean): string {
  // 静态预览：只有带 nonce 的桥脚本能跑（作者脚本已去掉，内联事件被拦）；运行中：内联脚本全放开
  const script = running ? "'unsafe-inline'" : `'nonce-${nonce}'`
  return (
    `default-src 'none'; script-src ${script}; style-src 'unsafe-inline'; ` +
    'img-src data: blob:; font-src data:; media-src data: blob:'
  )
}

/** 桥：主题、外部链接确认、Esc。只用消息与外层通信（不同源，外层读不到里面） */
function bridge(nonce: string): string {
  return (
    `<script nonce="${nonce}">(function(){var r=document.documentElement;` +
    "function theme(t){r.setAttribute('data-theme',t);r.classList.remove('light','dark');r.classList.add(t);r.style.colorScheme=t}" +
    "addEventListener('message',function(e){var d=e.data;if(d&&d.type==='nv-theme')theme(d.theme)});" +
    "addEventListener('keydown',function(e){if(e.key==='Escape')parent.postMessage({type:'nv-escape'},'*')});" +
    // 捕获阶段拦链接：页内锚点（#…）照常跳；其余一律交给外层确认
    "addEventListener('click',function(e){var a=e.target&&e.target.closest?e.target.closest('a[href]'):null;if(!a)return;" +
    "var h=a.getAttribute('href')||'';if(h.charAt(0)==='#'||/^javascript:/i.test(h))return;" +
    "e.preventDefault();parent.postMessage({type:'nv-link',href:a.href},'*')},true)})()</script>"
  )
}

const HTML_TAG_RE = /<html\b[^>]*>/i
const HEAD_TAG_RE = /<head\b[^>]*>/i
const DOCTYPE_RE = /^\s*<!doctype[^>]*>/i

/** 从外层样式表抽取 @yuerchu/ui 的 @layer theme token（零重复体积，亮暗主题与外层同步） */
let cachedTokensCss: string | null = null
function extractThemeTokensCss(): string {
  if (cachedTokensCss !== null) return cachedTokensCss
  const parts: string[] = []
  try {
    for (const sheet of Array.from(document.styleSheets)) {
      let rules: CSSRuleList
      try {
        rules = sheet.cssRules
      } catch {
        continue
      }
      for (const rule of Array.from(rules)) {
        if (rule.cssText.startsWith('@layer theme')) parts.push(rule.cssText)
      }
    }
  } catch {
    // 忽略不可访问的样式表
  }
  cachedTokensCss = parts.join('\n')
  return cachedTokensCss
}

/**
 * 把 CSP / 主题 / @yuerchu/ui tokens / 默认样式 / 桥脚本注入作者的 HTML（只进 srcdoc，作者原文与 extract 不受影响）：
 * 主题属性写进作者自己的 <html>（没有就补一个）；meta/style/script 插在 <head> 开头（没有 head 就紧跟
 * <html>），必须留在 doctype 之后，否则子页面掉进怪异模式。
 */
function buildSrcdoc(source: string, theme: 'light' | 'dark', running: boolean, nonce: string): string {
  // BOM 会挤在 doctype 前面让子页面掉进怪异模式
  let doc = source.charCodeAt(0) === 0xfeff ? source.slice(1) : source
  // 静态预览去掉 <script>：反正不执行，留着浏览器会为每个被拦的脚本在控制台记一条错误
  if (!running) doc = doc.replace(/<script\b[\s\S]*?<\/script\s*>/gi, '')
  const tokensCss = extractThemeTokensCss()
  const head =
    `<meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${csp(nonce, running)}">` +
    `<style>${tokensCss}\n:root{color-scheme:${theme};--font-sans:system-ui,-apple-system,'PingFang SC','Hiragino Sans GB','Microsoft YaHei',sans-serif;--font-mono:ui-monospace,'SF Mono',Consolas,monospace;font-family:var(--font-sans)}` +
    `body{margin:0;padding:12px;background:var(--background,transparent);color:var(--text,inherit)}</style>` +
    bridge(nonce)
  // data-theme 紧跟 <html，排在作者属性前面（重复属性以第一个为准）；作者没写 class 才补同名 class
  const themeAttrs = (tag: string): string =>
    ` data-theme="${theme}"` + (/\sclass\s*=/i.test(tag) ? '' : ` class="${theme}"`)
  if (HTML_TAG_RE.test(doc)) {
    doc = doc.replace(HTML_TAG_RE, (t) => `<html${themeAttrs(t)}${t.slice('<html'.length)}`)
  } else {
    const doctype = doc.match(DOCTYPE_RE)?.[0] ?? ''
    doc = `${doctype}<html${themeAttrs('')}>${doc.slice(doctype.length)}`
  }
  if (HEAD_TAG_RE.test(doc)) return doc.replace(HEAD_TAG_RE, (t) => t + head)
  return doc.replace(HTML_TAG_RE, (t) => t + head)
}

function randomNonce(): string {
  const bytes = new Uint8Array(12)
  crypto.getRandomValues(bytes)
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
}

/* ---------- 外部链接确认框（嵌入页面里点的链接 / 网页卡片共用） ---------- */

function ExternalLinkDialog({ href, from, onClose }: { href: string | null; from: string; onClose: () => void }) {
  const host = hostLimits()
  return (
    <Dialog
      isOpen={href !== null}
      onOpenChange={(open) => {
        if (!open) onClose()
      }}
      heading="打开外部链接？"
      description={`「${from}」里的链接指向外部网站，打开后会离开这份文档。`}
      size="sm"
    >
      <p className="nv-link-dialog__url">{href}</p>
      {!host.popups && (
        <p className="nv-link-dialog__note">{host.name ?? '当前环境'}里无法直接打开链接：复制地址，粘贴到浏览器里打开。</p>
      )}
      <DialogFooter>
        <Button variant="secondary" onPress={onClose}>
          取消
        </Button>
        <CopyButton value={href ?? ''} label="复制链接" variant="secondary" />
        {host.popups && (
          <Button
            onPress={() => {
              if (href !== null) window.open(href, '_blank', 'noopener,noreferrer')
              onClose()
            }}
          >
            打开
          </Button>
        )}
      </DialogFooter>
    </Dialog>
  )
}

/* ---------- 嵌入 HTML ---------- */

export function XEmbed({
  title,
  summary,
  height,
  scripts,
  html,
  src,
}: {
  title?: string
  summary?: string
  height: string
  scripts?: string
  /** 容器形态：原文就在这里 */
  html?: string
  /** 叶子形态：原文在 prerender.embeds[src] */
  src?: string
}) {
  const prerender = usePrerender()
  const source = html ?? (src !== undefined ? prerender.embeds?.[src]?.html : undefined)
  if (source === undefined) throw new Error(`内嵌页面「${src ?? title ?? ''}」的内容缺失——请联系发送者用配套 CLI 重新生成`)
  const label = title ?? '内嵌页面'

  const theme = useResolvedTheme()
  const allowable = scripts === 'true'
  const [running, setRunning] = useState(false)
  const [full, setFull] = useState(false)
  const [link, setLink] = useState<string | null>(null)
  const frameRef = useRef<HTMLIFrameElement>(null)
  // srcdoc 只在内容或运行状态变化时重建；主题靠消息下发，换主题不重载、不丢状态
  const srcdoc = useMemo(() => buildSrcdoc(source, getTheme(), running, randomNonce()), [source, running])

  const sendTheme = (): void => {
    frameRef.current?.contentWindow?.postMessage({ type: 'nv-theme', theme: getTheme() }, '*')
  }
  useEffect(sendTheme, [theme])

  // 来自 iframe 的消息：只认自己这个 iframe（event.source 比对）
  useEffect(() => {
    const onMessage = (e: MessageEvent): void => {
      if (e.source !== frameRef.current?.contentWindow) return
      const data = e.data as { type?: unknown; href?: unknown } | null
      if (data?.type === 'nv-escape') setFull(false)
      if (data?.type === 'nv-link' && typeof data.href === 'string' && /^(https?|mailto|tel):/i.test(data.href)) {
        setLink(data.href)
      }
    }
    window.addEventListener('message', onMessage)
    return () => window.removeEventListener('message', onMessage)
  }, [])

  // 全屏：页内覆盖层（飞书预览里开不了新窗口）；Esc 退出（焦点在 iframe 里时由桥脚本转发）
  useEffect(() => {
    if (!full) return
    const onKey = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') setFull(false)
    }
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = prevOverflow
      window.removeEventListener('keydown', onKey)
    }
  }, [full])

  return (
    <figure className="nv-embed" data-fullscreen={full || undefined}>
      <figcaption className="nv-embed__bar nv-print-hidden">
        <span className="nv-embed__title">{label}</span>
        {running && <span className="nv-embed__note">脚本运行中</span>}
        <span className="nv-embed__actions">
          <Button
            size="sm"
            variant="ghost"
            icon={full ? <Minimize size={14} /> : <Maximize2 size={14} />}
            onPress={() => setFull((v) => !v)}
          >
            {full ? '退出全屏' : '全屏'}
          </Button>
        </span>
      </figcaption>
      {allowable && !running ? (
        <div className="nv-embed__consent nv-print-hidden">
          {summary !== undefined && <p className="nv-embed__consent-summary">{summary}</p>}
          <p className="nv-embed__consent-text">
            <TriangleAlert size={16} aria-hidden />
            这段内容带脚本，确认后才会运行（在隔离的沙箱里，读不到本页面，也不能联网）
          </p>
          <Button size="sm" icon={<Play size={14} />} onPress={() => setRunning(true)}>
            运行交互演示
          </Button>
        </div>
      ) : (
        <div className="nv-embed__stage" style={full ? undefined : { height: Number(height) }}>
          <iframe
            ref={frameRef}
            // 切换「运行」时换 key：CSP 在 srcdoc 里，换文档最干净
            key={running ? 'run' : 'static'}
            className="nv-embed__frame"
            title={label}
            srcDoc={srcdoc}
            sandbox="allow-scripts"
            referrerPolicy="no-referrer"
            onLoad={sendTheme}
          />
        </div>
      )}
      <div className="nv-embed__print">
        <strong>{label}</strong>
        {summary !== undefined && <span>{summary}</span>}
        <span className="nv-embed__print-note">交互演示，打印稿不含</span>
      </div>
      <ExternalLinkDialog href={link} from={label} onClose={() => setLink(null)} />
    </figure>
  )
}

/* ---------- 外部网页 ---------- */

export function XWebpage({ src, title, height }: { src: string; title: string; height: string }) {
  const host = useMemo(hostLimits, [])
  const [loaded, setLoaded] = useState(false)
  // 宿主事先已知不让嵌（UA）→ 一开始就说明；未知宿主点了「加载」后被 CSP 拦下 → 收到违规事件再说明
  const [blocked, setBlocked] = useState(!host.externalFrames)
  const [link, setLink] = useState<string | null>(null)
  const url = useMemo(() => new URL(src), [src])

  useEffect(() => {
    if (!loaded) return
    const onViolation = (e: SecurityPolicyViolationEvent): void => {
      if (e.violatedDirective.startsWith('frame-src') && e.blockedURI.startsWith(url.origin)) setBlocked(true)
    }
    document.addEventListener('securitypolicyviolation', onViolation)
    return () => document.removeEventListener('securitypolicyviolation', onViolation)
  }, [loaded, url])

  return (
    <figure className="nv-embed nv-webpage">
      <figcaption className="nv-embed__bar">
        <Globe size={16} aria-hidden className="nv-webpage__icon" />
        <span className="nv-embed__title">{title}</span>
        <span className="nv-webpage__host">{url.host}</span>
        {host.popups && (
          <Button size="sm" variant="ghost" iconRight={<ArrowUpRight size={14} />} onPress={() => setLink(src)}>
            新窗口打开
          </Button>
        )}
      </figcaption>
      {blocked ? (
        <div className="nv-webpage__placeholder" style={{ minHeight: Math.min(Number(height), 220) }}>
          <p className="nv-webpage__hint">{host.name ?? '当前环境'}不能嵌入外部网页。</p>
          <p className="nv-webpage__fine">{openInBrowserHint(host)}也可以复制下面的地址，粘贴到浏览器里打开。</p>
          <p className="nv-webpage__url">{src}</p>
          <CopyButton value={src} label="复制地址" size="sm" variant="secondary" />
        </div>
      ) : loaded ? (
        <iframe
          className="nv-embed__frame"
          title={title}
          src={src}
          // 对方网页与本页不同源，给它自己的同源权限无碍；不给 top-navigation / popups，不能把本页带走
          sandbox="allow-scripts allow-same-origin allow-forms"
          referrerPolicy="no-referrer"
          loading="lazy"
          style={{ height: Number(height) }}
        />
      ) : (
        <div className="nv-webpage__placeholder nv-print-hidden" style={{ minHeight: Math.min(Number(height), 220) }}>
          <p className="nv-webpage__hint">这里嵌入了一个外部网页。加载后会联网访问 {url.host}。</p>
          <Button size="sm" variant="secondary" onPress={() => setLoaded(true)}>
            加载网页
          </Button>
          <p className="nv-webpage__fine">如果加载后是空白或提示拒绝连接，说明该网站不允许被嵌入，请用新窗口打开。</p>
        </div>
      )}
      <span className="nv-webpage__print">外部网页：{src}</span>
      <ExternalLinkDialog href={link} from={title} onClose={() => setLink(null)} />
    </figure>
  )
}
