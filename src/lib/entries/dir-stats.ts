import { XStats } from '@/components/stats'
import { registerComponent, registerDirectiveMapper } from '@/lib/registry'
import { mapStats } from '@/runtime/map-prose'

registerComponent('x-stats', XStats)
registerDirectiveMapper('stats', (node, ctx) => mapStats(node, ctx.errors))
