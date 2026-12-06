import type { ComponentType } from 'react'
import { getSection } from '@/lib/registry'
import type { Section } from './schema'

/**
 * section 分发器（report-page 与 sec-tabs 递归共用）。
 * kind → registry 取渲染器，未装配即 throw（RenderBoundary 接成错误页）。
 */
export function RenderSection({ section }: { section: Section }) {
  const Renderer = getSection(section.kind) as ComponentType<{ section: Section }>
  return <Renderer section={section} />
}
