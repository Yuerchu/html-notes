import { XDl, XDlItem } from '@/components/dl'
import { registerComponent, registerDirectiveMapper } from '@/lib/registry'
import { mapDl } from '@/runtime/map-prose'

registerComponent('x-dl', XDl)
registerComponent('x-dl-item', XDlItem)
registerDirectiveMapper('dl', (node, ctx) => mapDl(node, ctx.errors))
