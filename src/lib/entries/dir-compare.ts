import { XBad, XCompare, XGood } from '@/components/compare'
import { registerComponent } from '@/lib/registry'

registerComponent('x-compare', XCompare)
registerComponent('x-good', XGood)
registerComponent('x-bad', XBad)
