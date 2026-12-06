import { Search } from '@keyline-icons/react'
import { Button } from '@yuerchu/ui/components/button/button'
import { CommandPalette } from '@yuerchu/ui/components/command-palette/command-palette'
import { Kbd } from '@yuerchu/ui/components/kbd/kbd'
import { MenuItem, MenuSection } from '@yuerchu/ui/components/menu/menu'
import { useCallback, useMemo, useState } from 'react'
import type { Key } from 'react-aria-components'
import { buildSearchIndex, matchTokens, revealEntry, snippet, tokenize, type SearchEntry } from '@/runtime/search-index'
import './search-command.css'

/**
 * 页内搜索（yuerchu-ui CommandPalette）：Cmd/Ctrl+K（面板自带快捷键）或顶栏按钮打开，
 * 索引在打开时从 <main> DOM 抽取；多关键词 AND；结果分「标题 / 正文」两组；
 * 回车/点击跳转并临时高亮目标。传了 onInputChange，面板不在本地再筛——过滤由本组件完成。
 */

const IS_MAC = typeof navigator !== 'undefined' && /mac|iphone|ipad/i.test(navigator.platform)
const BODY_CAP = 50

export function SearchCommand() {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [index, setIndex] = useState<SearchEntry[]>([])

  const onOpenChange = useCallback((next: boolean) => {
    if (next) {
      setIndex(buildSearchIndex(document.querySelector('main')))
      setQuery('')
    }
    setOpen(next)
  }, [])

  const tokens = useMemo(() => tokenize(query), [query])
  const headings = useMemo(
    () => index.filter((e) => e.kind === 'heading' && matchTokens(e.text, tokens)),
    [index, tokens],
  )
  const bodies = useMemo(
    () =>
      tokens.length === 0
        ? []
        : index.filter((e) => e.kind === 'body' && matchTokens(e.text, tokens)).slice(0, BODY_CAP),
    [index, tokens],
  )

  const jump = (key: Key): void => {
    const e = index.find((x) => x.id === String(key))
    // 等面板关闭、还原焦点与解除 body 滚动锁之后再滚
    if (e) window.setTimeout(() => revealEntry(e), 60)
  }

  return (
    <>
      <Button variant="ghost" size="sm" icon={<Search size={16} />} onPress={() => onOpenChange(true)}>
        <span className="nv-search__label">搜索</span>
        <Kbd className="nv-search__kbd" keys={[IS_MAC ? '⌘' : 'Ctrl', 'K']} />
      </Button>
      <CommandPalette
        isOpen={open}
        onOpenChange={onOpenChange}
        inputValue={query}
        onInputChange={setQuery}
        onAction={jump}
        aria-label="搜索本页"
        placeholder="搜索标题或正文，空格分隔多个关键词"
      >
        {headings.length > 0 && (
          <MenuSection header="标题">
            {headings.map((e) => (
              <MenuItem key={e.id} id={e.id} textValue={e.text}>
                <span className="nv-search__heading" style={{ paddingLeft: (e.level - 1) * 12 }}>
                  {e.text}
                </span>
              </MenuItem>
            ))}
          </MenuSection>
        )}
        {bodies.length > 0 && (
          <MenuSection header="正文">
            {bodies.map((e) => {
              const s = snippet(e.text, tokens)
              return (
                <MenuItem
                  key={e.id}
                  id={e.id}
                  textValue={e.text}
                  description={e.headingText !== null ? e.headingText : undefined}
                >
                  <span className="nv-search__snippet">
                    {s.before}
                    <mark className="nv-search__hit">{s.hit}</mark>
                    {s.after}
                  </span>
                </MenuItem>
              )
            })}
          </MenuSection>
        )}
      </CommandPalette>
    </>
  )
}
