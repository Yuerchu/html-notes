/**
 * 图片 / Mermaid 图的灯箱与「复制图片」共用的转换。
 *
 * Mermaid 的 SVG 根节点用 style 声明 --bg / --fg 等变量，值引用页面 token（var(--surface)…）。
 * 变成 <img> 之后读不到页面 CSS，这些引用全部失效 ⇒ 序列化前把根节点上声明的变量
 * 换成当前主题下算好的颜色；SVG 内部 <style> 由这些变量派生的部分照常生效。
 */

export interface FigureImage {
  src: string
  width: number
  height: number
}

const FIT_LONG_EDGE = 1600
const MAX_UPSCALE = 3

/** 读根节点 style 上声明的自定义属性名（--bg、--fg…） */
function declaredVars(svg: SVGSVGElement): string[] {
  const names: string[] = []
  for (let i = 0; i < svg.style.length; i++) {
    const name = svg.style.item(i)
    if (name.startsWith('--')) names.push(name)
  }
  return names
}

/** 页面上活着的 SVG → 自带配色、可单独显示的 data URI。 */
export function svgToImage(live: SVGSVGElement): FigureImage {
  const computed = getComputedStyle(live)
  const clone = live.cloneNode(true) as SVGSVGElement
  for (const name of declaredVars(live)) {
    // 自定义属性的计算值里 var() 已被代入，拿到的就是具体颜色
    // 算出来是空 = 页面上它本就无效（如 --accent: var(--accent) 自引用），删掉让 SVG 内部的 fallback 接手，与页面一致
    const value = computed.getPropertyValue(name).trim()
    if (value !== '') clone.style.setProperty(name, value)
    else clone.style.removeProperty(name)
  }
  const bg = computed.getPropertyValue('--bg').trim()
  if (bg !== '') clone.style.setProperty('background', bg)
  const box = live.viewBox.baseVal
  const width = box && box.width > 0 ? box.width : live.getBoundingClientRect().width
  const height = box && box.height > 0 ? box.height : live.getBoundingClientRect().height
  // 灯箱按图片固有尺寸显示、只缩不放 ⇒ 矢量图把固有尺寸放大到长边约 FIT_LONG_EDGE，
  // 打开即铺满视口；复制出的 PNG 也就是这个分辨率
  const scale = Math.min(MAX_UPSCALE, Math.max(1, FIT_LONG_EDGE / Math.max(width, height, 1)))
  clone.setAttribute('width', String(Math.round(width * scale)))
  clone.setAttribute('height', String(Math.round(height * scale)))
  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg')
  const xml = new XMLSerializer().serializeToString(clone)
  return {
    src: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(xml)}`,
    width: Math.round(width * scale),
    height: Math.round(height * scale),
  }
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error('图片解码失败'))
    img.src = src
  })
}

/** 任意图片 → PNG（剪贴板只认 image/png）。矢量图按 scale 放大栅格化，避免粘贴后发虚。 */
async function toPng(src: string, scale: number): Promise<Blob> {
  const img = await loadImage(src)
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(img.naturalWidth * scale))
  canvas.height = Math.max(1, Math.round(img.naturalHeight * scale))
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('canvas 不可用')
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('PNG 编码失败'))), 'image/png')
  })
}

/**
 * 把图片写进剪贴板。没有 execCommand 这类退路：沙箱 iframe、非安全上下文里会抛错，由调用方提示失败。
 * ClipboardItem 直接收 Promise——Safari 要求 write 在用户手势的同一拍里调用，不能先 await 再写。
 */
export async function copyImage(src: string, { vector = false }: { vector?: boolean } = {}): Promise<void> {
  // eslint-disable-next-line ui/no-direct-clipboard -- 图片复制，lib/copy 只管文字
  const clipboard = typeof navigator !== 'undefined' ? navigator.clipboard : undefined
  if (!clipboard?.write || typeof ClipboardItem === 'undefined') throw new Error('当前环境不支持复制图片')
  await clipboard.write([new ClipboardItem({ 'image/png': toPng(src, vector ? 2 : 1) })])
}
