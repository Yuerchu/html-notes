import { XDiff } from '@/components/diff'
import { registerComponent, registerDirectiveMapper } from '@/lib/registry'
import { mapDiff } from '@/runtime/map-prose'

registerComponent('x-diff', XDiff)
registerDirectiveMapper('diff', (node, ctx) => mapDiff(node, ctx.errors))
