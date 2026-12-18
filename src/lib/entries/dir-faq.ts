import { XFaq, XQa } from '@/components/faq'
import { registerComponent, registerDirectiveMapper } from '@/lib/registry'
import { mapFaq } from '@/runtime/map-prose'

registerComponent('x-faq', XFaq)
registerComponent('x-qa', XQa)
registerDirectiveMapper('faq', (node, ctx) => mapFaq(node, ctx.errors))
