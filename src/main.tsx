/**
 * dev / fat 模板入口（index.html 指向这里）。生产 chunk 路径的入口是
 * src/lib/entries/boot.ts——依赖图不经过本文件与 register-all。
 */
import '@/lib/register-all'
import { mount } from '@/boot/app'
import type { Payload } from '@/runtime/directives'
import { readPayload } from '@/runtime/payload'
import './index.dev.css'

let override: Payload | undefined
if (import.meta.env.DEV) {
  try {
    if (readPayload().mode === 'placeholder') {
      // DEV 且模板未注入 → fixtures 顶替；?fixture=report 切报表
      override =
        new URLSearchParams(location.search).get('fixture') === 'report'
          ? (await import('@/fixtures/report')).fixturePayload
          : (await import('@/fixtures/notes')).fixturePayload
    }
  } catch {
    // payload 损坏交给 mount 内部的错误路径展示
  }
}

mount(override)
