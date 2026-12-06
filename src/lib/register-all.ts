/**
 * dev / fat 模板路径的全量注册：静态 import 全部 entry（副作用注册），
 * 行为与按需装配前的单体版本等同。生产 chunk 路径**永不** import 本文件
 * （build-lib 的 rollup input 只含 entries/*，boot 依赖图不经过这里）。
 * 注意不 import entries/boot——mount 由 main.tsx 自己带 fixtures 调用。
 */
import './entries/notes-base'
import './entries/report-base'
import './entries/dir-tldr'
import './entries/dir-tabs'
import './entries/dir-checklist'
import './entries/dir-faq'
import './entries/dir-flow'
import './entries/dir-compare'
import './entries/dir-steps'
import './entries/dir-inline'
import './entries/dir-icon'
import './entries/dir-table'
import './entries/dir-form'
import './entries/dir-embed'
import './entries/dir-math'
import './entries/dir-mermaid'
import './entries/page-toc'
import './entries/form-select'
import './entries/form-segment'
import './entries/form-radio'
import './entries/form-checkbox'
import './entries/form-switch'
import './entries/form-slider'
import './entries/form-number'
import './entries/code-block'
import './entries/sec-kpi-row'
import './entries/sec-bar-monthly'
import './entries/sec-lorenz'
import './entries/sec-ranking'
import './entries/sec-heatmap'
import './entries/sec-tabs'
import './entries/sec-table'
import './entries/sec-avatars'
import './entries/sec-markdown'
import './entries/grammar/bash'
import './entries/grammar/c'
import './entries/grammar/cpp'
import './entries/grammar/css'
import './entries/grammar/diff'
import './entries/grammar/docker'
import './entries/grammar/html'
import './entries/grammar/ini'
import './entries/grammar/javascript'
import './entries/grammar/json'
import './entries/grammar/powershell'
import './entries/grammar/python'
import './entries/grammar/rust'
import './entries/grammar/sql'
import './entries/grammar/toml'
import './entries/grammar/tsx'
import './entries/grammar/typescript'
import './entries/grammar/yaml'
import { provideIconData } from '@/highlight/file-icon'
import { DEFAULT_ICON, FILE_EXTENSIONS, FILE_NAMES, ICON_SVG } from '@/highlight/icons.generated'

provideIconData({
  fileNames: FILE_NAMES,
  fileExtensions: FILE_EXTENSIONS,
  defaultIcon: DEFAULT_ICON,
  iconSvg: ICON_SVG,
})
