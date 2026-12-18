import { XTimeline } from '@/components/timeline'
import { registerComponent, registerDirectiveMapper } from '@/lib/registry'
import { mapTimeline } from '@/runtime/map-prose'

registerComponent('x-timeline', XTimeline)
registerDirectiveMapper('timeline', (node, ctx) => mapTimeline(node, ctx.errors))
