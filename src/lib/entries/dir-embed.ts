import { XEmbed, XWebpage } from '@/components/embed'
import { registerComponent, registerDirectiveMapper } from '@/lib/registry'
import { mapEmbed, mapWebpage } from '@/runtime/map-embed'

registerComponent('x-embed', XEmbed)
registerComponent('x-webpage', XWebpage)
registerDirectiveMapper('embed', (node, ctx) =>
  mapEmbed(node, node.type === 'leafDirective' ? ctx.mdText(node) : undefined, ctx.opts, ctx.errors, ctx.warnings),
)
registerDirectiveMapper('webpage', (node, ctx) => mapWebpage(node, ctx.mdText(node), ctx.errors, ctx.warnings))
