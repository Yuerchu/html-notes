import { createContext, useContext } from 'react'
import type { NotesFrontmatter } from './directives'

const NotesContext = createContext<NotesFrontmatter | null>(null)

export const NotesProvider = NotesContext.Provider

export function useNotes(): NotesFrontmatter {
  const value = useContext(NotesContext)
  if (!value) throw new Error('useNotes 必须在 NotesProvider 内使用')
  return value
}
