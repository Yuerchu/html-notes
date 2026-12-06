import { createContext, useContext } from 'react'
import { emptyPrerender, type Prerender } from './directives'

/** payload.prerender 下发给 markdown 管线（mapper 查表用）；dev fixture 同样经此注入。 */
const PrerenderContext = createContext<Prerender>(emptyPrerender())

export const PrerenderProvider = PrerenderContext.Provider

export function usePrerender(): Prerender {
  return useContext(PrerenderContext)
}
