import { Tab, TabList, TabPanel, Tabs } from '@yuerchu/ui/components/tabs/tabs'
import { Children, isValidElement, type ReactElement, type ReactNode } from 'react'
import './tabs.css'

interface TabProps {
  label: string
  children?: ReactNode
}

/**
 * `::::tabs` + 内嵌 `:::tab{label="..."}` → yuerchu-ui Tabs（RAC，键盘导航免费）。
 * x-tab 元素只作数据载体，由 XTabs 拆出 label 与内容组装。
 */
export function XTabs({ children }: { children?: ReactNode }) {
  const tabs = Children.toArray(children).filter(
    (c): c is ReactElement<TabProps> => isValidElement(c) && c.type === XTab,
  )
  return (
    <NvTabs label="切换场景" tabs={tabs.map((t) => ({ label: t.props.label, content: t.props.children }))} />
  )
}

/** 数据载体：渲染交给 XTabs，自身不输出 DOM。 */
export function XTab(_props: TabProps) {
  return null
}

/**
 * notes 的 `::::tabs` 与报表的 tabs section 共用。面板 shouldForceMount：非激活面板带
 * data-inert 留在 DOM（页内搜索与 Ctrl+F 能找到），屏幕上由 tabs.css 隐藏，打印时全部展开
 * 并显示 label 小标题。
 */
export function NvTabs({ label, tabs }: { label: string; tabs: { label: string; content: ReactNode }[] }) {
  return (
    <Tabs className="nv-tabs">
      <TabList aria-label={label}>
        {tabs.map((tab, i) => (
          <Tab key={i} id={String(i)}>
            {tab.label}
          </Tab>
        ))}
      </TabList>
      {tabs.map((tab, i) => (
        <TabPanel key={i} id={String(i)} shouldForceMount className="nv-tabs__panel">
          <div className="nv-tabs__print-label">{tab.label}</div>
          {tab.content}
        </TabPanel>
      ))}
    </Tabs>
  )
}
