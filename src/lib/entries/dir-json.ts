import { XJson } from '@/components/json-view'
import { registerComponent, registerDirectiveMapper } from '@/lib/registry'
import { mapJson } from '@/runtime/map-prose'

registerComponent('x-json', XJson)
registerDirectiveMapper('json', (node, ctx) => mapJson(node, ctx.errors))
