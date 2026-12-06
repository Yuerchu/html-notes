import { FigureFrame } from './figure-frame'

/**
 * 图片：mapper 把 CLI 内联好的 data URI 挂在 data-src（绕开 react-markdown 对
 * data: 协议的清洗），这里读回作 src。外层用 span 而非 figure——`![]()` 位于
 * <p> 内，块级 figure 会触发 DOM 嵌套告警。点图打开灯箱，工具条可复制图片。
 */
export function XImage({
  alt,
  title,
  'data-src': dataSrc,
  'data-asset': asset,
}: {
  node?: unknown
  alt?: string
  title?: string
  src?: string
  'data-src'?: string
  'data-asset'?: string
}) {
  const src = dataSrc ?? ''
  const name = alt !== undefined && alt !== '' ? alt : (title ?? asset ?? '图片')
  return (
    <FigureFrame
      as="span"
      className="x-img"
      alt={name}
      vector={src.startsWith('data:image/svg')}
      getImage={() => ({ src, width: 0, height: 0 })}
      after={alt !== undefined && alt !== '' && <span className="x-img__caption">{alt}</span>}
    >
      <img src={src} alt={alt ?? ''} title={title} loading="lazy" className="x-img__img" />
    </FigureFrame>
  )
}
