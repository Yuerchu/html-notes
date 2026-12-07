import { XForm } from '@/components/form/form'
import { mapForm } from '@/form/map-form'
import { registerComponent, registerDirectiveMapper } from '@/lib/registry'

registerComponent('x-form', XForm)
registerDirectiveMapper('form', (node, ctx) => mapForm(node, ctx.errors, ctx.warnings))
