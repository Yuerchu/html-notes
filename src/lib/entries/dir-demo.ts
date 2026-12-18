import { XDemo } from '@/components/demo'
import { registerComponent, registerDirectiveMapper } from '@/lib/registry'
import { mapDemo } from '@/runtime/map-demo'

registerComponent('x-demo', XDemo)
registerDirectiveMapper('demo', (node, ctx) =>
  mapDemo(node, node.type === 'leafDirective' ? ctx.mdText(node) : undefined, ctx.opts, ctx.errors, ctx.warnings),
)
