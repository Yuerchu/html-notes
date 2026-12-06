import remarkMath from 'remark-math'
import { XMath } from '@/components/math'
import { registerComponent, registerRemarkPlugin } from '@/lib/registry'

// 只带 remark-math 的语法部分；katex 由 CLI 侧预渲染，build-lib 断言 chunk 内不含 katex
registerRemarkPlugin('math', remarkMath)
registerComponent('x-math', XMath)
