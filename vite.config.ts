import path from 'node:path'
import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { viteSingleFile } from 'vite-plugin-singlefile'

const rootDir = path.dirname(fileURLToPath(import.meta.url))

export default defineConfig({
  plugins: [react(), viteSingleFile()],
  resolve: {
    alias: {
      '@': path.resolve(rootDir, './src'),
    },
  },
  // @yuerchu/ui 以 TS 源码分发（组件各自 import .css），不走依赖预构建，按源码处理。
  // 被排除的包里的裸导入不会被自动发现，它用到的 npm 依赖（含 CJS 的传递依赖）要显式预构建
  optimizeDeps: {
    exclude: ['@yuerchu/ui'],
    include: [
      'react-aria',
      'react-aria-components',
      'react-stately',
      'react-aria/private/live-announcer/LiveAnnouncer',
      'motion',
      'motion/react',
      'd3-scale',
      'd3-shape',
      '@internationalized/date',
      '@number-flow/react',
    ].map((dep) => `@yuerchu/ui > ${dep}`),
  },
  build: {
    // 单文件模板：全部资产内联。
    cssCodeSplit: false,
    assetsInlineLimit: Number.MAX_SAFE_INTEGER,
  },
})
