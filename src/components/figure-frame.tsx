import { Image as ImageIcon, Maximize2 } from '@keyline-icons/react'
import { Button } from '@yuerchu/ui/components/button/button'
import { CopyButton } from '@yuerchu/ui/components/copy-button/copy-button'
import { ImageViewer } from '@yuerchu/ui/components/image-viewer/image-viewer'
import { announce } from '@yuerchu/ui/lib/announce'
import { AlertIcon, CheckIcon } from '@yuerchu/ui/lib/icons'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Button as AriaButton } from 'react-aria-components'
import { copyImage, type FigureImage } from '@/lib/figure-image'
import './figure-frame.css'

type CopyState = 'idle' | 'copied' | 'error'

/** 复制图片按钮：外观与 CopyButton 一致（图标三态叠放），失败时 assertive 播报。 */
function CopyImageButton({ getSrc, vector, iconOnly }: { getSrc: () => string; vector: boolean; iconOnly?: boolean }) {
  const [state, setState] = useState<CopyState>('idle')
  const timer = useRef<number | undefined>(undefined)
  useEffect(() => () => window.clearTimeout(timer.current), [])
  const label = '复制图片'
  const text = state === 'copied' ? '已复制' : state === 'error' ? '复制失败' : label
  return (
    <Button
      variant="ghost"
      size="sm"
      aria-label={label}
      className="ui-copy-button"
      data-state={state}
      icon={state === 'copied' ? <CheckIcon /> : state === 'error' ? <AlertIcon /> : <ImageIcon size={16} />}
      onPress={() => {
        window.clearTimeout(timer.current)
        const settle = (next: CopyState) => {
          setState(next)
          timer.current = window.setTimeout(() => setState('idle'), 1600)
        }
        copyImage(getSrc(), { vector }).then(
          () => {
            settle('copied')
            announce('图片已复制')
          },
          (e: unknown) => {
            settle('error')
            announce(`复制图片失败：${e instanceof Error ? e.message : String(e)}`, 'assertive')
          },
        )
      }}
    >
      {iconOnly ? undefined : text}
    </Button>
  )
}

export interface FigureFrameProps {
  /** 包裹元素：图片在 <p> 里只能用 span，Mermaid 是块级 div */
  as: 'span' | 'div'
  className: string
  /** 点开时才取图（Mermaid 要按当前主题现算） */
  getImage: () => FigureImage
  /** 灯箱标题与读屏描述 */
  alt: string
  /** 矢量图：复制时 2 倍栅格化 */
  vector: boolean
  /** Mermaid 源码：有则多一个「复制源码」 */
  source?: string
  children: ReactNode
  /** 放在可点区域之后的内容（图注） */
  after?: ReactNode
}

/** 图片 / Mermaid 的外框：点图打开灯箱；悬停或聚焦时右上角出现放大、复制操作。 */
export function FigureFrame({ as: Tag, className, getImage, alt, vector, source, children, after }: FigureFrameProps) {
  const [image, setImage] = useState<FigureImage | null>(null)
  const open = () => setImage(getImage())
  // 灯箱打开期间主题可能被切换——复制时重新取，保证复制出的就是当前主题
  const currentSrc = () => getImage().src

  return (
    <Tag className={`nv-figure ${className}`}>
      <AriaButton className="nv-figure__open" aria-label={`放大查看：${alt}`} onPress={open}>
        {children}
      </AriaButton>
      <span className="nv-figure__tools nv-print-hidden">
        {source !== undefined && <CopyButton value={source} label="复制源码" iconOnly variant="ghost" size="sm" />}
        <CopyImageButton getSrc={currentSrc} vector={vector} iconOnly />
        <Button variant="ghost" size="sm" aria-label="放大查看" icon={<Maximize2 size={16} />} onPress={open} />
      </span>
      {after}
      <ImageViewer
        images={image ? [{ id: 'figure', src: image.src, alt, title: alt }] : []}
        isOpen={image !== null}
        onOpenChange={(value) => {
          if (!value) setImage(null)
        }}
        actions={() => (
          <>
            {source !== undefined && <CopyButton value={source} label="复制源码" variant="ghost" size="sm" />}
            <CopyImageButton getSrc={currentSrc} vector={vector} />
          </>
        )}
      />
    </Tag>
  )
}
