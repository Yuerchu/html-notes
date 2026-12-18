// 由 scripts/gen-ui-catalog.mjs 自动生成，请勿手改。
// 仅限 cli/ 与构建脚本 import；严禁进入浏览器 chunk（build-lib.mjs 强制断言）。

export interface UiPropMeta {
  name: string
  type: string
  values?: string[]
  required?: boolean
  default?: string
  description?: string
}

export interface UiExportMeta {
  name: string
  description?: string
  props: UiPropMeta[]
}

export interface UiComponentMeta {
  slug: string
  category: string
  summary: string
  exports: UiExportMeta[]
}

export const UI_CATALOG: Record<string, UiComponentMeta> = {
  "card": {
    "slug": "card",
    "category": "展示",
    "summary": "用于将标题、说明、正文与底部操作组织在统一的带边框容器内，支持整卡点击跳转。",
    "exports": [
      {
        "name": "Card",
        "description": "卡片容器组件。传入 `heading` 时以 `article` 语义承载并关联标题，传入 `href` 时支持整卡点击跳转与悬停反馈。",
        "props": [
          {
            "name": "heading",
            "type": "ReactNode",
            "description": "卡片标题。"
          },
          {
            "name": "headingLevel",
            "type": "1 | 2 | 3 | 4",
            "default": "3",
            "description": "标题语义层级，按页面大纲结构选择；整页仅有一张主卡片（如登录页）时可设为 `1`。"
          },
          {
            "name": "description",
            "type": "ReactNode",
            "description": "标题下方的补充说明。"
          },
          {
            "name": "actions",
            "type": "ReactNode",
            "description": "标题右侧的操作区，例如“更多”菜单按钮。"
          },
          {
            "name": "children",
            "type": "ReactNode",
            "description": "卡片正文内容。"
          },
          {
            "name": "footer",
            "type": "ReactNode",
            "description": "底部区域，例如操作按钮行或更新时间，上方带分隔线。"
          },
          {
            "name": "href",
            "type": "string",
            "description": "整卡跳转地址（需同时传入 `heading`）。标题会作为整张卡片的语义链接，内部按钮与链接仍可独立点击。"
          },
          {
            "name": "ref",
            "type": "Ref<HTMLElement>",
            "description": "根元素引用。"
          }
        ]
      }
    ]
  },
  "stack": {
    "slug": "stack",
    "category": "布局",
    "summary": "沿纵向或横向排布一组相邻元素，并将间距档位限制在设计规范的 `--space-*` 序列内。 适用于表单字段组、按钮栏、标题与正文堆叠以及示例代码中的弹性排布，替代内联 `style={{ display: \"flex\" }}`。",
    "exports": [
      {
        "name": "Stack",
        "description": "一维弹性布局原语，用类型系统约束间距只能取 `--space-*` 规范档位。",
        "props": [
          {
            "name": "children",
            "type": "ReactNode",
            "description": "内部排列的子元素。"
          },
          {
            "name": "direction",
            "type": "StackDirection",
            "default": "\"vertical\"",
            "description": "排列方向：纵向堆叠（`vertical`）或横向排列（`horizontal`）。"
          },
          {
            "name": "gap",
            "type": "SpaceScale",
            "default": "3",
            "description": "子元素之间的间距档位，严格对应 `--space-1` 至 `--space-16` 十个规范 token。"
          },
          {
            "name": "align",
            "type": "StackAlign",
            "description": "交叉轴对齐方式。"
          },
          {
            "name": "justify",
            "type": "StackJustify",
            "description": "主轴对齐与分布方式。"
          },
          {
            "name": "wrap",
            "type": "boolean",
            "default": "false",
            "description": "是否允许子元素在空间不足时换行。"
          },
          {
            "name": "as",
            "type": "StackElement",
            "default": "\"div\"",
            "description": "渲染的 HTML 元素标签，列表布局可使用 `ul`、`ol` 或 `li`。"
          },
          {
            "name": "className",
            "type": "string",
            "description": "附加到根元素的类名。"
          },
          {
            "name": "ref",
            "type": "Ref<HTMLElement>",
            "description": "指向底层元素。"
          }
        ]
      }
    ]
  },
  "grid": {
    "slug": "grid",
    "category": "布局",
    "summary": "二维网格布局原语，支持固定列数、按最小列宽自动填充以及单列撑满排布，并将间距限制在 `--space-*` 规范档位。 适用于卡片网格、统计指标栏、表单分栏及示例代码布局，替代内联 `style={{ display: \"grid\" }}`",
    "exports": [
      {
        "name": "Grid",
        "description": "网格布局组件，用类型安全的 `gap` 档位与自适应列宽规则快速搭建规整的多列或单列结构。",
        "props": [
          {
            "name": "children",
            "type": "ReactNode",
            "description": "网格内的子元素。"
          },
          {
            "name": "columns",
            "type": "number",
            "description": "固定列数（例如 `2`、`3`、`4`）；未传且未设置 `minColumnWidth` 时默认单列 `minmax(0, 1fr)`。"
          },
          {
            "name": "minColumnWidth",
            "type": "number | string",
            "description": "自动填充时的最小列宽（传入数字按 `px` 处理，或传入如 `\"15rem\"` 的长度值）；通过 `repeat(auto-fit, minmax(min(值, 100%), 1fr))` 自动适应容器宽度且不会在窄屏溢出。"
          },
          {
            "name": "gap",
            "type": "SpaceScale",
            "default": "3",
            "description": "网格行与列的间距档位，严格对应 `--space-1` 至 `--space-16`。"
          },
          {
            "name": "align",
            "type": "GridAlign",
            "description": "单元格在块轴方向的对齐方式（`align-items`）。"
          },
          {
            "name": "justifyItems",
            "type": "GridAlign",
            "description": "单元格在行内轴方向的对齐方式（`justify-items`）。"
          },
          {
            "name": "as",
            "type": "GridElement",
            "default": "\"div\"",
            "description": "渲染的 HTML 元素标签。"
          },
          {
            "name": "className",
            "type": "string",
            "description": "附加到根元素的类名。"
          },
          {
            "name": "ref",
            "type": "Ref<HTMLElement>",
            "description": "指向底层元素。"
          }
        ]
      }
    ]
  },
  "tray": {
    "slug": "tray",
    "category": "布局",
    "summary": "用于承载多行列表、设置分组或单块图表内容的凹槽式布局外壳，顶部可展示标题带，底部可附带操作栏。",
    "exports": [
      {
        "name": "Tray",
        "description": "凹槽式布局外壳。传入 `heading` 时渲染为通过 `aria-labelledby` 关联标题的 `<section>` 区域，未传入标题时渲染为普通 `<div>` 容器。",
        "props": [
          {
            "name": "heading",
            "type": "ReactNode",
            "description": "展示在顶部标题带中的标题内容；未传入时外壳仅保留四周凹槽边距。"
          },
          {
            "name": "headingLevel",
            "type": "2 | 3 | 4",
            "default": "3",
            "description": "标题的语义层级，根据页面大纲结构选择。"
          },
          {
            "name": "description",
            "type": "ReactNode",
            "description": "紧跟标题后的次要说明文本，例如“最近 7 天”。"
          },
          {
            "name": "actions",
            "type": "ReactNode",
            "description": "标题带右侧的操作区，例如“查看全部”按钮。"
          },
          {
            "name": "footer",
            "type": "ReactNode",
            "description": "置于内部面板下方的底栏区域，适合放置辅助说明、撤销或审批操作按钮。"
          },
          {
            "name": "children",
            "type": "ReactNode",
            "required": true,
            "description": "一个或多个 `TrayPanel` 内容面板。"
          },
          {
            "name": "className",
            "type": "string",
            "description": "根元素上的类名。"
          },
          {
            "name": "ref",
            "type": "Ref<HTMLElement>",
            "description": "指向根元素的引用。"
          }
        ]
      },
      {
        "name": "TrayPanel",
        "description": "嵌入托盘外壳内部的内容面板。",
        "props": [
          {
            "name": "children",
            "type": "ReactNode",
            "required": true,
            "description": "面板内部内容，可以是多行列表、设置条目，也可以是单块图表或表格。"
          },
          {
            "name": "divided",
            "type": "boolean",
            "default": "true",
            "description": "是否在直接子元素行间绘制分隔细线；内部仅放单张图表、表格或代码块时设为 `false`。"
          },
          {
            "name": "className",
            "type": "string",
            "description": "根元素上的类名。"
          }
        ]
      }
    ]
  },
  "separator": {
    "slug": "separator",
    "category": "展示",
    "summary": "用于在页面区块或工具栏中分隔不同内容组，支持横向带文字标签与竖向行内分隔模式。 菜单内部请使用 MenuSeparator；仅作留白时优先采用间距而非画线。",
    "exports": [
      {
        "name": "Separator",
        "description": "语义化分隔线，屏幕阅读器会将其播报为“分隔符”；若仅作纯视觉修饰而无内容分组含义，建议直接使用容器边框。",
        "props": [
          {
            "name": "orientation",
            "type": "\"horizontal\" | \"vertical\"",
            "values": [
              "horizontal",
              "vertical"
            ],
            "default": "\"horizontal\"",
            "description": "分隔方向：`horizontal` 渲染为横向分隔线（`<hr>`），`vertical` 用于工具栏等横向排列的容器内。"
          },
          {
            "name": "label",
            "type": "ReactNode",
            "description": "显示在横向分隔线中间的文字（如登录方式之间的“或”）；存在文字时两侧线条仅作装饰，读屏只读出文字。"
          },
          {
            "name": "labelAlign",
            "type": "\"start\" | \"center\" | \"end\"",
            "values": [
              "start",
              "center",
              "end"
            ],
            "default": "\"center\"",
            "description": "文字标签的水平对齐位置：`start` 靠左（可作为区块小标题），`center` 居中，`end` 靠右。"
          },
          {
            "name": "className",
            "type": "string",
            "description": "根元素上的类名。"
          }
        ]
      }
    ]
  },
  "scroll-area": {
    "slug": "scroll-area",
    "category": "展示",
    "summary": "提供固定高度或宽度的局部滚动容器，并以统一的细滚动条呈现溢出内容。",
    "exports": [
      {
        "name": "ScrollArea",
        "description": "带细滚动条与边界防穿透处理的局部滚动容器；传入 `aria-label` 时渲染为可聚焦的 `region` 区域，保障键盘滚动访问。",
        "props": [
          {
            "name": "children",
            "type": "ReactNode",
            "description": "需要包裹在滚动区域内的内容。"
          },
          {
            "name": "aria-label",
            "type": "string",
            "description": "滚动区域的读屏名称；传入后区域可被键盘聚焦并用方向键滚动，内容不含可聚焦元素时必须提供。"
          },
          {
            "name": "orientation",
            "type": "\"vertical\" | \"horizontal\" | \"both\"",
            "values": [
              "vertical",
              "horizontal",
              "both"
            ],
            "default": "\"vertical\"",
            "description": "滚动方向。"
          },
          {
            "name": "maxHeight",
            "type": "number | string",
            "description": "容器最大高度，支持像素数值或 CSS 长度字符串（例如 `320` 或 `\"50dvh\"`）。"
          },
          {
            "name": "fadeEdges",
            "type": "boolean",
            "default": "false",
            "description": "开启后，在可继续滚动的边缘施加渐隐提示；滚动到尽头时对应一端自动恢复清晰。"
          },
          {
            "name": "className",
            "type": "string",
            "description": "根元素上的类名。"
          },
          {
            "name": "ref",
            "type": "Ref<HTMLDivElement>",
            "description": "指向根元素。"
          }
        ]
      }
    ]
  },
  "badge": {
    "slug": "badge",
    "category": "展示",
    "summary": "用于在标题、表格或列表项旁展示简短的状态、分类或数量标签。",
    "exports": [
      {
        "name": "Badge",
        "description": "静态状态与分类徽章组件。",
        "props": [
          {
            "name": "children",
            "type": "ReactNode",
            "description": "徽章文案，通常为一两个词。状态含义需体现在文字中，避免只靠颜色区分。"
          },
          {
            "name": "tone",
            "type": "\"neutral\" | \"accent\" | \"success\" | \"warning\" | \"danger\"",
            "values": [
              "neutral",
              "accent",
              "success",
              "warning",
              "danger"
            ],
            "default": "\"neutral\"",
            "description": "徽章语气。`neutral` 用于常规分类，`accent` 用于“上新”“推荐”等需要突出的标签，`success` / `warning` / `danger` 用于表达状态。"
          },
          {
            "name": "size",
            "type": "\"sm\" | \"md\"",
            "values": [
              "sm",
              "md"
            ],
            "default": "\"md\"",
            "description": "徽章尺寸。`sm` 适合表格行与列表项，`md` 适合标题旁。"
          },
          {
            "name": "hasDot",
            "type": "boolean",
            "description": "是否在文字前显示同色圆点，常用于在线或运行中等持续状态。"
          },
          {
            "name": "ref",
            "type": "Ref<HTMLSpanElement>",
            "description": "根元素引用。"
          }
        ]
      }
    ]
  },
  "kbd": {
    "slug": "kbd",
    "category": "展示",
    "summary": "用于在行内说明或文档中展示键盘按键与组合快捷键。",
    "exports": [
      {
        "name": "Kbd",
        "description": "按键展示组件，遵循 HTML 嵌套 `<kbd>` 规范，并将修饰键与方向键符号映射为可读屏识别的按键名称。",
        "props": [
          {
            "name": "children",
            "type": "ReactNode",
            "description": "单个按键文本（如 `Esc`）；传入 `keys` 时会忽略此属性。"
          },
          {
            "name": "keys",
            "type": "string[]",
            "description": "组合键数组，按按下顺序排列（如 `[\"⌘\", \"K\"]`），每个键独立渲染为一格。"
          },
          {
            "name": "ref",
            "type": "Ref<HTMLElement>",
            "description": "根元素引用。"
          }
        ]
      }
    ]
  },
  "avatar": {
    "slug": "avatar",
    "category": "展示",
    "summary": "展示个人、组织或机器人的头像，未传图片或加载失败时自动回退为姓名缩写；多成员叠放请使用 AvatarGroup。",
    "exports": [
      {
        "name": "initialsOf",
        "description": "提取姓名缩写：中文取最后两个字（例如“欧阳娜娜”取“娜娜”，`hanChars` 为 1 时取最后一个字）， 其他语言取首尾两个词的首字母（例如“Ada Lovelace”取“AL”）。",
        "props": []
      },
      {
        "name": "Avatar",
        "description": "根元素采用 `role=\"img\"` 并以 `name` 作为可访问名称，内部图片与缩写均对读屏隐藏；支持水合前加载失败图片的自动回退。",
        "props": [
          {
            "name": "name",
            "type": "string",
            "required": true,
            "description": "姓名或名称，同时作为屏幕阅读器名称与缩写生成来源。"
          },
          {
            "name": "src",
            "type": "string",
            "description": "头像图片地址，未传入或加载失败时显示姓名缩写。"
          },
          {
            "name": "size",
            "type": "\"sm\" | \"md\" | \"lg\" | \"xl\"",
            "values": [
              "sm",
              "md",
              "lg",
              "xl"
            ],
            "default": "\"md\"",
            "description": "尺寸：`sm` 为 24px（列表、评论），`md` 为 32px，`lg` 为 40px（个人资料），`xl` 为 80px（个人主页头部）。"
          },
          {
            "name": "shape",
            "type": "\"circle\" | \"square\"",
            "values": [
              "circle",
              "square"
            ],
            "default": "\"circle\"",
            "description": "形状：个人用户使用圆形，组织、项目或机器人使用圆角方形。"
          },
          {
            "name": "isDecorative",
            "type": "boolean",
            "description": "姓名已在旁边文字中展示时设为 `true`，使头像仅作视觉装饰对读屏隐藏。"
          },
          {
            "name": "isLoading",
            "type": "boolean",
            "description": "加载状态：渲染同等尺寸与形状的占位块（未知姓名时 `name` 可先传空字符串）。 耗时较短时仅显示底色，加载提示由外层容器通过 `aria-busy` 说明，头像本身对读屏隐藏。"
          },
          {
            "name": "frame",
            "type": "ReactNode",
            "description": "头像外层的装饰框，可传入图片或 SVG，按头像尺寸等比放大至 1.25 倍，仅作装饰不可交互。"
          },
          {
            "name": "badge",
            "type": "ReactNode",
            "description": "右下角的角标图标或状态标记，随头像尺寸等比缩放，仅作展示不可交互。"
          },
          {
            "name": "badgeLabel",
            "type": "string",
            "description": "角标语义说明（如“已认证”“在线”），会与 `name` 一同读出；无角标时忽略。"
          },
          {
            "name": "className",
            "type": "string",
            "description": "自定义类名。"
          },
          {
            "name": "ref",
            "type": "Ref<HTMLSpanElement>",
            "description": "根元素的 DOM 引用。"
          }
        ]
      },
      {
        "name": "AvatarGroup",
        "description": "叠放展示一组头像，超出 `max` 的部分合并为“+N”并读作“还有 N 人”。",
        "props": [
          {
            "name": "children",
            "type": "ReactNode",
            "required": true,
            "description": "需要并排叠放的一组 Avatar。"
          },
          {
            "name": "max",
            "type": "number",
            "description": "最多展示的头像数量，超出部分合并为“+N”。"
          },
          {
            "name": "aria-label",
            "type": "string",
            "required": true,
            "description": "头像组的可访问名称，例如“项目成员”。"
          },
          {
            "name": "size",
            "type": "\"sm\" | \"md\" | \"lg\"",
            "values": [
              "sm",
              "md",
              "lg"
            ],
            "default": "\"md\"",
            "description": "头像尺寸，统一应用到组内每个头像。"
          }
        ]
      }
    ]
  },
  "heading": {
    "slug": "heading",
    "category": "展示",
    "summary": "渲染应用内页面、区块与卡片标题，将语义层级（`h1`–`h6`）与视觉字号（`--text-title-1/2/3`、`--text-headline`）解耦。 适用于管理后台、表单分节、侧栏抽屉以及 block 与模板中的各级标题；官网随",
    "exports": [
      {
        "name": "Heading",
        "description": "通用标题组件，按 `level` 输出对应的语义标题标签，并按 `size` 映射到排版字号 token。",
        "props": [
          {
            "name": "children",
            "type": "ReactNode",
            "description": "标题文字内容。"
          },
          {
            "name": "level",
            "type": "HeadingLevel",
            "default": "2",
            "description": "语义标题层级，决定输出的 HTML 标签（`h1`–`h6`），应按页面大纲顺序设置。"
          },
          {
            "name": "size",
            "type": "HeadingSize",
            "description": "视觉字号规格，对应 `--text-title-1`、`--text-title-2`、`--text-title-3` 与 `--text-headline`；未传时按 `level` 自动推导（1→`title-1`、2→`title-"
          },
          {
            "name": "tone",
            "type": "HeadingTone",
            "default": "\"default\"",
            "description": "文字颜色语义：默认主色，或用于辅助分节的次要色。"
          },
          {
            "name": "align",
            "type": "\"start\" | \"center\" | \"end\"",
            "values": [
              "start",
              "center",
              "end"
            ],
            "description": "水平对齐方式。"
          },
          {
            "name": "truncate",
            "type": "boolean",
            "description": "单行超出时截断并显示省略号。"
          },
          {
            "name": "className",
            "type": "string",
            "description": "附加到标题元素上的类名。"
          },
          {
            "name": "ref",
            "type": "Ref<HTMLHeadingElement>",
            "description": "指向底层标题元素。"
          }
        ]
      }
    ]
  },
  "text": {
    "slug": "text",
    "category": "展示",
    "summary": "渲染正文、次要说明与注释等文本内容，统一绑定字体字号与颜色语义 token。 适用于 block、模板及应用界面中的段落说明、空态文案、状态提示与辅助文字，避免手写裸 `<p>` 丢失排版层级。",
    "exports": [
      {
        "name": "Text",
        "description": "通用文本组件，用 `size`、`weight`、`tone` 与 `as` 控制排版层级与语义元素。",
        "props": [
          {
            "name": "children",
            "type": "ReactNode",
            "description": "文本内容。"
          },
          {
            "name": "as",
            "type": "\"p\" | \"span\" | \"div\"",
            "values": [
              "p",
              "span",
              "div"
            ],
            "default": "\"p\"",
            "description": "渲染的 HTML 元素标签；段落默认使用 `p`，行内文本可使用 `span`，需要承载块级结构时使用 `div`。"
          },
          {
            "name": "size",
            "type": "TextSize",
            "default": "\"body\"",
            "description": "视觉字号规格，对应 `--text-body`、`--text-small` 与 `--text-caption`。"
          },
          {
            "name": "weight",
            "type": "TextWeight",
            "default": "\"regular\"",
            "description": "字重规格：`body` 与 `small` 在 `medium` 下切换到 `--text-body-medium` 与 `--text-small-medium`。"
          },
          {
            "name": "tone",
            "type": "TextTone",
            "default": "\"default\"",
            "description": "文字颜色语义：正文主色、次要说明色或危险提示色。"
          },
          {
            "name": "align",
            "type": "\"start\" | \"center\" | \"end\"",
            "values": [
              "start",
              "center",
              "end"
            ],
            "description": "水平对齐方式。"
          },
          {
            "name": "truncate",
            "type": "boolean",
            "description": "单行超出时截断并显示省略号。"
          },
          {
            "name": "className",
            "type": "string",
            "description": "附加到根元素的类名。"
          },
          {
            "name": "ref",
            "type": "Ref<HTMLElement>",
            "description": "指向底层元素。"
          }
        ]
      }
    ]
  },
  "alert": {
    "slug": "alert",
    "category": "反馈",
    "summary": "用于在页面或区域内展示需要注意的持久性说明、状态提示或整体错误。",
    "exports": [
      {
        "name": "Alert",
        "description": "区域级提示框组件，按语气渲染对应图标与语义属性。",
        "props": [
          {
            "name": "heading",
            "type": "ReactNode",
            "description": "提示标题，用简短的一句话概括当前情况。"
          },
          {
            "name": "children",
            "type": "ReactNode",
            "description": "提示正文，用于补充说明原因或建议操作。"
          },
          {
            "name": "tone",
            "type": "\"neutral\" | \"success\" | \"warning\" | \"danger\"",
            "values": [
              "neutral",
              "success",
              "warning",
              "danger"
            ],
            "default": "\"neutral\"",
            "description": "提示语气，决定底色与图标；`neutral` 为中性灰。"
          },
          {
            "name": "actions",
            "type": "ReactNode",
            "description": "放置在正文下方的操作按钮，例如“立即续签”。"
          },
          {
            "name": "onDismiss",
            "type": "() => void",
            "description": "关闭回调。传入后会在右上角渲染关闭按钮，点击时触发，由外部控制提示框的显示状态。"
          },
          {
            "name": "shouldAnnounce",
            "type": "boolean",
            "description": "出现时是否由读屏立即播报。仅用于页面加载后动态出现的提示；页面初始渲染时已存在的提示请保持关闭。 `danger` 和 `warning` 对应 `role=\"alert\"`，其余语气对应 `role=\"status\"`。"
          },
          {
            "name": "ref",
            "type": "Ref<HTMLDivElement>",
            "description": "根元素引用。"
          }
        ]
      }
    ]
  },
  "empty-state": {
    "slug": "empty-state",
    "category": "反馈",
    "summary": "用于在列表、表格或页面暂无内容时，清晰说明当前原因并引导用户进行下一步操作。",
    "exports": [
      {
        "name": "EmptyState",
        "description": "空状态占位组件，居中展示图标、标题、补充说明及操作按钮。",
        "props": [
          {
            "name": "heading",
            "type": "ReactNode",
            "required": true,
            "description": "简短说明当前状况的标题，例如“还没有接入站点”。"
          },
          {
            "name": "headingLevel",
            "type": "2 | 3 | 4",
            "default": "2",
            "description": "标题语义层级，按所在页面或容器大纲结构选择。"
          },
          {
            "name": "description",
            "type": "ReactNode",
            "description": "补充说明为空的原因及接下来的建议操作。"
          },
          {
            "name": "icon",
            "type": "ReactNode",
            "description": "装饰性图标，渲染时自动对读屏隐藏。"
          },
          {
            "name": "actions",
            "type": "ReactNode",
            "description": "引导按钮区，例如“新建项目”，主操作按钮建议放在最前面。"
          },
          {
            "name": "size",
            "type": "\"sm\" | \"md\"",
            "values": [
              "sm",
              "md"
            ],
            "default": "\"md\"",
            "description": "组件尺寸：`md` 用于页面主体，`sm` 适合嵌在表格、列表或弹层内（如 `Table` 的 `renderEmptyState`）。"
          },
          {
            "name": "className",
            "type": "string",
            "description": "自定义根元素类名。"
          },
          {
            "name": "ref",
            "type": "Ref<HTMLDivElement>",
            "description": "根元素引用。"
          }
        ]
      }
    ]
  },
  "description-list": {
    "slug": "description-list",
    "category": "展示",
    "summary": "展示“名称—值”结构的详情清单，基于原生 `<dl>`、`<dt>` 与 `<dd>` 构建。 适用于订单详情、资源属性抽屉、账户资料和只读汇总；支持横排、竖排与多列网格，容器变窄时自动回落为竖排，并在加载态保持名称可见、仅将值替换为骨架占",
    "exports": [
      {
        "name": "DescriptionList",
        "description": "键值详情列表容器，统一管理排布模式、尺寸、加载态与空值占位。",
        "props": [
          {
            "name": "children",
            "type": "ReactNode",
            "description": "由一个或多个 `DescriptionItem` 组成的键值项。"
          },
          {
            "name": "layout",
            "type": "DescriptionListLayout",
            "default": "\"horizontal\"",
            "description": "排布方式：`horizontal` 为名称居左对齐、`vertical` 为名称居上、`grid` 为多列卡片网格；横排在窄容器下会自动折成竖排。"
          },
          {
            "name": "columns",
            "type": "1 | 2 | 3",
            "default": "2",
            "description": "网格模式下的列数（仅在 `layout=\"grid\"` 时生效）；窄容器会自动回落为更少列数。"
          },
          {
            "name": "variant",
            "type": "DescriptionListVariant",
            "default": "\"plain\"",
            "description": "外观样式：`plain` 为行间细分隔线，`bordered` 带完整外框与表面底色。"
          },
          {
            "name": "size",
            "type": "DescriptionListSize",
            "default": "\"md\"",
            "description": "行高与内边距尺寸：`sm` 适合侧栏抽屉和紧凑卡片，`md` 适合常规详情页。"
          },
          {
            "name": "labelWidth",
            "type": "number | string",
            "description": "横排模式下左侧名称列宽度（数字按 `px` 处理，或 CSS 长度字符串）；未传时默认 `120px`。"
          },
          {
            "name": "isLoading",
            "type": "boolean",
            "default": "false",
            "description": "加载状态：保持所有字段名称可见，将每个字段的值替换为等高 `Skeleton` 占位，并在容器上标记 `aria-busy`。"
          },
          {
            "name": "loadingLabel",
            "type": "string",
            "description": "加载中面向屏幕阅读器的提示文案。"
          },
          {
            "name": "emptyText",
            "type": "ReactNode",
            "default": "\"—\"",
            "description": "字段值为空（`null`、`undefined`、`\"\"` 或 `false`）时的统一占位内容；数值 `0` 会正常显示。"
          },
          {
            "name": "className",
            "type": "string",
            "description": "附加到根元素 `<dl>` 上的类名。"
          },
          {
            "name": "ref",
            "type": "Ref<HTMLDListElement>",
            "description": "指向底层 `<dl>` 元素。"
          }
        ]
      },
      {
        "name": "DescriptionItem",
        "description": "详情清单中的单个“名称—值”条目，使用合法的 `<div>` 分组包裹 `<dt>` 与 `<dd>`。",
        "props": [
          {
            "name": "label",
            "type": "ReactNode",
            "required": true,
            "description": "字段名称，渲染在 `<dt>` 中。"
          },
          {
            "name": "description",
            "type": "ReactNode",
            "description": "字段名称下方的简短说明。"
          },
          {
            "name": "children",
            "type": "ReactNode",
            "description": "字段值，可放任意节点（文字、Badge、CopyButton、Link、RelativeTime 等）；为空时显示容器统一的 `emptyText`。"
          },
          {
            "name": "span",
            "type": "1 | 2 | 3",
            "description": "网格模式（`layout=\"grid\"`）下占据的列数，适合地址或备注等长字段。"
          },
          {
            "name": "skeletonWidth",
            "type": "number | string",
            "description": "骨架屏加载时该字段值的占位宽度（默认 `\"60%\"`）。"
          },
          {
            "name": "className",
            "type": "string",
            "description": "附加到该条目分组容器的类名。"
          },
          {
            "name": "ref",
            "type": "Ref<HTMLDivElement>",
            "description": "指向条目外层的 `<div>` 元素。"
          }
        ]
      }
    ]
  },
  "timeline": {
    "slug": "timeline",
    "category": "展示",
    "summary": "按时间顺序展示已发生的历史事件（如部署记录、操作审计与工单流转），支持按天自动分组并吸顶展示日期标题。",
    "exports": [
      {
        "name": "Timeline",
        "description": "将每天的事件渲染为有序列表并为每条记录标注 `<time datetime>`；除颜色圆点外还会向读屏输出状态前缀（如“失败：”），日期格式跟随全局语言设置。",
        "props": [
          {
            "name": "items",
            "type": "TimelineItem[]",
            "required": true,
            "description": "已按时间顺序排好的事件数组（组件内部不重新排序）。"
          },
          {
            "name": "groupByDay",
            "type": "boolean",
            "default": "true",
            "description": "是否按日期分组并在每组顶部显示吸顶日期标题。"
          },
          {
            "name": "timeZone",
            "type": "string",
            "description": "用于计算日期与时刻的时区（例如 `\"Asia/Shanghai\"`）；未传入时默认使用浏览器所在时区，服务端渲染时建议显式指定。"
          },
          {
            "name": "aria-label",
            "type": "string",
            "default": "\"时间线\"（英文界面 \"Timeline\"）",
            "description": "读屏区域名称。"
          },
          {
            "name": "isLoading",
            "type": "boolean",
            "description": "是否处于加载中；列表为空时按统一的延迟规则显示占位骨架并标记 `aria-busy`，已有条目时则保留原有内容。"
          },
          {
            "name": "loadingItemCount",
            "type": "number",
            "default": "3",
            "description": "空白加载时渲染的占位条数。"
          },
          {
            "name": "loadingLabel",
            "type": "string",
            "default": "\"正在加载\"（英文界面 \"Loading\"）",
            "description": "空白加载期间向读屏播报的提示文本。"
          },
          {
            "name": "className",
            "type": "string",
            "description": "根元素上的类名。"
          },
          {
            "name": "ref",
            "type": "Ref<HTMLDivElement>",
            "description": "指向根元素。"
          }
        ]
      }
    ]
  },
  "json-viewer": {
    "slug": "json-viewer",
    "category": "展示",
    "summary": "将已解析的 JSON 数据渲染为可折叠树形视图，支持路径复制、百项分批加载与关键字搜索跳转。",
    "exports": [
      {
        "name": "JsonViewer",
        "description": "基于 Tree 的结构化 JSON 浏览组件，支持行内 JSONPath 值复制与超百项分批展示（“显示另外 N 项”）。",
        "props": [
          {
            "name": "value",
            "type": "unknown",
            "required": true,
            "description": "已解析的数据值（例如 `JSON.parse` 的结果），而非原始 JSON 字符串。"
          },
          {
            "name": "defaultExpandDepth",
            "type": "number",
            "default": "1",
            "description": "初始默认展开的层级深度，`0` 表示仅显示根节点。"
          },
          {
            "name": "aria-label",
            "type": "string",
            "default": "\"JSON\"",
            "description": "树形视图的可访问名称，用于说明当前数据的用途。"
          },
          {
            "name": "searchable",
            "type": "boolean",
            "description": "是否在顶部显示键名与值的关键字搜索栏。"
          },
          {
            "name": "className",
            "type": "string",
            "description": "自定义类名。"
          }
        ]
      }
    ]
  },
  "diff-view": {
    "slug": "diff-view",
    "category": "展示",
    "summary": "按行对比两段文本的差异，标记新增与删除行并折叠未改动上下文。",
    "exports": [
      {
        "name": "DiffView",
        "description": "基于行级差异算法的文本对比视图，支持单列与双列对照、上下文折叠展开及高对比度样式适配。",
        "props": [
          {
            "name": "oldText",
            "type": "string",
            "required": true,
            "description": "改动前的原始文本。"
          },
          {
            "name": "newText",
            "type": "string",
            "required": true,
            "description": "改动后的新文本。"
          },
          {
            "name": "layout",
            "type": "\"unified\" | \"split\"",
            "values": [
              "unified",
              "split"
            ],
            "default": "\"unified\"",
            "description": "对比视图的排列方式：`unified` 为单列上下排列，`split` 为左右两列对照（适合宽屏或改动较多时）。"
          },
          {
            "name": "filename",
            "type": "string",
            "description": "顶部展示的文件名，同时决定文件图标与增删统计栏标题。"
          },
          {
            "name": "context",
            "type": "number",
            "default": "3",
            "description": "改动行前后各保留的未改动上下文行数，超出部分自动折叠。"
          },
          {
            "name": "aria-label",
            "type": "string",
            "description": "对比区域的可访问名称，默认依次回退为 `filename` 与“改动”。"
          },
          {
            "name": "className",
            "type": "string",
            "description": "自定义类名。"
          },
          {
            "name": "ref",
            "type": "Ref<HTMLDivElement>",
            "description": "根元素的 DOM 引用。"
          }
        ]
      }
    ]
  },
  "inline-diff": {
    "slug": "inline-diff",
    "category": "展示",
    "summary": "在文本段落中按词标注增删差异，支持流式增量展示与逐处接受、拒绝或撤销。",
    "exports": [
      {
        "name": "InlineDiff",
        "description": "按词展示行内文本差异，并提供逐处或批量接受、拒绝及操作撤销工具栏。",
        "props": [
          {
            "name": "original",
            "type": "string",
            "required": true,
            "description": "原始文本内容。"
          },
          {
            "name": "suggested",
            "type": "string",
            "required": true,
            "description": "建议的改写文本。与原文按词比对（中文按词典切词）后合并渲染。"
          },
          {
            "name": "isStreaming",
            "type": "boolean",
            "default": "false",
            "description": "标记改写内容是否仍在流式生成。为 `true` 时只展示已生成部分的差异，未输出到的原文保留原样且不可操作；恢复为 `false` 后进入逐处审阅。"
          },
          {
            "name": "onChange",
            "type": "(text: string) => void",
            "description": "每次接受、拒绝或撤销后触发，返回当前组合文本（已接受使用新文本，其余保留原文）。"
          },
          {
            "name": "onDone",
            "type": "(text: string) => void",
            "description": "所有改动均处理完成时触发（若撤销后再次全部处理完会重新触发）。"
          },
          {
            "name": "aria-label",
            "type": "string",
            "default": "\"修改建议\"（英文界面 \"Suggested edits\"）",
            "description": "审阅区域的无障碍名称。"
          },
          {
            "name": "className",
            "type": "string",
            "description": "自定义根元素类名。"
          }
        ]
      }
    ]
  },
  "relative-time": {
    "slug": "relative-time",
    "category": "展示",
    "summary": "将时间格式化为易读的相对表述（如“3 分钟前”“昨天 14:20”），并随时间推进自动刷新，悬停时浮出完整时间与时区。 若需固定格式日期请使用 React Aria 的 `useDateFormatter`，按天分组的事件流请使用 Time",
    "exports": [
      {
        "name": "RelativeTime",
        "description": "渲染为 `<time datetime=\"…\">` 元素，并将相对时间与完整日期一并提供给屏幕阅读器。 指针悬停 600 毫秒后会浮出完整时间与时区，仅供指针查看，不占用键盘 `Tab` 焦点；在 1 小时内每分钟更新，同一天内每小时更新，",
        "props": [
          {
            "name": "date",
            "type": "Date | number | string",
            "required": true,
            "description": "目标时间，支持 `Date` 实例、毫秒时间戳或 ISO 日期字符串。"
          },
          {
            "name": "now",
            "type": "Date | number | string",
            "description": "基准“当前时间”；未传入时默认使用系统时间并按需自动更新，静态页面或测试场景可传入固定值。"
          },
          {
            "name": "timeZone",
            "type": "string",
            "description": "用于判定“今天 / 昨天”和时刻的 IANA 时区名称（如 `Asia/Shanghai`）；未传入时默认使用浏览器所在时区。"
          },
          {
            "name": "className",
            "type": "string",
            "description": "根元素上的类名。"
          }
        ]
      }
    ]
  },
  "stat": {
    "slug": "stat",
    "category": "数据",
    "summary": "展示单个核心指标的当前数值，并可组合呈现环比变化量与近期走向趋势。 若需逐日精确图表或固定配额占比，请分别改用 LineChart 与 Meter。",
    "exports": [
      {
        "name": "Stat",
        "description": "渲染以指标名称命名的分组容器，并通过箭头方向、正负号及仅供读屏听取的“变好”/“变差”文本传达变化语义。",
        "props": [
          {
            "name": "label",
            "type": "string",
            "required": true,
            "description": "指标名称，例如“本月干线履约额”。"
          },
          {
            "name": "value",
            "type": "number | string",
            "required": true,
            "description": "当前指标值：传入数字时按 `valueFormat` 格式化，传入字符串时按原文展示（如“3 天 4 小时”）。"
          },
          {
            "name": "valueFormat",
            "type": "Intl.NumberFormatOptions",
            "description": "传递给 `Intl.NumberFormat` 的数值格式选项，例如 `{ style: \"currency\", currency: \"CNY\" }`。"
          },
          {
            "name": "delta",
            "type": "number",
            "description": "较上一周期的变化量；默认按百分比格式化（如 `0.124` 渲染为“+12.4%”），如需展示绝对差值请配合 `deltaFormat`。"
          },
          {
            "name": "deltaFormat",
            "type": "Intl.NumberFormatOptions",
            "description": "变化量的数值格式选项，默认渲染为带正负号的百分比。"
          },
          {
            "name": "deltaLabel",
            "type": "string",
            "description": "附在变化量之后的说明文本，例如“较上周”。"
          },
          {
            "name": "positiveIs",
            "type": "\"up\" | \"down\" | \"neutral\"",
            "values": [
              "up",
              "down",
              "neutral"
            ],
            "default": "\"up\"",
            "description": "决定变化方向的好坏语义与配色：`up` 表示上升为佳（如营收、单量），`down` 表示下降为佳（如错误率、耗时），`neutral` 表示不区分好坏的灰色提示。"
          },
          {
            "name": "showChange",
            "type": "boolean",
            "default": "false",
            "description": "数值变化时是否在右侧短暂浮出本次差值提示（如 `+18`、`−3`）。适合实时监控面板，定期刷新的报表无需开启。"
          },
          {
            "name": "trend",
            "type": "readonly (number | null)[]",
            "description": "按时间顺序排列的近期数值序列，用于在卡片底部绘制迷你趋势图。"
          },
          {
            "name": "description",
            "type": "ReactNode",
            "description": "指标底部的补充说明，例如统计口径或范围注释。"
          },
          {
            "name": "isLoading",
            "type": "boolean",
            "description": "是否处于加载状态；开启后数值显示占位骨架并隐藏变化量与趋势线，外层标记 `aria-busy`。"
          },
          {
            "name": "className",
            "type": "string",
            "description": "根元素上的类名。"
          }
        ]
      }
    ]
  },
  "chart": {
    "slug": "chart",
    "category": "数据",
    "summary": "提供折线图、面积图、柱状图、条形图、环形图与散点图，内置图例筛选、表格视图切换与键盘读屏导航。",
    "exports": [
      {
        "name": "LineChart",
        "description": "折线图与面积图组件，支持时间、数值及类别横轴，并内置键盘逐点浏览、图例过滤与表格视图切换。",
        "props": [
          {
            "name": "data",
            "type": "readonly T[]",
            "required": true,
            "description": "图表数据，每项对应横轴上的一个点；横轴为时间或数值时会自动排序。"
          },
          {
            "name": "x",
            "type": "Keys<T>",
            "required": true,
            "description": "横轴字段名。值为 `Date` 时按时间轴渲染，为数字时按数值轴渲染，其余按有序类别处理。"
          },
          {
            "name": "series",
            "type": "ChartSeries<Keys<T>>[]",
            "required": true,
            "description": "需要绘制的系列列表，建议不超过 4 个；更多系列建议合并为“其他”或拆分图表。"
          },
          {
            "name": "heading",
            "type": "string",
            "description": "可见标题；未传标题时请配合 `aria-label` 提供无障碍名称。"
          },
          {
            "name": "headingLevel",
            "type": "2 | 3 | 4",
            "default": "3",
            "description": "标题语义层级，按页面大纲结构选择。"
          },
          {
            "name": "description",
            "type": "ReactNode",
            "description": "标题下方的补充说明，例如统计口径或单位。"
          },
          {
            "name": "aria-label",
            "type": "string",
            "description": "未提供可见标题时的无障碍名称。"
          },
          {
            "name": "xLabel",
            "type": "string",
            "description": "表格视图中横轴列的表头名称；默认按横轴类型取“时间”或“类别”。"
          },
          {
            "name": "variant",
            "type": "\"line\" | \"area\"",
            "values": [
              "line",
              "area"
            ],
            "default": "\"line\"",
            "description": "图表形态：`line` 为折线图，`area` 为填充折线下方区域的面积图。"
          },
          {
            "name": "stacked",
            "type": "boolean",
            "description": "是否开启堆叠（仅 `variant=\"area\"` 时生效），用于同时查看总量与各系列构成。"
          },
          {
            "name": "curve",
            "type": "\"linear\" | \"monotone\" | \"step\"",
            "values": [
              "linear",
              "monotone",
              "step"
            ],
            "default": "\"linear\"",
            "description": "曲线插值方式：`monotone` 为不冲出极值的平滑曲线，`step` 为适合价格或配额等阶梯变化的折线。"
          },
          {
            "name": "showDots",
            "type": "boolean",
            "description": "是否在每个数据点上绘制圆点，适合点数较少的折线。"
          },
          {
            "name": "allowsZoom",
            "type": "boolean",
            "description": "是否允许缩放和平移横轴（仅横轴为时间或数值时可用）。 鼠标横向拖拽可框选放大，按住 `Shift` 拖拽可平移，键盘可用 `+` / `-`、`Shift + ←` / `→` 与 `0` 操作；放大后标题栏会显示“重置缩放”，纵轴按可见范"
          },
          {
            "name": "zoom",
            "type": "[number, number] | null",
            "description": "受控横轴显示范围 `[起, 止]`，时间轴使用毫秒时间戳，`null` 表示完整范围。"
          },
          {
            "name": "defaultZoom",
            "type": "[number, number] | null",
            "description": "默认横轴显示范围（非受控）。"
          },
          {
            "name": "onZoomChange",
            "type": "(zoom: [number, number] | null) => void",
            "description": "缩放或平移导致横轴范围变化时触发，恢复完整范围时传入 `null`。"
          },
          {
            "name": "valueFormat",
            "type": "Intl.NumberFormatOptions",
            "description": "数值格式化选项（`Intl.NumberFormat`），统一作用于坐标轴、提示框、表格与读屏播报。"
          },
          {
            "name": "formatX",
            "type": "(value: T[Keys<T>]) => string",
            "description": "自定义横轴值格式化函数，用于提示框、表格与读屏；默认时间按语言环境格式化，数字按默认千分位格式，其余转为字符串。"
          },
          {
            "name": "yDomain",
            "type": "[number, number]",
            "description": "手动指定纵轴范围 `[最小值, 最大值]`；默认按数据取整。"
          },
          {
            "name": "includeZero",
            "type": "boolean",
            "default": "true",
            "description": "纵轴范围是否强制包含 `0`；面积图始终包含 `0`。"
          },
          {
            "name": "height",
            "type": "number",
            "default": "240",
            "description": "绘图区高度（像素），不含标题与图例。"
          },
          {
            "name": "showLegend",
            "type": "boolean",
            "description": "是否显示图例；默认存在两个及以上系列时显示。"
          },
          {
            "name": "showGrid",
            "type": "boolean",
            "default": "true",
            "description": "是否绘制横向网格线。"
          },
          {
            "name": "showTableToggle",
            "type": "boolean",
            "default": "true",
            "description": "是否显示“图表 / 表格”切换控件。"
          },
          {
            "name": "defaultHiddenSeries",
            "type": "string[]",
            "description": "默认隐藏的系列 key 列表（非受控）。"
          },
          {
            "name": "hiddenSeries",
            "type": "string[]",
            "description": "当前隐藏的系列 key 列表（受控）。"
          },
          {
            "name": "onHiddenSeriesChange",
            "type": "(hidden: string[]) => void",
            "description": "在图例中切换系列显隐时触发，至少保留一个可见系列。"
          },
          {
            "name": "isLoading",
            "type": "boolean",
            "description": "是否处于加载状态；加载时会显示加载指示器并暂不绘图。"
          },
          {
            "name": "emptyState",
            "type": "ReactNode",
            "default": "\"暂无数据\"",
            "description": "数据为空时展示的占位内容。"
          },
          {
            "name": "initialWidth",
            "type": "number",
            "description": "服务端渲染时的初始绘图宽度（像素）。传入后在静态导出阶段即可直接出图，浏览器挂载后再按容器实际宽度重绘。 使用时间轴时刻度按运行环境时区计算，若服务端与浏览器时区可能不一致，请勿设置此项或配合 `formatX` 显式处理时区。"
          },
          {
            "name": "className",
            "type": "string",
            "description": "自定义根元素类名。"
          }
        ]
      },
      {
        "name": "BarChart",
        "description": "柱状图与条形图组件，用于对比多个类别的数量或展示堆叠构成，支持键盘逐项浏览与表格视图切换。",
        "props": [
          {
            "name": "data",
            "type": "readonly T[]",
            "required": true,
            "description": "图表数据，每项对应一个类别，按数组顺序排列。"
          },
          {
            "name": "x",
            "type": "Keys<T>",
            "required": true,
            "description": "类别字段名，例如月份或渠道名称。"
          },
          {
            "name": "series",
            "type": "ChartSeries<Keys<T>>[]",
            "required": true,
            "description": "需要绘制的系列列表，建议不超过 4 个。"
          },
          {
            "name": "heading",
            "type": "string",
            "description": "可见标题；未传标题时请配合 `aria-label` 提供无障碍名称。"
          },
          {
            "name": "headingLevel",
            "type": "2 | 3 | 4",
            "default": "3",
            "description": "标题语义层级，按页面大纲结构选择。"
          },
          {
            "name": "description",
            "type": "ReactNode",
            "description": "标题下方的补充说明，例如统计口径或单位。"
          },
          {
            "name": "aria-label",
            "type": "string",
            "description": "未提供可见标题时的无障碍名称。"
          },
          {
            "name": "xLabel",
            "type": "string",
            "default": "\"类别\"（英文界面为“Category”）",
            "description": "表格视图中类别列的表头名称。"
          },
          {
            "name": "layout",
            "type": "\"vertical\" | \"horizontal\"",
            "values": [
              "vertical",
              "horizontal"
            ],
            "default": "\"vertical\"",
            "description": "排列方向：`vertical` 为竖向柱状图，`horizontal` 为适合长标签或多类别的横向条形图。"
          },
          {
            "name": "stacked",
            "type": "boolean",
            "description": "是否开启堆叠；默认并排展示同一类别下的各个系列。"
          },
          {
            "name": "valueFormat",
            "type": "Intl.NumberFormatOptions",
            "description": "数值格式化选项（`Intl.NumberFormat`），统一作用于坐标轴、提示框、表格与读屏播报。"
          },
          {
            "name": "formatX",
            "type": "(value: T[Keys<T>]) => string",
            "description": "自定义类别名称格式化函数，默认将字段值转为字符串。"
          },
          {
            "name": "valueDomain",
            "type": "[number, number]",
            "description": "手动指定数值轴范围；默认从 `0` 起按数据取整（柱体始终以 `0` 为基线）。"
          },
          {
            "name": "height",
            "type": "number",
            "description": "绘图区高度（像素）；未指定时竖向柱状图默认 `240`，横向条形图按类别数量自动计算（每行 `32px`）。"
          },
          {
            "name": "showLegend",
            "type": "boolean",
            "description": "是否显示图例；默认存在两个及以上系列时显示。"
          },
          {
            "name": "showGrid",
            "type": "boolean",
            "default": "true",
            "description": "是否绘制数值方向网格线。"
          },
          {
            "name": "showTableToggle",
            "type": "boolean",
            "default": "true",
            "description": "是否显示“图表 / 表格”切换控件。"
          },
          {
            "name": "defaultHiddenSeries",
            "type": "string[]",
            "description": "默认隐藏的系列 key 列表（非受控）。"
          },
          {
            "name": "hiddenSeries",
            "type": "string[]",
            "description": "当前隐藏的系列 key 列表（受控）。"
          },
          {
            "name": "onHiddenSeriesChange",
            "type": "(hidden: string[]) => void",
            "description": "在图例中切换系列显隐时触发，至少保留一个可见系列。"
          },
          {
            "name": "isLoading",
            "type": "boolean",
            "description": "是否处于加载状态；加载时会显示加载指示器并暂不绘图。"
          },
          {
            "name": "emptyState",
            "type": "ReactNode",
            "default": "\"暂无数据\"",
            "description": "数据为空时展示的占位内容。"
          },
          {
            "name": "initialWidth",
            "type": "number",
            "description": "服务端渲染时的初始绘图宽度（像素）。传入后在静态导出阶段即可直接出图，浏览器挂载后再按容器实际宽度重绘；容器宽度固定时设为一致数值即可避免跳动。"
          },
          {
            "name": "className",
            "type": "string",
            "description": "自定义根元素类名。"
          }
        ]
      },
      {
        "name": "DonutChart",
        "description": "环形图组件，用于展示各部分占整体的比例关系，支持中心总计、图例过滤与扇区逐块键盘浏览。",
        "props": [
          {
            "name": "data",
            "type": "readonly T[]",
            "required": true,
            "description": "图表数据，每项对应一个扇区，负数按 `0` 处理；超过 4 项时保留最大的 3 项，其余合并为“其他”。"
          },
          {
            "name": "label",
            "type": "Keys<T>",
            "required": true,
            "description": "扇区名称字段名。"
          },
          {
            "name": "value",
            "type": "Keys<T>",
            "required": true,
            "description": "扇区数值字段名。"
          },
          {
            "name": "heading",
            "type": "string",
            "description": "可见标题；未传标题时请配合 `aria-label` 提供无障碍名称。"
          },
          {
            "name": "headingLevel",
            "type": "2 | 3 | 4",
            "default": "3",
            "description": "标题语义层级，按页面大纲结构选择。"
          },
          {
            "name": "description",
            "type": "ReactNode",
            "description": "标题下方的补充说明，例如统计口径或单位。"
          },
          {
            "name": "aria-label",
            "type": "string",
            "description": "未提供可见标题时的无障碍名称。"
          },
          {
            "name": "labelColumn",
            "type": "string",
            "default": "\"类别\"（英文界面为“Category”）",
            "description": "表格视图中名称列的表头名称。"
          },
          {
            "name": "valueFormat",
            "type": "Intl.NumberFormatOptions",
            "description": "数值格式化选项（`Intl.NumberFormat`），统一作用于中心总计、提示框、表格与读屏播报。"
          },
          {
            "name": "totalLabel",
            "type": "string | null",
            "default": "\"总计\"（英文界面为“Total”）",
            "description": "中心总计数字上方的提示文字；传入 `null` 可隐藏中心总计。"
          },
          {
            "name": "height",
            "type": "number",
            "default": "220",
            "description": "绘图区高度（像素），环形外径随高度自适应。"
          },
          {
            "name": "showLegend",
            "type": "boolean",
            "default": "true",
            "description": "是否显示图例。"
          },
          {
            "name": "showTableToggle",
            "type": "boolean",
            "default": "true",
            "description": "是否显示“图表 / 表格”切换控件。"
          },
          {
            "name": "defaultHiddenSeries",
            "type": "string[]",
            "description": "默认隐藏的扇区名称列表（非受控）。"
          },
          {
            "name": "hiddenSeries",
            "type": "string[]",
            "description": "当前隐藏的扇区名称列表（受控）。"
          },
          {
            "name": "onHiddenSeriesChange",
            "type": "(hidden: string[]) => void",
            "description": "在图例中切换扇区显隐时触发，至少保留一个可见扇区。"
          },
          {
            "name": "isLoading",
            "type": "boolean",
            "description": "是否处于加载状态；加载时会显示加载指示器并暂不绘图。"
          },
          {
            "name": "emptyState",
            "type": "ReactNode",
            "default": "\"暂无数据\"",
            "description": "数据为空或总计为 `0` 时展示的占位内容。"
          },
          {
            "name": "initialWidth",
            "type": "number",
            "description": "服务端渲染时的初始绘图宽度（像素）。传入后在静态导出阶段即可直接出图，浏览器挂载后再按容器实际宽度重绘；容器宽度固定时设为一致数值即可避免跳动。"
          },
          {
            "name": "className",
            "type": "string",
            "description": "自定义根元素类名。"
          }
        ]
      },
      {
        "name": "ScatterChart",
        "description": "散点图组件，用于观察两个数值变量之间的分布与关联关系，支持按分组着色、图例过滤与键盘逐点浏览。",
        "props": [
          {
            "name": "data",
            "type": "readonly T[]",
            "required": true,
            "description": "图表数据，每项为一个散点；横纵轴值均需为数字，缺失时传入 `null`（不绘制该点，表格中显示“无数据”）。"
          },
          {
            "name": "x",
            "type": "Keys<T>",
            "required": true,
            "description": "横轴数值字段名。"
          },
          {
            "name": "y",
            "type": "Keys<T>",
            "required": true,
            "description": "纵轴数值字段名。"
          },
          {
            "name": "xLabel",
            "type": "string",
            "required": true,
            "description": "横轴名称，例如“响应时间（毫秒）”，显示在横轴下方并用于提示框、表格和读屏。"
          },
          {
            "name": "yLabel",
            "type": "string",
            "required": true,
            "description": "纵轴名称，例如“错误率”，显示在纵轴上方。"
          },
          {
            "name": "group",
            "type": "Keys<T>",
            "description": "分组字段名；相同分组的点使用同一种颜色并可在图例中切换显隐，建议不超过 4 组，默认仅单组。"
          },
          {
            "name": "pointLabel",
            "type": "(d: T) => string",
            "description": "获取每个散点名称的函数（例如接口路径），用于提示框标题、表格首列和读屏；默认按序号命名为“第 N 个点”。"
          },
          {
            "name": "heading",
            "type": "string",
            "description": "可见标题；未传标题时请配合 `aria-label` 提供无障碍名称。"
          },
          {
            "name": "headingLevel",
            "type": "2 | 3 | 4",
            "default": "3",
            "description": "标题语义层级，按页面大纲结构选择。"
          },
          {
            "name": "description",
            "type": "ReactNode",
            "description": "标题下方的补充说明，例如统计口径。"
          },
          {
            "name": "aria-label",
            "type": "string",
            "description": "未提供可见标题时的无障碍名称。"
          },
          {
            "name": "xFormat",
            "type": "Intl.NumberFormatOptions",
            "description": "横轴数值格式化选项（`Intl.NumberFormat`）。"
          },
          {
            "name": "valueFormat",
            "type": "Intl.NumberFormatOptions",
            "description": "纵轴数值格式化选项（`Intl.NumberFormat`）。"
          },
          {
            "name": "xDomain",
            "type": "[number, number]",
            "description": "手动指定横轴范围 `[最小值, 最大值]`；默认按数据取整。"
          },
          {
            "name": "yDomain",
            "type": "[number, number]",
            "description": "手动指定纵轴范围 `[最小值, 最大值]`；默认按数据取整。"
          },
          {
            "name": "includeZero",
            "type": "boolean",
            "default": "false",
            "description": "坐标轴是否强制包含 `0`；散点图关注分布与相关性，默认从数据区间起止取范围。"
          },
          {
            "name": "height",
            "type": "number",
            "default": "280",
            "description": "绘图区高度（像素），不含标题与图例。"
          },
          {
            "name": "showLegend",
            "type": "boolean",
            "description": "是否显示图例；默认存在两组及以上时显示。"
          },
          {
            "name": "showGrid",
            "type": "boolean",
            "default": "true",
            "description": "是否同时绘制横向与纵向网格线。"
          },
          {
            "name": "showTableToggle",
            "type": "boolean",
            "default": "true",
            "description": "是否显示“图表 / 表格”切换控件。"
          },
          {
            "name": "defaultHiddenSeries",
            "type": "string[]",
            "description": "默认隐藏的分组名称列表（非受控）。"
          },
          {
            "name": "hiddenSeries",
            "type": "string[]",
            "description": "当前隐藏的分组名称列表（受控）。"
          },
          {
            "name": "onHiddenSeriesChange",
            "type": "(hidden: string[]) => void",
            "description": "在图例中切换分组显隐时触发，至少保留一个可见分组。"
          },
          {
            "name": "isLoading",
            "type": "boolean",
            "description": "是否处于加载状态；加载时会显示加载指示器并暂不绘图。"
          },
          {
            "name": "emptyState",
            "type": "ReactNode",
            "default": "\"暂无数据\"",
            "description": "数据为空时展示的占位内容。"
          },
          {
            "name": "initialWidth",
            "type": "number",
            "description": "服务端渲染时的初始绘图宽度（像素）。传入后在静态导出阶段即可直接出图，浏览器挂载后再按容器实际宽度重绘；容器宽度固定时设为一致数值即可避免跳动。"
          },
          {
            "name": "className",
            "type": "string",
            "description": "自定义根元素类名。"
          }
        ]
      }
    ]
  },
  "meter": {
    "slug": "meter",
    "category": "展示",
    "summary": "用于展示当前数值在已知上限中所占比例的计量条，适合存储空间或资源配额等场景。",
    "exports": [
      {
        "name": "Meter",
        "description": "计量条组件，基于 React Aria Meter 实现 `role=\"meter\"` 语义，并支持通过 `warningAt` 与 `dangerAt` 在阈值处同步切换填充条与数值的语义状态。",
        "props": [
          {
            "name": "label",
            "type": "ReactNode",
            "description": "可见标签，例如“存储空间”；未传可见标签时需通过 `aria-label` 指定无障碍名称。"
          },
          {
            "name": "showValueLabel",
            "type": "boolean",
            "default": "true",
            "description": "是否在标签右侧展示格式化后的数值；默认展示百分比，也可通过 `formatOptions` 或 `valueLabel` 自定义为“18.4 GB / 20 GB”。"
          },
          {
            "name": "warningAt",
            "type": "number",
            "description": "占比达到该阈值（0–1）时切换为警告态，例如 `0.8`。"
          },
          {
            "name": "dangerAt",
            "type": "number",
            "description": "占比达到该阈值（0–1）时切换为危险态，例如 `0.95`。"
          },
          {
            "name": "className",
            "type": "string",
            "description": "自定义根元素类名。"
          }
        ]
      }
    ]
  },
  "progress-bar": {
    "slug": "progress-bar",
    "category": "反馈",
    "summary": "用于展示已知进度的任务或资源占用，例如文件上传、数据导入和存储空间用量。 若任务时长未知且区域较小，可改用 Spinner，或开启 `isIndeterminate`。",
    "exports": [
      {
        "name": "ProgressBar",
        "description": "基于 React Aria `ProgressBar` 封装，向辅助技术暴露 `role=\"progressbar\"` 及进度数值。 填充条采用强调色标示进行中的状态；开启 `isIndeterminate` 时改为往复滑动的加载条。",
        "props": [
          {
            "name": "label",
            "type": "ReactNode",
            "description": "可见标签，例如“正在上传 2026年度运营周报.pdf”。隐藏标签时请传入 `aria-label`。"
          },
          {
            "name": "showValueLabel",
            "type": "boolean",
            "default": "true",
            "description": "是否在标签右侧展示当前进度数值，默认格式化为百分比，也可通过 `formatOptions` 或 `valueLabel` 自定义。"
          },
          {
            "name": "className",
            "type": "string",
            "description": "根元素上的类名。"
          }
        ]
      }
    ]
  },
  "progress-circle": {
    "slug": "progress-circle",
    "category": "反馈",
    "summary": "在空间紧凑的位置展示环形进度，适合文件列表行内上传状态、按钮旁或侧边栏用量提示。 若空间足够放置文字标签，优先使用 ProgressBar；耗时未知时可改用 Spinner 或开启 `isIndeterminate`。",
    "exports": [
      {
        "name": "ProgressCircle",
        "description": "基于 React Aria `ProgressBar` 的环形进度指示器，向辅助技术暴露 `role=\"progressbar\"` 与当前数值。 填充弧采用强调色；开启 `isIndeterminate` 时渲染为持续旋转的圆弧。",
        "props": [
          {
            "name": "aria-label",
            "type": "string",
            "required": true,
            "description": "读屏名称，例如“正在上传 2026年度运营周报.pdf”。进度环旁没有可见标签，因此为必填项。"
          },
          {
            "name": "size",
            "type": "\"sm\" | \"md\" | \"lg\"",
            "values": [
              "sm",
              "md",
              "lg"
            ],
            "default": "\"md\"",
            "description": "圆环尺寸：`sm`（16px）适合行内文字旁，`md`（24px）适合列表项与按钮旁，`lg`（48px）支持在圆环中心显示数值。"
          },
          {
            "name": "showValueLabel",
            "type": "boolean",
            "default": "false",
            "description": "是否在圆环中心显示进度数值（默认百分比），仅在 `lg` 尺寸下生效。"
          },
          {
            "name": "className",
            "type": "string",
            "description": "根元素上的类名。"
          }
        ]
      }
    ]
  },
  "sparkline": {
    "slug": "sparkline",
    "category": "数据",
    "summary": "在行内文字、表格单元格或统计卡片中嵌入迷你趋势图，用于快速浏览数据走向而无需展示坐标轴。 需要对比多组系列或读取精确数值时，请改用 LineChart。",
    "exports": [
      {
        "name": "Sparkline",
        "description": "渲染随容器宽度自适应拉伸（保持线宽不变）且支持服务端渲染的 SVG 迷你趋势图。 读屏会将其识别为图片并播报“指标名称，从首值到末值，最低值，最高值”。",
        "props": [
          {
            "name": "data",
            "type": "readonly (number | null)[]",
            "required": true,
            "description": "按时间顺序排列的数值序列，传入 `null` 表示该时间点数据缺失并使折线断开。"
          },
          {
            "name": "aria-label",
            "type": "string",
            "description": "趋势图的读屏名称（如“近 24 日华东干线日均发车量”），会与起止及极值摘要拼接播报；设置 `aria-hidden` 时可省略。"
          },
          {
            "name": "aria-hidden",
            "type": "boolean",
            "description": "当周边文字已完整表达趋势时传入 `true`，使屏幕阅读器跳过此图形。"
          },
          {
            "name": "variant",
            "type": "\"line\" | \"area\"",
            "values": [
              "line",
              "area"
            ],
            "default": "\"line\"",
            "description": "展示形式：`line` 仅绘制折线，`area` 在折线下方填充浅色面积。"
          },
          {
            "name": "height",
            "type": "number",
            "default": "32",
            "description": "图形高度（单位为像素），宽度自动撑满所在容器。"
          },
          {
            "name": "valueFormat",
            "type": "Intl.NumberFormatOptions",
            "description": "传递给 `Intl.NumberFormat` 的格式化选项，用于生成读屏播报的数字摘要。"
          },
          {
            "name": "isLoading",
            "type": "boolean",
            "description": "是否处于加载中，开启后按统一的延迟规则显示等高占位骨架。 占位对读屏隐藏，加载中状态应由外层区域的 `aria-busy` 负责说明。"
          },
          {
            "name": "className",
            "type": "string",
            "description": "根元素上的类名，可通过外层设置 `--ui-sparkline-color` 覆盖线条颜色（默认 `--series-1`）。"
          }
        ]
      }
    ]
  },
  "animated-number": {
    "slug": "animated-number",
    "category": "数据",
    "summary": "用于展示实时或周期性变化的数值，通过逐位滚动和可选差值提示直观呈现增减方向与幅度。",
    "exports": [
      {
        "name": "AnimatedNumber",
        "description": "动态数值组件，基于 NumberFlow（MIT），根据系统与站点动效偏好自动切换滚动或即时更新，并向读屏暴露格式化后的完整文本。",
        "props": [
          {
            "name": "value",
            "type": "number",
            "required": true,
            "description": "当前数值。"
          },
          {
            "name": "format",
            "type": "Format",
            "description": "数值格式（`Intl.NumberFormat` 选项），例如 `{ style: \"currency\", currency: \"CNY\" }` 或 `{ notation: \"compact\" }`；不支持科学计数法。"
          },
          {
            "name": "prefix",
            "type": "string",
            "description": "数值前缀文本，例如“约”。"
          },
          {
            "name": "suffix",
            "type": "string",
            "description": "数值后缀文本，例如“/月”。"
          },
          {
            "name": "showChange",
            "type": "boolean",
            "default": "false",
            "description": "数值变化时是否在右侧短暂浮出累计差值（例如 `+18`、`−3`）；差值不占文档流宽度，注意在右侧留出间距。 短时间内的连续变化会合并为同一轮累计值，仅作视觉提示，不影响读屏读取完整数值。"
          },
          {
            "name": "changeFormat",
            "type": "Intl.NumberFormatOptions",
            "description": "差值的格式化选项；默认沿用 `format`，并始终显示正负号。"
          },
          {
            "name": "positiveIs",
            "type": "\"up\" | \"down\" | \"neutral\"",
            "values": [
              "up",
              "down",
              "neutral"
            ],
            "default": "\"neutral\"",
            "description": "正负趋势的语义倾向：`up` 表示增长为正向（如营收、在线人数），`down` 表示增长为负向（如成本、排队数），`neutral` 为中性灰色。"
          },
          {
            "name": "className",
            "type": "string",
            "description": "自定义根元素类名。"
          },
          {
            "name": "ref",
            "type": "Ref<HTMLSpanElement>",
            "description": "根元素引用。"
          }
        ]
      }
    ]
  },
  "field": {
    "slug": "field",
    "category": "表单",
    "summary": "提供表单字段共用的标签、说明文字与错误信息部件，在 TextField、Select 等字段组件内部组合使用，React Aria 会自动完成与输入框的无障碍关联。",
    "exports": [
      {
        "name": "Label",
        "description": "字段标签。每个输入框都必须提供可见标签，不要用 placeholder 代替。",
        "props": []
      },
      {
        "name": "Description",
        "description": "字段说明文字，显示在输入框下方，读屏会在聚焦输入框时一并读出。",
        "props": []
      },
      {
        "name": "FieldError",
        "description": "字段错误信息，仅在字段校验失败时渲染（浏览器原生校验气泡已由 React Aria 屏蔽）。 未传入自定义内容时，会自动将浏览器内置校验文案转换为当前页面语言（由 UIProvider 指定）的提示文案。",
        "props": []
      }
    ]
  },
  "checkbox": {
    "slug": "checkbox",
    "category": "表单",
    "summary": "提供独立的是/否勾选项（例如同意服务条款或启用配置），也可配合 CheckboxGroup 组成多选分组。 切换后立即生效的设置请使用 Switch，单选场景请使用 RadioGroup。",
    "exports": [
      {
        "name": "Checkbox",
        "description": "基于 React Aria Checkbox 实现，底层为原生 checkbox，支持空格键切换以及表单原生提交与重置。 半选态（isIndeterminate）适用于代表一组子选项的“全选”控制框。",
        "props": [
          {
            "name": "children",
            "type": "ReactNode",
            "description": "选项标题，点击整行区域（包含方框与文字）均可切换选中状态。"
          },
          {
            "name": "description",
            "type": "ReactNode",
            "description": "选项下方的补充说明，读屏器会在聚焦时一并播报。"
          },
          {
            "name": "variant",
            "type": "\"default\" | \"card\"",
            "values": [
              "default",
              "card"
            ],
            "default": "\"default\"",
            "description": "外观样式。设为 card 时渲染为可点击卡片，勾选框位于右侧并在选中时加深边框，适合每项都有说明的配置选择。"
          },
          {
            "name": "ref",
            "type": "Ref<HTMLLabelElement>",
            "description": "指向底层的 label 元素。"
          }
        ]
      },
      {
        "name": "CheckboxGroup",
        "description": "组织多个可多选的勾选框并共用标签与错误提示，value 为所有已选项的 value 数组。",
        "props": [
          {
            "name": "label",
            "type": "ReactNode",
            "description": "整组的标题，例如“通知方式”。"
          },
          {
            "name": "description",
            "type": "ReactNode",
            "description": "整组的补充说明文字。"
          },
          {
            "name": "errorMessage",
            "type": "string | ((validation: ValidationResult) => string)",
            "description": "校验失败时显示的错误提示，例如“至少选择一项”。"
          },
          {
            "name": "orientation",
            "type": "\"vertical\" | \"horizontal\"",
            "values": [
              "vertical",
              "horizontal"
            ],
            "default": "\"vertical\"",
            "description": "选项排列方向。选项文字较长或数量超过 3 个时建议使用纵向排列。"
          },
          {
            "name": "children",
            "type": "ReactNode",
            "description": "组内的 Checkbox 选项。"
          },
          {
            "name": "ref",
            "type": "Ref<HTMLDivElement>",
            "description": "指向底层的 div 元素。"
          }
        ]
      }
    ]
  },
  "number-field": {
    "slug": "number-field",
    "category": "表单",
    "summary": "用于输入数量、金额、百分比等需要精确控制与步进微调的数值，支持左右步进按钮、滚轮数字动效、边界回弹反馈与本地化格式显示。",
    "exports": [
      {
        "name": "NumberField",
        "description": "数字输入框，基于 React Aria NumberField。左侧为 `−` 按钮、右侧为 `+` 按钮、居中展示带逐位滚轮动效的格式化数值； 支持长按加速步进、边界弹簧顶撞与提示、方向键 / `PageUp` / `PageDown` ",
        "props": [
          {
            "name": "label",
            "type": "ReactNode",
            "description": "可见标签。若不显示可见标签，需传入 `aria-label`。"
          },
          {
            "name": "description",
            "type": "ReactNode",
            "description": "输入框下方的说明文字，如取值范围和单位说明。"
          },
          {
            "name": "errorMessage",
            "type": "string | ((validation: ValidationResult) => string)",
            "description": "校验失败时显示的错误信息。"
          },
          {
            "name": "placeholder",
            "type": "string",
            "description": "占位文字。"
          },
          {
            "name": "size",
            "type": "\"sm\" | \"md\" | \"lg\"",
            "values": [
              "sm",
              "md",
              "lg"
            ],
            "default": "\"md\"",
            "description": "控件尺寸。"
          },
          {
            "name": "prefix",
            "type": "NumberFieldAffix",
            "description": "输入框左侧的固定或动态前缀（如“¥”），读屏会作为补充说明读出。货币和百分比优先使用 `formatOptions`。"
          },
          {
            "name": "suffix",
            "type": "NumberFieldAffix",
            "description": "输入框右侧的固定或动态后缀（如“元/月”“台”“天”），读屏会作为补充说明读出。"
          },
          {
            "name": "isScrubbable",
            "type": "boolean",
            "description": "是否开启按住标签左右拖动调值（每 4px 调整一个 `step`，按住 `Shift` 快十倍，按住 `Alt` 慢十倍），适用于属性面板等需要高频微调的场景，需配合可见 `label` 使用。"
          },
          {
            "name": "limitHint",
            "type": "boolean | ((edge: \"min\" | \"max\", limit: number) => string)",
            "default": "true",
            "description": "触及最小或最大边界时是否在标签右侧浮出简短范围提示（如“最大 99”）；传 `false` 关闭，传函数可自定义文案。"
          },
          {
            "name": "ref",
            "type": "Ref<HTMLInputElement>",
            "description": "指向底层 `input` 元素的引用。"
          }
        ]
      }
    ]
  },
  "radio-group": {
    "slug": "radio-group",
    "category": "表单",
    "summary": "在两到五个互斥选项中进行单选的表单控件，支持默认单选、卡片对比与图片缩略图三种形态。",
    "exports": [
      {
        "name": "RadioGroup",
        "description": "基于 React Aria RadioGroup 封装，底层使用原生 radio，整组仅占用一个 Tab 焦点位并以方向键切换选项。",
        "props": [
          {
            "name": "label",
            "type": "ReactNode",
            "description": "整组的可见标签，例如“发票类型”。"
          },
          {
            "name": "description",
            "type": "ReactNode",
            "description": "整组的补充说明。"
          },
          {
            "name": "errorMessage",
            "type": "string | ((validation: ValidationResult) => string)",
            "description": "校验失败时显示的错误提示，例如“请选择发票类型”。"
          },
          {
            "name": "children",
            "type": "ReactNode",
            "description": "组内包含的 Radio 选项。"
          },
          {
            "name": "ref",
            "type": "Ref<HTMLDivElement>",
            "description": "指向根元素的引用。"
          }
        ]
      },
      {
        "name": "Radio",
        "description": "单选组内的单个选项，通过 value 指定提交值。",
        "props": [
          {
            "name": "children",
            "type": "ReactNode",
            "description": "选项显示文字，整行区域均可点击。"
          },
          {
            "name": "description",
            "type": "ReactNode",
            "description": "选项下方的补充说明，聚焦时随选项一并由读屏软件读出。"
          },
          {
            "name": "variant",
            "type": "\"default\" | \"card\" | \"image\"",
            "values": [
              "default",
              "card",
              "image"
            ],
            "default": "\"default\"",
            "description": "选项展示形态。card 将整行渲染为可点击卡片并把单选圆圈置于右侧；image 在上方展示缩略图并在选中时显示描边与角标。"
          },
          {
            "name": "image",
            "type": "ReactNode",
            "description": "在 variant=\"image\" 时展示的缩略图；图片仅作视觉装饰，选项名称仍需写在 children 中。"
          }
        ]
      }
    ]
  },
  "segmented-control": {
    "slug": "segmented-control",
    "category": "表单",
    "summary": "用于在两到五个互斥选项之间切换并立即生效的分段选择控件，例如视图切换或界面主题选择。",
    "exports": [
      {
        "name": "SegmentedControl",
        "description": "基于单选且不可取消的 ToggleButtonGroup 封装，提供滑动指示器与溢出横向滚动支持，使用时需传入 aria-label。",
        "props": [
          {
            "name": "children",
            "type": "ReactNode",
            "description": "包含若干 Segment 选项。"
          },
          {
            "name": "selectedKey",
            "type": "Key",
            "description": "当前选中项的 id（受控）。"
          },
          {
            "name": "defaultSelectedKey",
            "type": "Key",
            "description": "默认选中项的 id（非受控）。"
          },
          {
            "name": "onSelectionChange",
            "type": "(key: Key) => void",
            "description": "选中项变化时触发的回调。"
          },
          {
            "name": "size",
            "type": "\"sm\" | \"md\"",
            "values": [
              "sm",
              "md"
            ],
            "default": "\"md\"",
            "description": "控件尺寸，对应标准小号与中号控件高度。"
          },
          {
            "name": "ref",
            "type": "Ref<HTMLDivElement>",
            "description": "指向根元素的引用。"
          }
        ]
      },
      {
        "name": "Segment",
        "description": "分段控件内的单个选项。",
        "props": [
          {
            "name": "id",
            "type": "Key",
            "required": true,
            "description": "选项唯一标识，与 SegmentedControl 的 selectedKey 对应。"
          },
          {
            "name": "children",
            "type": "ReactNode",
            "description": "选项显示文字；若仅展示图标，则必须传入 aria-label。"
          },
          {
            "name": "icon",
            "type": "ReactNode",
            "description": "文字前置的装饰图标。"
          }
        ]
      }
    ]
  },
  "select": {
    "slug": "select",
    "category": "表单",
    "summary": "下拉选择器，用于从一组固定选项中进行单选或多选，配合 `ListBoxItem` 和 `ListBoxSection` 组织列表项。",
    "exports": [
      {
        "name": "Select",
        "description": "下拉选择器，基于 React Aria `Select` 封装。内置隐藏原生 `select` 以支持表单提交与自动填充，设置 `selectionMode=\"multiple\"` 可开启多选。",
        "props": [
          {
            "name": "label",
            "type": "ReactNode",
            "description": "可见标签；需要隐藏可见标签时请传入 `aria-label`。"
          },
          {
            "name": "description",
            "type": "ReactNode",
            "description": "下拉框下方的辅助说明文字。"
          },
          {
            "name": "errorMessage",
            "type": "string | ((validation: ValidationResult) => string)",
            "description": "校验失败时显示的错误信息。"
          },
          {
            "name": "size",
            "type": "\"sm\" | \"md\" | \"lg\"",
            "values": [
              "sm",
              "md",
              "lg"
            ],
            "default": "\"md\"",
            "description": "控件尺寸，对应高度 `--control-sm`、`--control-md`、`--control-lg`，触屏设备会自动增加点击高度。"
          },
          {
            "name": "items",
            "type": "Iterable<T>",
            "description": "选项数据源，仅在配合渲染函数形式的 `children` 时需要传入。"
          },
          {
            "name": "children",
            "type": "ReactNode | ((item: T) => ReactNode)",
            "description": "选项内容，可直接传入静态 `ListBoxItem` / `ListBoxSection`，或配合 `items` 传入渲染函数。"
          },
          {
            "name": "isClearable",
            "type": "boolean",
            "default": "false",
            "description": "有选中值时是否在右侧显示清除按钮（不进入 `Tab` 键序，键盘用户在触发器上按 `Delete` 或 `Backspace` 即可清除）。"
          },
          {
            "name": "ref",
            "type": "Ref<HTMLDivElement>",
            "description": "指向根元素。"
          }
        ]
      }
    ]
  },
  "listbox": {
    "slug": "listbox",
    "category": "集合",
    "summary": "展示一列可供单选或多选的选项，既可单独放置在面板中，也用作 Select 和 ComboBox 的下拉列表。",
    "exports": [
      {
        "name": "ListBox",
        "description": "支持键盘方向键移动、首字母跳转、Home / End 及多选 Shift 连选的选项列表。 列表为空时默认显示“暂无选项”，可通过 `renderEmptyState` 自定义。",
        "props": [
          {
            "name": "children",
            "type": "ReactNode | ((item: T) => ReactNode)",
            "description": "列表项，可静态传入 ListBoxItem / ListBoxSection，或配合 `items` 传入渲染函数。"
          },
          {
            "name": "ref",
            "type": "Ref<HTMLDivElement>",
            "description": "指向底层 div 元素。"
          }
        ]
      },
      {
        "name": "ListBoxItem",
        "description": "单个选项；内容不是纯字符串时请传入 `textValue` 供首字母跳转和读屏朗读。",
        "props": [
          {
            "name": "children",
            "type": "ReactNode",
            "description": "选项显示内容。"
          },
          {
            "name": "description",
            "type": "ReactNode",
            "description": "选项下方的补充说明。"
          },
          {
            "name": "icon",
            "type": "ReactNode",
            "description": "选项文字前的装饰性图标。"
          }
        ]
      },
      {
        "name": "ListBoxSection",
        "description": "带分组标题的一组选项，读屏器会关联朗读分组名称。",
        "props": [
          {
            "name": "header",
            "type": "ReactNode",
            "description": "分组标题，避免使用会触发浏览器原生悬浮提示的 title 属性。"
          },
          {
            "name": "children",
            "type": "ReactNode | ((item: T) => ReactNode)",
            "description": "组内选项，可静态传入 ListBoxItem 或配合 `items` 传入渲染函数。"
          }
        ]
      }
    ]
  },
  "slider": {
    "slug": "slider",
    "category": "表单",
    "summary": "在连续范围或有序档位中拖动选值的滑块控件，支持单值、区间以及跟随滑块的数值气泡。",
    "exports": [
      {
        "name": "Slider",
        "description": "基于 React Aria Slider 封装，底层使用原生 range input，支持方向键步进、区间双滑块以及档位读屏名称映射。",
        "props": [
          {
            "name": "label",
            "type": "ReactNode",
            "description": "可见标签；未显示可见标签时需传入 aria-label。"
          },
          {
            "name": "showValue",
            "type": "boolean | \"thumb\"",
            "default": "true",
            "description": "当前数值的显示位置：true 显示在标签右侧，“thumb”在每个滑块上方显示跟随气泡，false 则不显示。"
          },
          {
            "name": "thumbLabels",
            "type": "string[]",
            "description": "区间滑块中两个滑块各自的读屏名称，例如 `[\"最低价\", \"最高价\"]`。"
          },
          {
            "name": "stops",
            "type": "(string | SliderStop)[]",
            "description": "按从低到高排列的命名档位。传入 stops 后滑块只能停留在对应档位，值为从 0 开始的索引，且仅支持横向单值模式。"
          },
          {
            "name": "endLabels",
            "type": "[ReactNode, ReactNode]",
            "description": "轨道两端下方展示的方向提示文案，例如 `[\"更快\", \"更深入\"]`。"
          },
          {
            "name": "emphasizeLast",
            "type": "boolean",
            "description": "是否在停留在最后一档时启用强调提示与波纹效果（需配合 stops 使用），适用于“最高档有额外代价”的场景；减弱动效模式下直接切换颜色。"
          },
          {
            "name": "name",
            "type": "string",
            "description": "表单提交字段名，区间滑块会以同名提交两个数值。"
          },
          {
            "name": "ref",
            "type": "Ref<HTMLDivElement>",
            "description": "指向根元素的引用。"
          }
        ]
      }
    ]
  },
  "switch": {
    "slug": "switch",
    "category": "表单",
    "summary": "用于切换后立即生效设置的开关控件，例如桌面通知或自动更新。",
    "exports": [
      {
        "name": "Switch",
        "description": "基于 React Aria Switch 封装，底层渲染带 role=\"switch\" 的原生 checkbox；可通过设置 data-control=\"accent\" 启用蓝色开启态。",
        "props": [
          {
            "name": "children",
            "type": "ReactNode",
            "description": "设置项名称，整行均可点击；建议使用“邮件通知”等名词短语，避免使用带动词的句子。"
          },
          {
            "name": "description",
            "type": "ReactNode",
            "description": "名称下方的补充说明，聚焦时随名称一并由读屏软件读出。"
          },
          {
            "name": "variant",
            "type": "\"default\" | \"card\"",
            "values": [
              "default",
              "card"
            ],
            "default": "\"default\"",
            "description": "展示形态。card 将整行渲染为带边框的可点击卡片并将开关置于右侧，开启时卡片边框保持不变。"
          },
          {
            "name": "size",
            "type": "\"sm\" | \"md\"",
            "values": [
              "sm",
              "md"
            ],
            "default": "\"md\"",
            "description": "控件尺寸。md 适用于常规表单与设置页，sm 适用于表格行或工具栏等紧凑场景，触屏设备上会自动放大。"
          },
          {
            "name": "ref",
            "type": "Ref<HTMLLabelElement>",
            "description": "指向底层 label 元素的引用。"
          }
        ]
      }
    ]
  },
  "form": {
    "slug": "form",
    "category": "表单",
    "summary": "提供表单布局与校验容器，包含纵向排列并接管校验的 Form、字段分组 Fieldset、短字段并排容器 FormRow 与操作按钮行 FormActions。",
    "exports": [
      {
        "name": "Form",
        "description": "表单容器，基于 React Aria Form。提交时校验所有字段，将错误显示在字段下方并把焦点移到第一个出错字段； 服务端错误通过 `validationErrors` 按字段 `name` 传入，用户修改该字段并失焦后自动清除。",
        "props": [
          {
            "name": "ref",
            "type": "Ref<HTMLFormElement>",
            "description": "指向底层 `form` 元素的引用。"
          }
        ]
      },
      {
        "name": "Fieldset",
        "description": "字段分组容器，渲染为原生 `fieldset` 与 `legend`。单选组与多选组自身已带分组语义，无需再嵌套一层。",
        "props": [
          {
            "name": "heading",
            "type": "ReactNode",
            "required": true,
            "description": "分组标题（`legend`），如“收货地址”。读屏进入组内第一个字段时会读出。"
          },
          {
            "name": "description",
            "type": "ReactNode",
            "description": "标题下方的补充说明，通过 `aria-describedby` 关联到整组。"
          },
          {
            "name": "children",
            "type": "ReactNode",
            "required": true,
            "description": "组内的字段内容。"
          },
          {
            "name": "className",
            "type": "string",
            "description": "附加到根元素的自定义类名。"
          }
        ]
      },
      {
        "name": "FormRow",
        "description": "短字段并排容器，每个字段保持至少 200px 宽度，空间不足时自动换行。",
        "props": [
          {
            "name": "children",
            "type": "ReactNode",
            "required": true,
            "description": "需要并排展示的短字段，如姓与名、城市与邮编。"
          }
        ]
      },
      {
        "name": "FormActions",
        "description": "表单底部的操作按钮行。",
        "props": [
          {
            "name": "children",
            "type": "ReactNode",
            "required": true,
            "description": "操作按钮，通常将主按钮放在最前面。"
          },
          {
            "name": "align",
            "type": "\"start\" | \"end\"",
            "values": [
              "start",
              "end"
            ],
            "default": "\"start\"",
            "description": "按钮对齐方式。页面表单中一般靠左与字段对齐；对话框底部的操作行请改用 DialogFooter。"
          }
        ]
      }
    ]
  },
  "text-field": {
    "slug": "text-field",
    "category": "表单",
    "summary": "带标签、格式提示与校验反馈的单行文本输入框，支持前缀、后缀与装饰图标。",
    "exports": [
      {
        "name": "TextField",
        "description": "单行文本输入框，基于 React Aria TextField，自动完成标签、说明文字与错误提示的无障碍关联。",
        "props": [
          {
            "name": "label",
            "type": "ReactNode",
            "description": "可见标签。若不显示可见标签，需传入 `aria-label`，不要用 `placeholder` 代替标签。"
          },
          {
            "name": "description",
            "type": "ReactNode",
            "description": "输入框下方的补充说明文字（如格式要求），读屏会在聚焦时一并读出。"
          },
          {
            "name": "errorMessage",
            "type": "string | ((validation: ValidationResult) => string)",
            "description": "校验失败时显示的错误信息，可传入固定文案或根据校验结果动态返回。"
          },
          {
            "name": "placeholder",
            "type": "string",
            "description": "占位文字，仅用于输入示例（如“name@company.cn”），不能替代标签或说明文字。"
          },
          {
            "name": "type",
            "type": "\"text\" | \"email\" | \"url\" | \"tel\"",
            "values": [
              "text",
              "email",
              "url",
              "tel"
            ],
            "default": "\"text\"",
            "description": "输入内容类型，影响移动端软键盘类型与浏览器自动填充行为；密码输入请使用 PasswordField。"
          },
          {
            "name": "size",
            "type": "\"sm\" | \"md\" | \"lg\"",
            "values": [
              "sm",
              "md",
              "lg"
            ],
            "default": "\"md\"",
            "description": "控件尺寸。触屏设备上会自动适配最小触控高度与 16px 字号，避免 iOS 聚焦时放大页面。"
          },
          {
            "name": "icon",
            "type": "ReactNode",
            "description": "输入框左侧的装饰性图标，对读屏隐藏。"
          },
          {
            "name": "prefix",
            "type": "ReactNode",
            "description": "输入框左侧的固定前缀文字（如“https://”“¥”），不计入输入值，读屏会作为补充说明读出；与 `icon` 二选一使用。"
          },
          {
            "name": "suffix",
            "type": "ReactNode",
            "description": "输入框右侧的固定后缀文字（如“.yxqi.cn”“元”“%”），不计入输入值，读屏会作为补充说明读出。"
          },
          {
            "name": "ref",
            "type": "Ref<HTMLInputElement>",
            "description": "指向底层 `input` 元素的引用。"
          }
        ]
      },
      {
        "name": "Input",
        "description": "统一样式的原生输入框，用于在自定义字段组件中组合标签与校验逻辑；常规场景直接使用 TextField 即可。",
        "props": [
          {
            "name": "ref",
            "type": "Ref<HTMLInputElement>",
            "description": "指向底层 `input` 元素的引用。"
          }
        ]
      },
      {
        "name": "useAffixes",
        "description": "输入框的前后缀（TextField、NumberField 共用）： - 有前后缀时，边框画在外层（.ui-text-field__control），输入框本身透明，前后缀和输入框排成一行； - 前后缀通过 aria-describedby",
        "props": []
      }
    ]
  },
  "text-area": {
    "slug": "text-area",
    "category": "表单",
    "summary": "支持自动增高、字数统计与行内续写建议的多行文本输入框，适用于备注、反馈与长文本录入。",
    "exports": [
      {
        "name": "TextArea",
        "description": "多行文本输入框，基于 React Aria TextField 与 TextArea，自动完成标签、说明和错误提示的无障碍关联。 传入 `maxLength` 时会在右下角展示“已输入 / 上限”计数并通过 `aria-describedb",
        "props": [
          {
            "name": "label",
            "type": "ReactNode",
            "description": "可见标签。若不显示可见标签，需传入 `aria-label`。"
          },
          {
            "name": "description",
            "type": "ReactNode",
            "description": "输入框下方的补充说明文字。"
          },
          {
            "name": "errorMessage",
            "type": "string | ((validation: ValidationResult) => string)",
            "description": "校验失败时显示的错误信息。"
          },
          {
            "name": "placeholder",
            "type": "string",
            "description": "占位文字，仅用于输入示例，不可替代标签或说明文字。"
          },
          {
            "name": "rows",
            "type": "number",
            "default": "3",
            "description": "最小显示行数。"
          },
          {
            "name": "maxRows",
            "type": "number",
            "description": "最大显示行数，超出后在框内滚动；未设置时随内容持续增高。"
          },
          {
            "name": "ref",
            "type": "Ref<HTMLTextAreaElement>",
            "description": "指向底层 `textarea` 元素的引用。"
          },
          {
            "name": "getCompletion",
            "type": "(text: string, signal: AbortSignal) => Promise<string | null ...",
            "description": "行内补全回调。当用户停止输入并保持光标位于文本末尾时触发，返回接在光标后的续写建议，无建议时返回 `null` 或空字符串； 继续输入或失焦时 `signal` 会中止。用户按 `Tab` 接受全部、`Ctrl + →` 接受一个词、按 `"
          },
          {
            "name": "completionDelay",
            "type": "number",
            "default": "500",
            "description": "停止输入后等待触发补全请求的延迟（毫秒）。"
          }
        ]
      }
    ]
  },
  "unit-field": {
    "slug": "unit-field",
    "category": "表单",
    "summary": "支持单位切换的数值输入框，界面按所选单位展示与编辑，传入和传出的数值始终以基础单位计算。",
    "exports": [
      {
        "name": "UnitField",
        "description": "带单位切换的数值输入框，内部组合 NumberField（按换算后的边界校验）与 Select（仅控制展示单位）。",
        "props": [
          {
            "name": "units",
            "type": "readonly UnitDefinition[]",
            "required": true,
            "description": "可选单位列表，至少包含一项，`id` 不能重复且 `factor` 必须为有限正数。"
          },
          {
            "name": "label",
            "type": "ReactNode",
            "required": true,
            "description": "数字输入框的可见标签，如“文件大小”。"
          },
          {
            "name": "description",
            "type": "ReactNode",
            "description": "输入框下方的补充说明文字。"
          },
          {
            "name": "value",
            "type": "number | null",
            "description": "当前数值（受控，以基础单位计），`null` 表示未填写。"
          },
          {
            "name": "defaultValue",
            "type": "number | null",
            "description": "默认数值（非受控，以基础单位计），默认为空。"
          },
          {
            "name": "onChange",
            "type": "(value: number | null) => void",
            "description": "数值变化时触发，参数以基础单位计，清空后返回 `null`；仅切换显示单位时不触发。"
          },
          {
            "name": "unit",
            "type": "string",
            "description": "当前选中的显示单位 `id`（受控）。"
          },
          {
            "name": "defaultUnit",
            "type": "string",
            "description": "默认选中的显示单位 `id`，未传入时默认取 `units` 第一项。"
          },
          {
            "name": "onUnitChange",
            "type": "(unit: string) => void",
            "description": "切换显示单位时触发。"
          },
          {
            "name": "minValue",
            "type": "number",
            "description": "最小值（以基础单位计）。"
          },
          {
            "name": "maxValue",
            "type": "number",
            "description": "最大值（以基础单位计）。"
          },
          {
            "name": "step",
            "type": "number",
            "default": "1",
            "description": "方向键与步进按钮每次增减的基础单位数值。"
          },
          {
            "name": "size",
            "type": "\"sm\" | \"md\" | \"lg\"",
            "values": [
              "sm",
              "md",
              "lg"
            ],
            "default": "\"md\"",
            "description": "控件尺寸，同时作用于内部的 NumberField 与 Select。"
          },
          {
            "name": "isRequired",
            "type": "boolean",
            "description": "是否为必填项。"
          },
          {
            "name": "isDisabled",
            "type": "boolean",
            "description": "是否同时禁用数字输入框与单位选择框。"
          },
          {
            "name": "isReadOnly",
            "type": "boolean",
            "description": "是否为只读状态（既不可修改数值，也不能切换单位）。"
          },
          {
            "name": "isInvalid",
            "type": "boolean",
            "description": "是否标记为校验失败状态。"
          },
          {
            "name": "errorMessage",
            "type": "string",
            "description": "校验失败时显示的错误提示文案。"
          },
          {
            "name": "className",
            "type": "string",
            "description": "附加到根元素的自定义类名。"
          },
          {
            "name": "ref",
            "type": "Ref<HTMLInputElement>",
            "description": "指向底层数字输入框元素的引用。"
          }
        ]
      }
    ]
  },
  "search-field": {
    "slug": "search-field",
    "category": "表单",
    "summary": "用于在当前页面、列表或表格中进行关键字搜索与筛选，左侧带搜索图标，输入内容后自动显示清除按钮。",
    "exports": [
      {
        "name": "SearchField",
        "description": "搜索输入框，基于 React Aria SearchField。采用 `type=\"search\"`，支持按 `Esc` 清空与 `Enter` 触发 `onSubmit`； 清除按钮不参与 `Tab` 顺序，点击后焦点回到输入框。",
        "props": [
          {
            "name": "label",
            "type": "ReactNode",
            "description": "可见标签。搜索框常省略可见标签，此时必须传入 `aria-label`（如“搜索就诊科室”）。"
          },
          {
            "name": "description",
            "type": "ReactNode",
            "description": "输入框下方的补充说明文字。"
          },
          {
            "name": "errorMessage",
            "type": "string | ((validation: ValidationResult) => string)",
            "description": "校验失败时显示的错误信息。"
          },
          {
            "name": "placeholder",
            "type": "string",
            "description": "占位文字，如“输入科室名称”。"
          },
          {
            "name": "size",
            "type": "\"sm\" | \"md\" | \"lg\"",
            "values": [
              "sm",
              "md",
              "lg"
            ],
            "default": "\"md\"",
            "description": "控件尺寸。"
          },
          {
            "name": "ref",
            "type": "Ref<HTMLInputElement>",
            "description": "指向底层 `input` 元素的引用。"
          }
        ]
      }
    ]
  },
  "combo-box": {
    "slug": "combo-box",
    "category": "表单",
    "summary": "支持输入筛选、中文拼音匹配以及异步加载的组合框，适用于选项数量较多或需要允许自定义输入的场景。",
    "exports": [
      {
        "name": "ComboBox",
        "description": "组合框组件，基于 React Aria `ComboBox` 封装。输入时按“包含”过滤并支持拼音匹配，组字期间暂不筛选；开启 `allowsCustomValue` 时允许输入列表之外的值。",
        "props": [
          {
            "name": "label",
            "type": "ReactNode",
            "description": "可见标签；不显示可见标签时请传入 `aria-label`。"
          },
          {
            "name": "description",
            "type": "ReactNode",
            "description": "输入框下方的辅助说明文字。"
          },
          {
            "name": "errorMessage",
            "type": "string | ((validation: ValidationResult) => string)",
            "description": "校验失败时显示的错误信息。"
          },
          {
            "name": "placeholder",
            "type": "string",
            "description": "输入框占位文字，例如“输入城市名称”。"
          },
          {
            "name": "size",
            "type": "\"sm\" | \"md\" | \"lg\"",
            "values": [
              "sm",
              "md",
              "lg"
            ],
            "default": "\"md\"",
            "description": "尺寸，对应控件高度 `--control-sm`、`--control-md`、`--control-lg`。"
          },
          {
            "name": "children",
            "type": "ReactNode | ((item: T) => ReactNode)",
            "description": "选项列表，静态写法传入 `ListBoxItem` / `ListBoxSection`，动态数据配合 `items` 传入渲染函数。"
          },
          {
            "name": "isClearable",
            "type": "boolean",
            "default": "false",
            "description": "有输入内容时是否在右侧显示清除按钮（不进入 `Tab` 键序）。"
          },
          {
            "name": "isLoading",
            "type": "boolean",
            "default": "false",
            "description": "是否正在加载选项（如异步检索请求中）。为 `true` 时输入框右侧显示加载指示器，列表为空时显示“加载中…”而非“没有匹配的选项”。"
          },
          {
            "name": "ref",
            "type": "Ref<HTMLInputElement>",
            "description": "指向底层的 `input` 元素。"
          },
          {
            "name": "onLoadMore",
            "type": "() => void",
            "description": "列表滚动到底部时触发的分页加载回调；传入后组件会停用本地过滤，需配合 `onInputChange` 由服务端返回筛选结果。"
          },
          {
            "name": "isLoadingMore",
            "type": "boolean",
            "default": "false",
            "description": "是否正在加载下一页，为 `true` 时列表底部显示加载指示器。"
          }
        ]
      }
    ]
  },
  "tag-group": {
    "slug": "tag-group",
    "category": "集合",
    "summary": "展示一组可删除或可多选的标签，常用于已选筛选条件、接收人列表或内容分类。",
    "exports": [
      {
        "name": "TagGroup",
        "description": "标签集合容器。基于 React Aria TagGroup 实现，整组在页面中仅占用一个 `Tab` 焦点位，内部通过方向键移动；传入 `onRemove` 时支持点击删除按钮或按 `Backspace` / `Delete` 移除标签，传",
        "props": [
          {
            "name": "label",
            "type": "ReactNode",
            "description": "标签组的可见标题，例如“已选条件”；不显示标题时需传入 `aria-label`。"
          },
          {
            "name": "description",
            "type": "ReactNode",
            "description": "标签组下方的补充说明文字。"
          },
          {
            "name": "items",
            "type": "Iterable<T>",
            "description": "标签数据源，配合函数形式的 `children` 使用。"
          },
          {
            "name": "children",
            "type": "ReactNode | ((item: T) => ReactNode)",
            "description": "若干 `Tag` 子元素，或配合 `items` 使用的渲染函数。"
          },
          {
            "name": "renderEmptyState",
            "type": "TagListProps<T>[\"renderEmptyState\"]",
            "description": "没有标签时展示的空状态内容。"
          },
          {
            "name": "size",
            "type": "\"sm\" | \"md\"",
            "values": [
              "sm",
              "md"
            ],
            "default": "\"md\"",
            "description": "标签尺寸规格；`sm` 适用于表格或紧凑列表，`md` 为默认尺寸。"
          },
          {
            "name": "ref",
            "type": "Ref<HTMLDivElement>",
            "description": "指向根元素的引用。"
          }
        ]
      },
      {
        "name": "Tag",
        "description": "单个标签项；当所属 `TagGroup` 传入 `onRemove` 时自动附带可点击的删除按钮（读屏名称默认为“移除”）。",
        "props": [
          {
            "name": "children",
            "type": "ReactNode",
            "description": "标签文字内容；非纯字符串内容时请同步传入 `textValue`。"
          }
        ]
      }
    ]
  },
  "tag-field": {
    "slug": "tag-field",
    "category": "表单",
    "summary": "支持多选的标签输入框，可从候选列表中选择或输入创建新标签，已选项以可移除的标签形式展示。",
    "exports": [
      {
        "name": "TagField",
        "description": "多选标签输入框，基于 React Aria ComboBox（多选模式）与 TagGroup 实现。 支持输入筛选、拼音匹配、`Tab`/`←` 进入标签组编辑，以及通过 `allowsCreate` 快速新建标签。",
        "props": [
          {
            "name": "label",
            "type": "ReactNode",
            "description": "可见标签。未提供可见标签时必须传入 `aria-label`。"
          },
          {
            "name": "aria-label",
            "type": "string",
            "description": "无可见标签时使用的可访问名称。"
          },
          {
            "name": "description",
            "type": "ReactNode",
            "description": "输入框下方的补充说明文字。"
          },
          {
            "name": "errorMessage",
            "type": "string | ((validation: ValidationResult) => string)",
            "description": "校验失败时显示的错误信息。"
          },
          {
            "name": "placeholder",
            "type": "string",
            "description": "尚未选择任何标签时的占位文字。"
          },
          {
            "name": "options",
            "type": "TagFieldOption[]",
            "description": "候选项列表，默认按“包含”规则进行本地筛选。"
          },
          {
            "name": "value",
            "type": "string[]",
            "description": "已选中的值列表（受控），按选择顺序排列。"
          },
          {
            "name": "defaultValue",
            "type": "string[]",
            "description": "默认选中的值列表（非受控）。"
          },
          {
            "name": "onChange",
            "type": "(value: string[]) => void",
            "description": "已选值发生变化时触发。"
          },
          {
            "name": "allowsCreate",
            "type": "boolean",
            "description": "是否允许创建候选项以外的新标签。开启后按 `Enter` 或输入逗号、顿号即可生成标签（粘贴“a, b, c”会自动拆分为多个）；若与已有选项忽略大小写同名，则直接选中该选项。"
          },
          {
            "name": "maxCount",
            "type": "number",
            "description": "最多可选择的标签数量。达到上限后其余选项禁用，辅助说明会追加显示“已选 3 / 5”。"
          },
          {
            "name": "onInputChange",
            "type": "(text: string) => void",
            "description": "输入文本变化回调，用于异步加载候选项。传入该回调后组件不再执行本地筛选，需自行更新 `options` 并配合 `isLoading` 展示加载状态。"
          },
          {
            "name": "isLoading",
            "type": "boolean",
            "description": "是否处于异步加载选项状态，为 `true` 时在输入框右侧显示加载指示器并在列表内提示“加载中…”。"
          },
          {
            "name": "size",
            "type": "\"sm\" | \"md\"",
            "values": [
              "sm",
              "md"
            ],
            "default": "\"md\"",
            "description": "控件尺寸。"
          },
          {
            "name": "isDisabled",
            "type": "boolean",
            "description": "是否禁用整个控件。"
          },
          {
            "name": "isReadOnly",
            "type": "boolean",
            "description": "是否为只读状态（仅展示已选标签，不可增删）。"
          },
          {
            "name": "isRequired",
            "type": "boolean",
            "description": "是否为必填项。"
          },
          {
            "name": "isInvalid",
            "type": "boolean",
            "description": "是否标记为校验失败状态（通常配合 `errorMessage` 使用）。"
          },
          {
            "name": "name",
            "type": "string",
            "description": "表单字段名，提交时每个已选值对应一项。"
          },
          {
            "name": "ref",
            "type": "Ref<HTMLInputElement>",
            "description": "指向底层 `input` 元素的引用。"
          },
          {
            "name": "className",
            "type": "string",
            "description": "附加到根元素的自定义类名。"
          }
        ]
      }
    ]
  },
  "settings-list": {
    "slug": "settings-list",
    "category": "表单",
    "summary": "用于设置页面的分组列表组件，每行左侧展示配置项名称与说明，右侧可放置即时生效的交互控件，也可作为整行导航按钮进入局部详情。",
    "exports": [
      {
        "name": "SettingsGroup",
        "description": "渲染设置分组区域，各行之间显示分隔线。写了标题时是带名称的 section，不写时是没有名称的卡片。",
        "props": [
          {
            "name": "heading",
            "type": "ReactNode",
            "description": "分组标题，例如“通知”。不写时整组直接是一张卡片，适用于周围已有标题的场景—— 子页面标题、抽屉标题；这时再写一组标题就是重复同一句话。"
          },
          {
            "name": "description",
            "type": "ReactNode",
            "description": "显示在标题下方的分组说明。"
          },
          {
            "name": "headingLevel",
            "type": "2 | 3 | 4",
            "default": "2",
            "description": "标题语义层级，根据页面结构层级调整。"
          },
          {
            "name": "children",
            "type": "ReactNode",
            "required": true,
            "description": "组内包含的 SettingsRow 或 SettingsNavRow 条目。"
          },
          {
            "name": "className",
            "type": "string",
            "description": "根元素附加类名。"
          },
          {
            "name": "ref",
            "type": "Ref<HTMLElement>",
            "description": "指向根元素的引用。"
          }
        ]
      },
      {
        "name": "SettingsRow",
        "description": "渲染单行设置项并通过 React Aria Context 将名称和说明关联至右侧交互控件（不包括 Button 与单个 Checkbox），名称与控件优先同行，长说明跨满下方整行。",
        "props": [
          {
            "name": "label",
            "type": "ReactNode",
            "required": true,
            "description": "设置项名称（例如“邮件通知”），会作为行内受支持控件的无障碍名称，控件自身无需再传入 label。"
          },
          {
            "name": "description",
            "type": "ReactNode",
            "description": "设置项补充说明，说明更改该项产生的作用，聚焦控件时随名称一并播报。"
          },
          {
            "name": "layout",
            "type": "SettingsRowLayout",
            "default": "\"inline\"",
            "description": "行内排版方式：`inline` 将名称与控件保持在同一首行、说明跨全宽折于下方（窄屏下输入框类控件自动换行）；`stacked` 将控件始终置底并占满全宽。"
          },
          {
            "name": "children",
            "type": "ReactNode",
            "required": true,
            "description": "右侧交互控件，例如 Switch、Select、TextField 或 SegmentedControl。"
          },
          {
            "name": "className",
            "type": "string",
            "description": "根元素附加类名。"
          },
          {
            "name": "ref",
            "type": "Ref<HTMLDivElement>",
            "description": "指向根元素的引用。"
          }
        ]
      },
      {
        "name": "SettingsNavRow",
        "description": "用于进入下一层设置或切换局部详情的整行按钮。右侧箭头仅作装饰，名称与说明仅接受文本，行内不嵌套其他交互控件。",
        "props": [
          {
            "name": "label",
            "type": "string",
            "required": true,
            "description": "目标页面或面板名称，同时作为按钮的无障碍名称。"
          },
          {
            "name": "description",
            "type": "string",
            "description": "显示在名称下方的补充说明，单独作为按钮的无障碍描述。"
          },
          {
            "name": "onPress",
            "type": "(event: PressEvent) => void",
            "required": true,
            "description": "点击打开局部详情的回调。配合 PageStack 使用时可将 event.target 传入 push，便于返回时恢复焦点。"
          },
          {
            "name": "isDisabled",
            "type": "boolean",
            "description": "是否禁用该导航行。"
          },
          {
            "name": "isCurrent",
            "type": "boolean",
            "description": "标识该项是否为当前展示中的详情分支（渲染为按钮而非切换开关）。"
          },
          {
            "name": "className",
            "type": "AriaButtonProps[\"className\"]",
            "description": "根按钮附加类名，支持 React Aria 状态函数写法。"
          },
          {
            "name": "ref",
            "type": "Ref<HTMLButtonElement>",
            "description": "指向底层 button 元素的引用。"
          }
        ]
      }
    ]
  },
  "button": {
    "slug": "button",
    "category": "操作",
    "summary": "触发页面内的交互操作，例如提交表单、打开对话框或发送消息。 跳转到其他页面时请使用 Link；在多个视图间切换时请使用 Tabs 或 SegmentedControl。",
    "exports": [
      {
        "name": "ButtonGroupContext",
        "description": "ButtonGroup 给组里的按钮的默认外观、尺寸和禁用（按钮自己写了的以按钮为准）",
        "props": []
      },
      {
        "name": "Button",
        "description": "基于 React Aria Button 实现，内置键盘、触屏、按压状态及无障碍播报支持。 传入 isPending 进入等待状态时，按钮保持可聚焦并拦截点击；加载图标在 200ms 后出现，出现后至少停留 400ms。",
        "props": [
          {
            "name": "variant",
            "type": "\"primary\" | \"secondary\" | \"ghost\" | \"destructive\"",
            "values": [
              "primary",
              "secondary",
              "ghost",
              "destructive"
            ],
            "default": "\"primary\"",
            "description": "按钮外观。primary 使用 Ink 强调当前区域最主要的操作（同一区域最多一个）； secondary 带边框，用于常规操作；ghost 无边框，用于次要或成组操作；destructive 用于删除等不可撤销操作。"
          },
          {
            "name": "size",
            "type": "\"sm\" | \"md\" | \"lg\"",
            "values": [
              "sm",
              "md",
              "lg"
            ],
            "default": "\"md\"",
            "description": "按钮尺寸，对应 --control-sm、--control-md 和 --control-lg 控件高度；在触屏设备上会自动加高。"
          },
          {
            "name": "icon",
            "type": "ReactNode",
            "description": "显示在文字前的图标。若未提供文字仅展示图标，按钮会呈正方形，此时必须传入 aria-label；处于等待状态（isPending）时此处会显示加载图标。"
          },
          {
            "name": "iconRight",
            "type": "ReactNode",
            "description": "显示在文字后的图标，例如表示“展开”的箭头。"
          },
          {
            "name": "children",
            "type": "ReactNode",
            "description": "按钮文字，建议用动词明确表达操作结果，例如“保存修改”。"
          },
          {
            "name": "href",
            "type": "string",
            "description": "传入链接地址后，组件会渲染为外观与按钮一致的 <a> 元素，并通过 UIProvider 走客户端路由，适用于“开始使用”“查看文档”等主推跳转操作。 链接形态不支持等待状态（isPending）与文字替换动画。"
          },
          {
            "name": "ref",
            "type": "Ref<HTMLButtonElement>",
            "description": "指向底层的 button 元素（未传入 href 时生效）。"
          }
        ]
      }
    ]
  },
  "copy-button": {
    "slug": "copy-button",
    "category": "操作",
    "summary": "用于一键复制密钥、链接或命令等文本，点击后短暂反馈复制结果。 默认随状态文案平滑收缩或展开按钮宽度（复用 `Button` 的逐字增量替换与宽度跟随）；需要锁死宽度避免挤动周围元素时可开启 `keepWidth`。 代码块内请直接使用 `C",
    "exports": [
      {
        "name": "CopyButton",
        "description": "基于 `Button` 实现的一键复制按钮，在非 HTTPS 环境下会自动降级为传统选区复制方案。 按钮的无障碍名称始终保持为 `label`，复制成功或失败的结果通过实时区域播报。",
        "props": [
          {
            "name": "value",
            "type": "string | (() => string | Promise<string>)",
            "required": true,
            "description": "待复制的文本内容，也可传入同步或异步函数在点击时动态获取。"
          },
          {
            "name": "label",
            "type": "string",
            "default": "\"复制\"（英文界面 \"Copy\"）",
            "description": "按钮展示文案与读屏名称，建议写明复制对象（如“复制 API Key”）。"
          },
          {
            "name": "iconOnly",
            "type": "boolean",
            "default": "false",
            "description": "仅显示图标并将 `label` 作为读屏名称，适合输入框旁等紧凑位置。"
          },
          {
            "name": "keepWidth",
            "type": "boolean",
            "default": "false",
            "description": "切换为“已复制 / 复制失败”时是否保持按钮宽度不变。 默认 `false`，按钮随当前文案弹性过渡到贴合宽度；放在紧凑工具栏或需要严格对齐的列里时可设为 `true`。"
          },
          {
            "name": "variant",
            "type": "\"secondary\" | \"ghost\"",
            "values": [
              "secondary",
              "ghost"
            ],
            "default": "\"secondary\"",
            "description": "按钮外观变体。"
          },
          {
            "name": "size",
            "type": "\"sm\" | \"md\"",
            "values": [
              "sm",
              "md"
            ],
            "default": "\"sm\"",
            "description": "按钮尺寸。"
          },
          {
            "name": "copiedMessage",
            "type": "string",
            "default": "\"已复制\"（英文界面 \"Copied\"）",
            "description": "复制成功后向读屏器播报的提示语。 @default \"已复制\"（英文界面 \"Copied\"）"
          },
          {
            "name": "isDisabled",
            "type": "boolean",
            "description": "是否禁用按钮。"
          },
          {
            "name": "onCopy",
            "type": "(ok: boolean) => void",
            "description": "复制结束后的回调，参数表示是否成功。"
          },
          {
            "name": "className",
            "type": "string",
            "description": "自定义根元素类名。"
          },
          {
            "name": "ref",
            "type": "Ref<HTMLButtonElement>",
            "description": "指向底层 `button` 元素的引用。"
          }
        ]
      }
    ]
  },
  "disclosure": {
    "slug": "disclosure",
    "category": "展示",
    "summary": "用于默认收起次要内容并由用户按需展开，可通过 `Accordion` 组合管理一组折叠面板。",
    "exports": [
      {
        "name": "Disclosure",
        "description": "单个折叠面板组件，基于 React Aria Disclosure 实现，收起时支持浏览器页内查找自动展开。",
        "props": [
          {
            "name": "heading",
            "type": "ReactNode",
            "required": true,
            "description": "面板标题，同时作为触发展开与收起的按钮文本。"
          },
          {
            "name": "level",
            "type": "2 | 3 | 4 | 5 | 6",
            "default": "3",
            "description": "标题语义层级（`h2`～`h6`），请按页面大纲结构选择，方便读屏按标题跳转。"
          },
          {
            "name": "children",
            "type": "ReactNode",
            "description": "面板展开后展示的正文内容。"
          },
          {
            "name": "ref",
            "type": "Ref<HTMLDivElement>",
            "description": "根元素引用。"
          }
        ]
      },
      {
        "name": "Accordion",
        "description": "折叠面板组组件，以分隔线串联多个 `Disclosure`，默认同时仅展开一项，开启 `allowsMultipleExpanded` 后支持多项同时展开。",
        "props": [
          {
            "name": "children",
            "type": "ReactNode",
            "description": "子面板列表，每个 `Disclosure` 需提供唯一的 `id`。"
          },
          {
            "name": "ref",
            "type": "Ref<HTMLDivElement>",
            "description": "根元素引用。"
          }
        ]
      }
    ]
  },
  "button-group": {
    "slug": "button-group",
    "category": "操作",
    "summary": "将几个关联操作按钮拼接为紧凑的按钮栏，例如对齐控制、翻页切换或画布缩放。 点击组内按钮时会沿相邻边框向外触发弹性推开波纹再回弹；互斥选项切换请使用 SegmentedControl，需方向键组内导航时请使用 Toolbar。",
    "exports": [
      {
        "name": "computeBorderRipple",
        "props": []
      },
      {
        "name": "RIPPLE_PUSH_PX",
        "props": []
      },
      {
        "name": "RIPPLE_STEP_DELAY",
        "props": []
      },
      {
        "name": "ButtonGroup",
        "description": "基于 React Aria Group 实现，根元素带有 role=\"group\" 语义。 组内按钮通过 Tab 依次聚焦，点击或按键盘触发时沿边框向外将相邻按钮短暂推开再以弹簧回弹。",
        "props": [
          {
            "name": "children",
            "type": "ReactNode",
            "required": true,
            "description": "组内的 Button 元素。默认统一采用 secondary 外观，拼接后仅两端保留外圆角。"
          },
          {
            "name": "aria-label",
            "type": "string",
            "description": "读屏器播报的分组名称，用于说明这组按钮的用途，例如“对齐方式”。"
          },
          {
            "name": "aria-labelledby",
            "type": "string",
            "description": "使用页面中的已有文字作为分组名称时，传入对应元素的 id。"
          },
          {
            "name": "size",
            "type": "\"sm\" | \"md\" | \"lg\"",
            "values": [
              "sm",
              "md",
              "lg"
            ],
            "default": "\"md\"",
            "description": "组内按钮的默认尺寸；若子按钮自行传入了 size，则以子按钮为准。"
          },
          {
            "name": "isDisabled",
            "type": "boolean",
            "description": "禁用整组内的所有按钮。"
          },
          {
            "name": "className",
            "type": "string",
            "description": "附加到根元素的自定义 CSS 类名。"
          },
          {
            "name": "ref",
            "type": "Ref<HTMLDivElement>",
            "description": "指向底层的 div 元素。"
          }
        ]
      }
    ]
  },
  "split-button": {
    "slug": "split-button",
    "category": "操作",
    "summary": "将一个默认主操作与一组次要变体操作合并为拆分按钮，例如“发布”配合“定时发布 / 保存草稿”或“批准并开始”配合多种执行方式。 多个平级关联按钮请使用 ButtonGroup；没有默认主操作时直接用 Button 搭配 Menu。",
    "exports": [
      {
        "name": "SplitButton",
        "description": "基于 React Aria Group、Button、MenuTrigger 与 Popover 实现。 弹层以整个拆分按钮为定位锚点对齐宽度，展开时右侧触发区切换为深色并翻转指示箭头。",
        "props": [
          {
            "name": "children",
            "type": "ReactNode",
            "required": true,
            "description": "左侧主按钮文案，建议使用动词短语明确默认操作，例如“发布”或“保存”。"
          },
          {
            "name": "icon",
            "type": "ReactNode",
            "description": "左侧主按钮文字前的图标。"
          },
          {
            "name": "onPress",
            "type": "ButtonProps[\"onPress\"]",
            "description": "点击左侧主按钮时触发。"
          },
          {
            "name": "menu",
            "type": "ReactNode",
            "required": true,
            "description": "下拉菜单内容，传入一组 `MenuItem`（可配合 `MenuSection` 和 `MenuSeparator`）。"
          },
          {
            "name": "onAction",
            "type": "(key: Key) => void",
            "description": "选中菜单项时的统一回调；也可在单个 `MenuItem` 上分别传入 `onAction`。"
          },
          {
            "name": "disabledKeys",
            "type": "Iterable<Key>",
            "description": "菜单中需要禁用的项 key 集合。"
          },
          {
            "name": "placement",
            "type": "MenuProps<object>[\"placement\"]",
            "default": "\"bottom end\"",
            "description": "菜单弹出方向，视口空间不足时会自动翻转。"
          },
          {
            "name": "variant",
            "type": "\"primary\" | \"secondary\"",
            "values": [
              "primary",
              "secondary"
            ],
            "default": "\"primary\"",
            "description": "按钮外观。`primary` 使用 Ink 强调当前区域最主要的操作；`secondary` 带边框用于常规操作。"
          },
          {
            "name": "size",
            "type": "\"sm\" | \"md\" | \"lg\"",
            "values": [
              "sm",
              "md",
              "lg"
            ],
            "default": "\"md\"",
            "description": "按钮尺寸，对应 `--control-sm`、`--control-md` 和 `--control-lg` 高度。"
          },
          {
            "name": "isPending",
            "type": "boolean",
            "description": "左侧主按钮是否处于等待状态；等待期间会同时禁用右侧下拉按钮，避免在提交途中发起另一项操作。"
          },
          {
            "name": "isDisabled",
            "type": "boolean",
            "description": "禁用整个拆分按钮，含主按钮与下拉菜单。"
          },
          {
            "name": "isMenuDisabled",
            "type": "boolean",
            "description": "仅禁用右侧下拉菜单触发按钮，左侧主按钮仍可点击。"
          },
          {
            "name": "menuLabel",
            "type": "string",
            "description": "右侧下拉触发按钮和菜单的无障碍名称，未传入时使用内置文案（“更多选项” / “More options”）。"
          },
          {
            "name": "aria-label",
            "type": "string",
            "description": "读屏器播报的分组名称；未传入且 `children` 为字符串时默认沿用主按钮文案。"
          },
          {
            "name": "aria-labelledby",
            "type": "string",
            "description": "使用页面已有文字作为分组名称时传入对应元素 id。"
          },
          {
            "name": "onOpenChange",
            "type": "(isOpen: boolean) => void",
            "description": "菜单打开状态变化回调。"
          },
          {
            "name": "className",
            "type": "string",
            "description": "附加到根元素的自定义 CSS 类名。"
          },
          {
            "name": "ref",
            "type": "Ref<HTMLDivElement>",
            "description": "指向根部 `div` 元素的引用。"
          }
        ]
      }
    ]
  },
  "toggle-button": {
    "slug": "toggle-button",
    "category": "操作",
    "summary": "支持乐观更新与计数展示的二态切换按钮，适用于点赞、收藏、关注等操作，并在保存失败时自动恢复原状态。",
    "exports": [
      {
        "name": "ToggleButton",
        "description": "复用 Button 的焦点与等待状态管理，结合 AnimatedNumber 呈现计数变化，并在保存失败时以 assertive 播报恢复提示。",
        "props": [
          {
            "name": "children",
            "type": "string",
            "description": "按钮显示文字；状态切换时名称保持稳定，并通过 aria-pressed 播报是否已选中。省略时渲染为方形纯图标开关，此时必须提供 `aria-label` 或 `aria-labelledby`。"
          },
          {
            "name": "aria-label",
            "type": "string",
            "description": "纯图标开关的无障碍名称；有可见文字时默认直接使用 `children`。"
          },
          {
            "name": "aria-labelledby",
            "type": "string",
            "description": "关联外部可见标签元素的 ID，用于纯图标开关的无障碍命名。"
          },
          {
            "name": "isSelected",
            "type": "boolean",
            "description": "当前选中状态（受控）。"
          },
          {
            "name": "defaultSelected",
            "type": "boolean",
            "default": "false",
            "description": "默认是否选中（非受控）。"
          },
          {
            "name": "count",
            "type": "number",
            "description": "总计数（受控），应包含当前用户自身的这一票；未传入时使用 defaultCount。"
          },
          {
            "name": "defaultCount",
            "type": "number",
            "description": "默认总计数；均未传入 count 与 defaultCount 时不显示数字。"
          },
          {
            "name": "onChange",
            "type": "(selected: boolean, count: number | null) => void",
            "description": "保存成功后调用，参数为新的选中状态与总计数（未显示数字时第二个参数为 null），受控模式下可在此同步外部状态。"
          },
          {
            "name": "onCommit",
            "type": "(selected: boolean) => void | boolean | Promise<void | boolean>",
            "description": "保存切换状态的异步回调；若抛出异常或返回 false 则恢复原状态与计数，未传入时仅在本地切换。"
          },
          {
            "name": "icon",
            "type": "ReactNode",
            "description": "按钮前置的装饰图标。"
          },
          {
            "name": "variant",
            "type": "\"secondary\" | \"ghost\"",
            "values": [
              "secondary",
              "ghost"
            ],
            "default": "\"secondary\"",
            "description": "未选中时的按钮外观，选中后统一切换为实心主要外观。"
          },
          {
            "name": "size",
            "type": "\"sm\" | \"md\" | \"lg\"",
            "values": [
              "sm",
              "md",
              "lg"
            ],
            "default": "\"md\"",
            "description": "按钮尺寸，与 Button 保持一致。"
          },
          {
            "name": "isDisabled",
            "type": "boolean",
            "description": "是否禁用按钮。"
          },
          {
            "name": "className",
            "type": "string",
            "description": "根元素附加类名。"
          },
          {
            "name": "ref",
            "type": "Ref<HTMLButtonElement>",
            "description": "指向按钮元素的引用。"
          }
        ]
      }
    ]
  },
  "confirm-button": {
    "slug": "confirm-button",
    "category": "操作",
    "summary": "按下后在原地展开询问与确认操作，适合删除、撤销权限等无需弹窗说明的危险操作。 需要阅读完整后果说明或输入名称二次确认时，请改用 Dialog（`useConfirm`）。",
    "exports": [
      {
        "name": "ConfirmButton",
        "description": "原地确认按钮。按下展开后焦点自动移至“取消”以避免误按 Enter 触发执行； 按 Esc、点击外部或焦点移出组件均可取消，且不设自动取消倒计时（符合 WCAG 2.2.1）。",
        "props": [
          {
            "name": "children",
            "type": "string",
            "required": true,
            "description": "默认状态下的按钮文案，应明确操作内容，例如“删除方案”。"
          },
          {
            "name": "icon",
            "type": "ReactNode",
            "description": "按钮文字前的图标。"
          },
          {
            "name": "question",
            "type": "string",
            "description": "展开后显示的询问文案，例如“删除这 3 个文件？”。未传入时默认为按钮文字加问号。"
          },
          {
            "name": "confirmLabel",
            "type": "string",
            "default": "\"确认\"（英文界面 \"Confirm\"）",
            "description": "确认按钮的文案，建议使用具体动词（如“删除”），避免笼统的“确定”。"
          },
          {
            "name": "cancelLabel",
            "type": "string",
            "default": "\"取消\"（英文界面 \"Cancel\"）",
            "description": "取消按钮的文案。"
          },
          {
            "name": "doneLabel",
            "type": "string",
            "description": "确认完成后短暂显示的结果文案，例如“已删除”。未传入时直接恢复初始按钮。"
          },
          {
            "name": "onConfirm",
            "type": "() => void | Promise<unknown>",
            "required": true,
            "description": "点击确认后触发的回调；返回 Promise 时确认按钮会显示等待状态，成功后展示 `doneLabel`， 失败则退回询问状态以便重试或取消。"
          },
          {
            "name": "variant",
            "type": "\"secondary\" | \"ghost\" | \"destructive\"",
            "values": [
              "secondary",
              "ghost",
              "destructive"
            ],
            "default": "\"secondary\"",
            "description": "初始按钮的外观变体，展开后的确认按钮固定为 destructive。"
          },
          {
            "name": "size",
            "type": "\"sm\" | \"md\" | \"lg\"",
            "values": [
              "sm",
              "md",
              "lg"
            ],
            "default": "\"md\"",
            "description": "按钮尺寸，初始按钮与展开后的取消、确认按钮共用该尺寸。"
          },
          {
            "name": "isDisabled",
            "type": "boolean",
            "description": "是否禁用按钮。"
          },
          {
            "name": "className",
            "type": "string",
            "description": "自定义根元素类名。"
          },
          {
            "name": "ref",
            "type": "Ref<HTMLSpanElement>",
            "description": "根元素 `span` 的引用。"
          }
        ]
      }
    ]
  },
  "toolbar": {
    "slug": "toolbar",
    "category": "操作",
    "summary": "封装 React Aria `Toolbar`（`role=\"toolbar\"`），把一组相关操作收成单个 Tab 停靠点，并使用方向键在按钮之间移动焦点。 适用于富文本编辑器工具栏、画布浮层工具条与批量操作条；仅需将少量按钮拼在一起且保留",
    "exports": [
      {
        "name": "Toolbar",
        "description": "基于 React Aria `Toolbar` 的工具栏容器，提供 `role=\"toolbar\"` 语义与方向键漫游焦点管理。",
        "props": [
          {
            "name": "children",
            "type": "ReactNode",
            "description": "工具栏内的操作控件，可配合 `ToolbarGroup` 与 `ToolbarSeparator` 分组。"
          },
          {
            "name": "orientation",
            "type": "ToolbarOrientation",
            "default": "\"horizontal\"",
            "description": "排列方向，同时决定方向键漫游轴向（`horizontal` 用左右方向键，`vertical` 用上下方向键）。"
          },
          {
            "name": "variant",
            "type": "ToolbarVariant",
            "default": "\"inline\"",
            "description": "外观形态：`inline` 为平铺嵌入条（带细框与表面底色），`floating` 为带投影的悬浮工具条。"
          },
          {
            "name": "size",
            "type": "ToolbarSize",
            "default": "\"sm\"",
            "description": "组内未显式指定 `size` 的 `Button` 默认尺寸。"
          },
          {
            "name": "className",
            "type": "string",
            "description": "附加到根元素的类名。"
          },
          {
            "name": "ref",
            "type": "Ref<HTMLDivElement>",
            "description": "指向底层 `div[role=\"toolbar\"]` 元素。"
          }
        ]
      },
      {
        "name": "ToolbarGroup",
        "description": "工具栏内部的操作分组（`role=\"group\"`），自动跟随外层 `Toolbar` 的排布方向。",
        "props": [
          {
            "name": "children",
            "type": "ReactNode",
            "description": "属于同一逻辑分组的操作控件。"
          },
          {
            "name": "className",
            "type": "string",
            "description": "附加到分组容器的类名。"
          },
          {
            "name": "ref",
            "type": "Ref<HTMLDivElement>",
            "description": "指向底层 `div[role=\"group\"]` 元素。"
          }
        ]
      },
      {
        "name": "ToolbarSeparator",
        "description": "工具栏分组分隔线，自动与外层 `Toolbar` 方向垂直（横向工具栏里画竖线，纵向工具栏里画横线）。",
        "props": [
          {
            "name": "className",
            "type": "string",
            "description": "附加到分隔线的类名。"
          }
        ]
      }
    ]
  },
  "tabs": {
    "slug": "tabs",
    "category": "导航",
    "summary": "在同一区域内切换多块平级内容，每次仅展示其中一块。",
    "exports": [
      {
        "name": "Tabs",
        "description": "标签页容器。基于 React Aria Tabs 实现，支持方向键在标签间移动并即时切换面板（设 `keyboardActivation=\"manual\"` 时需按 `Enter` 确认切换），选中指示条从旧标签平滑滑向新标签。",
        "props": [
          {
            "name": "children",
            "type": "ReactNode",
            "description": "包含 `TabList` 与若干 `TabPanel` 子元素。"
          },
          {
            "name": "variant",
            "type": "\"underline\" | \"pill\"",
            "values": [
              "underline",
              "pill"
            ],
            "default": "\"underline\"",
            "description": "视觉样式；`underline` 为带下划线的标签栏，适合页面级主要分区，`pill` 为置于底槽上的浮起滑块，适合卡片或面板内的次级切换。"
          },
          {
            "name": "ref",
            "type": "Ref<HTMLDivElement>",
            "description": "指向根元素的引用。"
          }
        ]
      },
      {
        "name": "TabList",
        "description": "标签页列表容器，必须通过 `aria-label`（例如“项目设置”）或 `aria-labelledby` 提供可读的无障碍名称。",
        "props": [
          {
            "name": "children",
            "type": "ReactNode | ((item: T) => ReactNode)",
            "description": "若干 `Tab` 子元素，或配合 `items` 使用的渲染函数。"
          },
          {
            "name": "collapse",
            "type": "boolean | number",
            "description": "窄容器下自动收起为下拉选择器，不再横向滚动；设为 `true` 时在标签溢出时收起，设为数字时在容器宽度小于该像素值时收起。纵向标签栏不收起。"
          }
        ]
      },
      {
        "name": "Tab",
        "description": "单个标签项，其 `id` 需与对应 `TabPanel` 一致；传入 `href` 时渲染为链接，用于同步页面路由。",
        "props": [
          {
            "name": "children",
            "type": "ReactNode",
            "description": "标签文字，通常保持二至四个字。"
          },
          {
            "name": "icon",
            "type": "ReactNode",
            "description": "置于标签文字前的装饰性图标。"
          },
          {
            "name": "count",
            "type": "number",
            "description": "标签末尾的数量角标（如未读数或待审核数）；超过 99 时显示为“99+”，传入 0 也会展示，读屏会随标签文字一并读取。"
          }
        ]
      },
      {
        "name": "TabPanel",
        "description": "标签对应的内容面板。没有可聚焦内容时面板本身可以聚焦，键盘用户 Tab 一下就能进入内容。",
        "props": [
          {
            "name": "children",
            "type": "ReactNode",
            "description": "面板内容。"
          }
        ]
      }
    ]
  },
  "steps": {
    "slug": "steps",
    "category": "导航",
    "summary": "用于多步流程或分步表单中展示总步骤数、当前所在环节与各步完成状态，传入 `onStepPress` 时支持点击已完成步骤返回修改。",
    "exports": [
      {
        "name": "Steps",
        "description": "多步流程进度指示器。组件渲染为有序列表，当前步骤带有 `aria-current=\"step\"`，每一步的完成、当前、未开始或出错状态均附带读屏文本。",
        "props": [
          {
            "name": "items",
            "type": "StepItem[]",
            "required": true,
            "description": "步骤数据列表。"
          },
          {
            "name": "current",
            "type": "number",
            "required": true,
            "description": "当前所处步骤的索引（从 0 开始，之前的步骤均视为已完成，等于 `items.length` 时表示全部完成）。"
          },
          {
            "name": "onStepPress",
            "type": "(index: number) => void",
            "description": "点击已完成步骤时的回调，用于回退修改；未传入时已完成步骤不可点击。"
          },
          {
            "name": "orientation",
            "type": "\"horizontal\" | \"vertical\"",
            "values": [
              "horizontal",
              "vertical"
            ],
            "default": "\"horizontal\"",
            "description": "排列方向；横向适用于页面顶部，纵向适用于侧边栏或说明较长的场景。横向模式在窄屏下仅显示当前步骤的名称。"
          },
          {
            "name": "aria-label",
            "type": "string",
            "default": "\"步骤\"（英文界面 \"Steps\"）",
            "description": "读屏名称。"
          },
          {
            "name": "className",
            "type": "string",
            "description": "根元素上的类名。"
          },
          {
            "name": "ref",
            "type": "Ref<HTMLOListElement>",
            "description": "指向根元素。"
          }
        ]
      }
    ]
  },
  "breadcrumbs": {
    "slug": "breadcrumbs",
    "category": "导航",
    "summary": "展示当前页面在多级结构中的路径位置，并支持逐级返回上级页面。",
    "exports": [
      {
        "name": "Breadcrumbs",
        "description": "渲染带无障碍地标的面包屑导航，最后一项自动标记为当前页且不可点击。",
        "props": [
          {
            "name": "aria-label",
            "type": "string",
            "default": "\"面包屑\"（英文界面 \"Breadcrumbs\"）",
            "description": "导航区域的可访问名称；页面中仅有一组面包屑时使用默认值即可。"
          },
          {
            "name": "className",
            "type": "string",
            "description": "自定义类名。"
          }
        ]
      },
      {
        "name": "Breadcrumb",
        "description": "面包屑中的单个层级项，非当前页时在其后显示分隔图标。",
        "props": [
          {
            "name": "children",
            "type": "ReactNode",
            "required": true,
            "description": "当前层级的显示文本。"
          },
          {
            "name": "href",
            "type": "string",
            "description": "跳转链接地址；作为当前页的最后一项无需传入。"
          }
        ]
      }
    ]
  },
  "pagination": {
    "slug": "pagination",
    "category": "导航",
    "summary": "用于在多页列表或表格下方按页码跳转切换。",
    "exports": [
      {
        "name": "pageRange",
        "description": "计算分页条显示的页码序列，保留首尾页及当前页左右各 `siblings` 页，其余区间以省略号代替（例如 20 页当前第 10 页时返回 `[1, \"…\", 9, 10, 11, \"…\", 20]`）。",
        "props": []
      },
      {
        "name": "Pagination",
        "description": "分页导航组件；外层为带名称的 `nav` 区域，当前页标记 `aria-current=\"page\"`，容器宽度小于 400px 时自动切换为紧凑显示。",
        "props": [
          {
            "name": "page",
            "type": "number",
            "required": true,
            "description": "当前页码，从 1 开始。"
          },
          {
            "name": "totalPages",
            "type": "number",
            "required": true,
            "description": "总页数。"
          },
          {
            "name": "onChange",
            "type": "(page: number) => void",
            "description": "页码切换回调；同时传入 `getPageHref` 时，也会在链接跳转前触发。"
          },
          {
            "name": "getPageHref",
            "type": "(page: number) => string",
            "description": "页码链接生成函数；传入后页码与翻页控件渲染为链接，支持分享与新标签页打开。"
          },
          {
            "name": "aria-label",
            "type": "string",
            "default": "\"分页\"（英文界面 \"Pagination\"）",
            "description": "导航区域名称，页面存在多个分页条时用于区分，例如“课程评价分页”。"
          },
          {
            "name": "className",
            "type": "string",
            "description": "自定义类名。"
          }
        ]
      }
    ]
  },
  "table": {
    "slug": "table",
    "category": "集合",
    "summary": "按行列展示结构化数据，支持按列排序、调整列宽及多行框选。",
    "exports": [
      {
        "name": "Table",
        "description": "数据表格容器。组件基于 React Aria Table 渲染为 `grid` 角色，支持方向键在单元格间导航与列排序状态播报（`aria-sort`），使用时需传入 `aria-label` 或 `aria-labelledby`。",
        "props": [
          {
            "name": "children",
            "type": "ReactNode",
            "description": "表格头部（`TableHeader`）与表体（`TableBody`）。"
          },
          {
            "name": "size",
            "type": "\"sm\" | \"md\"",
            "values": [
              "sm",
              "md"
            ],
            "default": "\"md\"",
            "description": "表格行高规格；`sm`（32px）适合高密度数据展示，`md`（40px）为默认行高。"
          },
          {
            "name": "maxHeight",
            "type": "number",
            "description": "最大高度（px）；超出后在容器内部纵向滚动并固定表头。"
          },
          {
            "name": "ref",
            "type": "Ref<HTMLTableElement>",
            "description": "指向底层 `<table>` 元素的引用。"
          },
          {
            "name": "allowsColumnResizing",
            "type": "boolean",
            "description": "是否允许调整列宽；开启后，设置了 `allowsResizing` 与 `id` 的列表头右边缘可拖动。表格总宽为各列之和，超出容器时横向滚动，未指定宽度的列平分剩余空间。"
          },
          {
            "name": "onColumnResizeEnd",
            "type": "(widths: Map<Key, ColumnSize>) => void",
            "description": "列宽调整结束（释放指针、键盘按 `Enter` 或双击自动适配）时的回调，返回全部列的当前宽度以便持久化并在下次作为 `defaultWidth` 传入。"
          },
          {
            "name": "stickyFirstColumn",
            "type": "boolean",
            "description": "横向滚动时是否将首列固定在起始侧（若前置了多选勾选列则一并固定）；当容器宽度不足以容纳固定列加 96px 时自动取消固定，避免小屏下遮挡内容区。"
          },
          {
            "name": "hasPinnedColumns",
            "type": "boolean",
            "description": "是否存在带 `data-pinned=\"start\" | \"end\"` 的固定列（由 `DataTable` 的列 `pinned` 配置开启），容器宽度不足“固定列总宽 + 96px”时自动取消固定。"
          },
          {
            "name": "isLoading",
            "type": "boolean",
            "description": "是否处于加载状态；开启后表头保持显示，若表体暂无数据行则呈现占位骨架并在容器上标记 `aria-busy`，若已有数据行则保留原有内容。"
          },
          {
            "name": "loadingRowCount",
            "type": "number",
            "default": "3",
            "description": "空表体加载时绘制的占位骨架行数，建议传入上次数据行数或分页大小以贴近真实高度。"
          },
          {
            "name": "loadingLabel",
            "type": "string",
            "default": "\"正在加载\"（英文界面 \"Loading\"）",
            "description": "加载中提供给读屏的说明文字。"
          },
          {
            "name": "allowsMarqueeSelection",
            "type": "boolean",
            "description": "是否开启鼠标框选；在 `selectionMode=\"multiple\"` 时，可从表格下方空白区域或行内非交互区域拖拽矩形选中多行，按住 `Ctrl` / `⌘` / `Shift` 可追加选中。拖至边缘时自动滚动，按 `Esc` 取消。"
          }
        ]
      },
      {
        "name": "TableHeader",
        "description": "表格头部行容器。",
        "props": [
          {
            "name": "children",
            "type": "ReactNode | ((column: T) => ReactNode)",
            "description": "表头列组件（`Column`），或配合 `columns` 属性使用的渲染函数。"
          }
        ]
      },
      {
        "name": "Column",
        "description": "表格列定义。每个表格应指定一列 `isRowHeader`（通常为主名称列）供读屏在播报单元格时关联行标题；开启 `allowsSorting` 的列支持点击排序并展示方向箭头。",
        "props": [
          {
            "name": "children",
            "type": "ReactNode",
            "description": "列标题内容。"
          },
          {
            "name": "allowsResizing",
            "type": "boolean",
            "description": "是否允许调整该列宽度（需同时在 `Table` 上开启 `allowsColumnResizing` 并为当前列传入 `id`）；可通过 `minWidth`、`maxWidth` 和 `defaultWidth` 控制宽度范围。"
          }
        ]
      },
      {
        "name": "TableBody",
        "description": "表格主体容器；无数据时默认展示“没有数据”，可通过 `renderEmptyState` 自定义空状态内容。",
        "props": []
      },
      {
        "name": "Row",
        "description": "表格数据行；传入 `href` 或 `onAction` 时整行可点击触发操作或导航。",
        "props": []
      },
      {
        "name": "Cell",
        "description": "一个单元格。",
        "props": [
          {
            "name": "children",
            "type": "ReactNode",
            "description": "单元格内容。"
          }
        ]
      }
    ]
  },
  "data-table": {
    "slug": "data-table",
    "category": "集合",
    "summary": "提供内置排序、跨页行选择、分页、虚拟滚动、列宽调整与行内编辑能力的数据表格。",
    "exports": [
      {
        "name": "DataTable",
        "description": "渲染支持排序、行选择、分页、虚拟滚动、首尾固定列、树形子行、列宽调整及行内编辑的数据表格。",
        "props": [
          {
            "name": "aria-label",
            "type": "string",
            "required": true,
            "description": "表格的可访问名称（必填）。"
          },
          {
            "name": "columns",
            "type": "DataTableColumn<T>[]",
            "required": true,
            "description": "列配置数组。"
          },
          {
            "name": "rows",
            "type": "T[]",
            "required": true,
            "description": "表格行数据数组。"
          },
          {
            "name": "getRowId",
            "type": "(row: T) => Key",
            "description": "提取每行的唯一标识，默认读取 `row.id`。"
          },
          {
            "name": "size",
            "type": "\"sm\" | \"md\"",
            "values": [
              "sm",
              "md"
            ],
            "default": "\"md\"",
            "description": "行高尺寸，与 Table 一致。"
          },
          {
            "name": "selectionMode",
            "type": "\"none\" | \"single\" | \"multiple\"",
            "values": [
              "none",
              "single",
              "multiple"
            ],
            "description": "行选择模式；设置为 `\"multiple\"` 时首列显示勾选框，表头勾选框全选当前页。"
          },
          {
            "name": "selectedKeys",
            "type": "Iterable<Key>",
            "description": "受控的已选行键集合。"
          },
          {
            "name": "defaultSelectedKeys",
            "type": "Iterable<Key>",
            "description": "非受控模式下默认选中的行键集合。"
          },
          {
            "name": "onSelectionChange",
            "type": "(keys: Set<Key>) => void",
            "description": "选中行变化时触发，参数包含跨页的全部已选行键。"
          },
          {
            "name": "defaultSortDescriptor",
            "type": "SortDescriptor",
            "description": "非受控模式下的默认排序状态。"
          },
          {
            "name": "onSortChange",
            "type": "(descriptor: SortDescriptor) => void",
            "description": "排序变化回调；传入后交由外部排序（如服务端排序），组件仅更新表头指示箭头并原样渲染 `rows`。"
          },
          {
            "name": "sortDescriptor",
            "type": "SortDescriptor",
            "description": "受控模式下的当前排序状态。"
          },
          {
            "name": "pageSize",
            "type": "number",
            "description": "每页显示的行数；传入后在底部展示分页条，不可与 `virtualized` 同时启用。"
          },
          {
            "name": "virtualized",
            "type": "{ height: number }",
            "description": "虚拟滚动配置，指定表格视口高度（像素）；不可与 `pageSize` 同时启用。"
          },
          {
            "name": "onRowAction",
            "type": "(key: Key) => void",
            "description": "点击或按回车激活整行时触发。"
          },
          {
            "name": "renderEmptyState",
            "type": "() => ReactNode",
            "description": "自定义空状态内容，默认显示“没有数据”。"
          },
          {
            "name": "isLoading",
            "type": "boolean",
            "description": "是否处于加载中状态；尚无数据时显示骨架占位，已有数据时在底部提示“正在加载”，外层带有 `aria-busy`。 配合 `onLoadMore` 使用时表示正在加载更多数据。"
          },
          {
            "name": "error",
            "type": "string",
            "description": "加载失败提示信息；传入后会替换数据区并显示错误说明。"
          },
          {
            "name": "onRetry",
            "type": "() => void",
            "description": "点击错误状态中的“重试”按钮时触发。"
          },
          {
            "name": "onLoadMore",
            "type": "() => void",
            "description": "滚动到底部时触发的增量加载回调；需配合 `virtualized` 或 `maxHeight` 使用。"
          },
          {
            "name": "maxHeight",
            "type": "number",
            "description": "表格最大高度（像素）；超出后内部纵向滚动并固定表头。"
          },
          {
            "name": "getChildren",
            "type": "(row: T) => T[] | undefined",
            "description": "树形子行提取函数；传入后表格升级为 `treegrid` 语义，支持点击箭头或按 `→` / `←` 展开与收起子行，排序在同级内进行。"
          },
          {
            "name": "treeColumn",
            "type": "string",
            "description": "树形表格中承载缩进与展开箭头的列 `id`；未传时默认使用行标题列（`isRowHeader`）或第一列。"
          },
          {
            "name": "expandedKeys",
            "type": "Iterable<Key>",
            "description": "受控的已展开父行键集合。"
          },
          {
            "name": "defaultExpandedKeys",
            "type": "Iterable<Key>",
            "description": "非受控模式下默认展开的父行键集合。"
          },
          {
            "name": "onExpandedChange",
            "type": "(keys: Set<Key>) => void",
            "description": "展开行集合变化时触发。"
          },
          {
            "name": "bulkActions",
            "type": "(selectedRows: T[]) => ReactNode",
            "description": "批量操作区渲染函数；仅在 `selectionMode=\"multiple\"` 时生效，选中行后在表格上方展示操作栏与“清除选择”按钮。"
          },
          {
            "name": "allowsColumnResizing",
            "type": "boolean",
            "description": "是否允许通过拖拽表头边缘、双击自适应或键盘 `Alt + ←/→` 调整列宽。"
          },
          {
            "name": "onColumnResizeEnd",
            "type": "(widths: Record<string, number | string>) => void",
            "description": "列宽调整结束时触发，参数为各列 id 对应的宽度映射。"
          }
        ]
      }
    ]
  },
  "tree": {
    "slug": "tree",
    "category": "集合",
    "summary": "可展开、折叠和选择的多层级树形列表，适用于文件目录、组织架构和分类管理。",
    "exports": [
      {
        "name": "Tree",
        "description": "多层级树形列表。基于 React Aria Tree 实现，整棵树仅占用一个 `Tab` 焦点位，支持方向键移动、展开与折叠；多选模式下行前自动呈现勾选框，无数据时默认显示“暂无内容”（可通过 `renderEmptyState` 自定义）",
        "props": [
          {
            "name": "size",
            "type": "\"sm\" | \"md\"",
            "values": [
              "sm",
              "md"
            ],
            "default": "\"md\"",
            "description": "列表行高与缩进尺寸；`sm` 行高更紧凑、缩进更小，适用于侧边栏或弹层等窄容器。"
          },
          {
            "name": "showGuides",
            "type": "boolean",
            "description": "是否在各层级左侧显示垂直引导线，帮助在深层结构中辨认父子归属关系。"
          },
          {
            "name": "className",
            "type": "string",
            "description": "根元素上的类名。"
          },
          {
            "name": "onMove",
            "type": "(keys: Key[], target: { key: Key; position: \"before\" | \"after...",
            "description": "拖拽排序回调；传入后每行前方会显示拖动手柄，支持鼠标或键盘调整同级顺序（`before` / `after`）或移入目标节点作为末位子项（`on`）。拖入自身或自身子孙节点时不会触发。"
          },
          {
            "name": "canDropInto",
            "type": "(key: Key) => boolean",
            "description": "判断节点是否允许作为拖入容器（`position` 为 `on`）；默认仅允许包含子项的节点接收拖入，如需支持拖入空文件夹可返回 `true`。"
          }
        ]
      },
      {
        "name": "TreeItem",
        "description": "树形列表节点行。存在子节点时行前展示展开按钮，叶子节点保留等宽占位以保持图标对齐。",
        "props": [
          {
            "name": "label",
            "type": "ReactNode",
            "required": true,
            "description": "节点展示内容。"
          },
          {
            "name": "textValue",
            "type": "string",
            "description": "用于键盘首字母跳转与读屏播报的纯文本；`label` 为纯字符串时可省略。"
          },
          {
            "name": "icon",
            "type": "ReactNode | ((state: { isExpanded: boolean }) => ReactNode)",
            "description": "节点前方的图标（如 `FileIcon`），也支持传入函数按 `isExpanded` 返回展开或收起状态图标。"
          },
          {
            "name": "actions",
            "type": "ReactNode",
            "description": "节点末尾的辅助操作区，例如“更多”菜单按钮。"
          },
          {
            "name": "children",
            "type": "ReactNode",
            "description": "子级 `TreeItem` 列表，或配合数据驱动使用的 React Aria `Collection`。"
          }
        ]
      }
    ]
  },
  "kanban": {
    "slug": "kanban",
    "category": "集合",
    "summary": "看板按状态分列，既可以在列内调整卡片顺序，也可以把卡片移到另一列。",
    "exports": [
      {
        "name": "Kanban",
        "description": "按传入的顺序显示各列。容器宽度不足时，可以横向滚动看板查看其余列。",
        "props": []
      },
      {
        "name": "KanbanColumn",
        "description": "列标题显示卡片数量。折叠后仍可把卡片移到列末，不必先展开。",
        "props": [
          {
            "name": "column",
            "type": "KanbanColumnData<T>",
            "required": true,
            "description": "Kanban 传给渲染函数的当前列。"
          },
          {
            "name": "children",
            "type": "(card: T) => ReactNode",
            "required": true,
            "description": "为列中的每张卡片渲染 KanbanCard。"
          },
          {
            "name": "isCollapsed",
            "type": "boolean",
            "description": "控制列是否折叠。"
          },
          {
            "name": "defaultCollapsed",
            "type": "boolean",
            "description": "首次渲染时是否折叠，默认展开。"
          },
          {
            "name": "onCollapsedChange",
            "type": "(collapsed: boolean) => void",
            "description": "请求展开或折叠列时调用，参数为 true 表示折叠。"
          },
          {
            "name": "emptyState",
            "type": "ReactNode",
            "description": "空列展开时显示的内容。"
          },
          {
            "name": "headingLevel",
            "type": "2 | 3 | 4",
            "description": "列标题的层级，默认为三级标题。"
          },
          {
            "name": "className",
            "type": "string",
            "description": "列的类名。"
          },
          {
            "name": "ref",
            "type": "Ref<HTMLElement>",
            "description": "列区域的元素引用。"
          }
        ]
      },
      {
        "name": "KanbanCard",
        "description": "显示卡片内容，并提供拖动手柄和“移动”菜单。",
        "props": [
          {
            "name": "card",
            "type": "KanbanItem",
            "required": true,
            "description": "KanbanColumn 传给渲染函数的当前卡片。"
          },
          {
            "name": "children",
            "type": "ReactNode",
            "description": "卡片正文，可以包含文字、徽标或表单控件，默认显示卡片的 textValue。"
          },
          {
            "name": "actions",
            "type": "ReactNode",
            "description": "显示在“移动”按钮旁的其他操作，例如查看任务详情。"
          }
        ]
      }
    ]
  },
  "dialog": {
    "slug": "dialog",
    "category": "弹层",
    "summary": "居中弹出的模态对话框，用于承载需要用户专注处理的表单编辑或重要操作确认。 轻量关联弹层请使用 Popover，非阻塞式提示请使用 Toast。",
    "exports": [
      {
        "name": "DialogTrigger",
        "props": []
      },
      {
        "name": "Dialog",
        "description": "可配合 `DialogTrigger` 使用，或通过 `isOpen` 与 `onOpenChange` 受控显示。 打开时锁定页面滚动、隐藏背景内容并将焦点保持在对话框内，关闭后自动将焦点归还触发按钮。",
        "props": [
          {
            "name": "heading",
            "type": "ReactNode",
            "required": true,
            "description": "对话框标题（必填），打开时读屏器会优先播报；为避免与原生 `title` 悬停提示冲突而命名为 `heading`。"
          },
          {
            "name": "headerActions",
            "type": "ReactNode | ((opts: { close: () => void }) => ReactNode)",
            "description": "标题行右侧、关闭按钮左侧的操作区（如模式切换、下载或“在新窗口打开”按钮）；传入渲染函数时可接收 `close` 方法。"
          },
          {
            "name": "description",
            "type": "ReactNode",
            "description": "标题下方的辅助说明，读屏器会在标题之后播报；传入纯文本时渲染为段落，传入列表等复杂元素时自动改用 `div` 容器。"
          },
          {
            "name": "children",
            "type": "ReactNode | ((opts: { close: () => void }) => ReactNode)",
            "description": "对话框主体内容，也可传入渲染函数接收 `close` 方法用于手动关闭。"
          },
          {
            "name": "bodyPadding",
            "type": "\"default\" | \"none\"",
            "values": [
              "default",
              "none"
            ],
            "default": "\"default\"",
            "description": "正文区域内边距。`default` 保留标准留白；`none` 去掉正文内边距并在标题下加分隔线，适合贴边展示文件预览、代码或表格。"
          },
          {
            "name": "size",
            "type": "\"sm\" | \"md\" | \"lg\" | \"xl\" | \"full\"",
            "values": [
              "sm",
              "md",
              "lg",
              "xl",
              "full"
            ],
            "default": "\"md\"",
            "description": "宽度尺寸。`sm`（400px）适合简短表单，`md`（520px）为默认尺寸，`lg`（720px）适合字段较多的编辑场景，小屏上会自动适配为视口宽度减去边距； `xl`（1200px 宽、接近全屏高度）与 `full`（铺满窗口、无边距"
          },
          {
            "name": "className",
            "type": "string",
            "description": "自定义对话框根元素类名。"
          }
        ]
      },
      {
        "name": "DialogFooter",
        "description": "对话框底部操作栏：桌面端靠右排列且主要操作在最右侧，窄屏下转为纵向排列并将主要操作置于上方。",
        "props": [
          {
            "name": "children",
            "type": "ReactNode",
            "description": "底部操作按钮，主要操作建议放在最右侧。"
          }
        ]
      },
      {
        "name": "AlertDialog",
        "description": "确认对话框（`role=\"alertdialog\"`），用于执行重要或不可撤销操作前的二次确认。 点击遮罩不会关闭，按 Esc 等同取消；打开时默认聚焦对话框自身，误按 Enter 不会直接执行，按 Tab 会先移至“取消”按钮。",
        "props": [
          {
            "name": "heading",
            "type": "ReactNode",
            "required": true,
            "description": "确认标题，建议直接提出明确问题，例如“删除工作区‘星云看板’？”。"
          },
          {
            "name": "description",
            "type": "ReactNode",
            "description": "说明操作后果，例如“项目里的 32 个文件将被永久删除，无法恢复。”；需要列出受影响条目时可传入包含列表的 JSX。"
          },
          {
            "name": "confirmLabel",
            "type": "string",
            "required": true,
            "description": "确认按钮文案，建议使用具体动词（如“删除项目”），避免笼统的“确定”。"
          },
          {
            "name": "cancelLabel",
            "type": "string",
            "default": "\"取消\"（英文界面 \"Cancel\"）",
            "description": "取消按钮文案。"
          },
          {
            "name": "tone",
            "type": "\"default\" | \"danger\"",
            "values": [
              "default",
              "danger"
            ],
            "default": "\"default\"",
            "description": "语气变体；设为 danger 时确认按钮采用 destructive 外观。"
          },
          {
            "name": "onConfirm",
            "type": "() => void | Promise<void>",
            "description": "点击确认时触发的回调；返回 Promise 时确认按钮进入等待状态并在完成后关闭， 若抛出异常则保持打开并上报至 `reportError`（向用户的错误提示可通过 Toast 等自行展示）。"
          }
        ]
      },
      {
        "name": "useConfirm",
        "description": "命令式异步确认 Hook：`const ok = await confirm({ heading, confirmLabel })`，确认返回 `true`，取消或按 Esc 返回 `false`。 返回 `[confirm, dialog",
        "props": []
      }
    ]
  },
  "menu": {
    "slug": "menu",
    "category": "弹层",
    "summary": "点击按钮后弹出的操作菜单，适用于“更多”操作、行内菜单及带分组或子菜单的功能列表。",
    "exports": [
      {
        "name": "MenuTrigger",
        "props": []
      },
      {
        "name": "SubmenuTrigger",
        "props": []
      },
      {
        "name": "Menu",
        "description": "放置在 MenuTrigger 或 SubmenuTrigger 内并紧随触发按钮之后，内置 Popover 弹层定位与键盘导航支持。",
        "props": [
          {
            "name": "children",
            "type": "ReactNode | ((item: T) => ReactNode)",
            "description": "菜单项内容，可静态传入 MenuItem、MenuSection、MenuSeparator，或配合 items 使用渲染函数。"
          },
          {
            "name": "variant",
            "type": "\"popover\" | \"inline\"",
            "values": [
              "popover",
              "inline"
            ],
            "default": "\"popover\"",
            "description": "`popover` 包一层定位弹层，放在 MenuTrigger 里。`inline` 只渲染菜单本身，放进 Drawer 或自己的布局里，不再套 Popover。"
          },
          {
            "name": "placement",
            "type": "AriaPopoverProps[\"placement\"]",
            "description": "弹出方向，视口空间不足时会自动翻转。默认由 React Aria 根据触发上下文决定，主菜单向下左对齐，子菜单向右展开。"
          },
          {
            "name": "ref",
            "type": "Ref<HTMLDivElement>",
            "description": "指向菜单根元素的引用。"
          }
        ]
      },
      {
        "name": "MenuItem",
        "description": "菜单中的单个条目，点击或按 Enter 触发 onAction；传入 href 时渲染为链接，内容非纯字符串时需补充 textValue。",
        "props": [
          {
            "name": "children",
            "type": "ReactNode",
            "description": "菜单项显示文字，建议用动宾短语说明操作结果，例如“复制链接”。"
          },
          {
            "name": "description",
            "type": "ReactNode",
            "description": "文字下方的补充说明。"
          },
          {
            "name": "icon",
            "type": "ReactNode",
            "description": "文字前置的装饰图标；同一菜单内建议保持图标有无一致。"
          },
          {
            "name": "shortcut",
            "type": "string",
            "description": "快捷键提示文案，例如“⌘C”，实际快捷键事件需由页面自行监听。"
          },
          {
            "name": "trailing",
            "type": "ReactNode",
            "description": "行尾的当前值或状态，例如“高”。随菜单项名称一起读出，不占第二行。不叫 value：那是 React Aria 菜单项自己的值。"
          },
          {
            "name": "keywords",
            "type": "string[]",
            "description": "仅用于 CommandPalette 检索的额外关键词（如拼音、英文或别名），例如为“设置”补充 [\"shezhi\", \"settings\", \"preferences\"]，界面中不展示也不读出。"
          },
          {
            "name": "tone",
            "type": "\"default\" | \"danger\"",
            "values": [
              "default",
              "danger"
            ],
            "default": "\"default\"",
            "description": "语义语气；将不可撤销的危险操作设为 danger 并置于菜单末尾。"
          }
        ]
      },
      {
        "name": "MenuSection",
        "description": "带分组标题的一组菜单项，可在组内单独配置 selectionMode（如“排序方式”单选组）。",
        "props": [
          {
            "name": "header",
            "type": "ReactNode",
            "description": "分组标题（命名为 header 以避免与原生 title 属性混淆）。"
          },
          {
            "name": "isLoading",
            "type": "boolean",
            "default": "false",
            "description": "该分组是否正在异步加载条目；开启后在分组标题右侧显示加载指示器并标记 `aria-busy`。"
          },
          {
            "name": "children",
            "type": "ReactNode | ((item: T) => ReactNode)",
            "description": "组内菜单项，可静态传入 MenuItem 或配合 items 使用渲染函数。"
          }
        ]
      },
      {
        "name": "MenuSeparator",
        "description": "菜单分隔线，用于将删除等危险操作与其他常规操作隔开。",
        "props": []
      }
    ]
  },
  "drawer": {
    "slug": "drawer",
    "category": "弹层",
    "summary": "从页面侧边或底部滑出的模态面板，适合展示详情、编辑表单或筛选条件，无需离开当前页面。",
    "exports": [
      {
        "name": "DialogTrigger",
        "props": []
      },
      {
        "name": "DrawerHandle",
        "description": "抽屉拖动把手，可放置在抽屉内的任意位置。 在可下拉关闭的底部抽屉中按住可向下拖拽，键盘聚焦后按 Enter 或空格会触发关闭（同样经过 `isDirty` / `onBeforeClose` 检查）。 底部抽屉未手动渲染 `DrawerHa",
        "props": [
          {
            "name": "aria-label",
            "type": "string",
            "description": "把手的无障碍名称；不传时使用默认文案（“拖动以关闭” / “Drag to close”）。"
          },
          {
            "name": "className",
            "type": "string",
            "description": "自定义类名。"
          },
          {
            "name": "ref",
            "type": "Ref<HTMLButtonElement>",
            "description": "指向把手按钮元素的 ref。"
          }
        ]
      },
      {
        "name": "Drawer",
        "description": "可配合 `DialogTrigger` 使用，或通过 `isOpen` 与 `onOpenChange` 受控显示。 标题与底部操作区固定，仅中间主体区域滚动；点击遮罩或按 Esc 可关闭并恢复焦点。",
        "props": [
          {
            "name": "heading",
            "type": "ReactNode",
            "required": true,
            "description": "抽屉标题，打开后作为模态对话框的无障碍名称。"
          },
          {
            "name": "headerActions",
            "type": "ReactNode | ((opts: { close: () => void }) => ReactNode)",
            "description": "标题行右侧、关闭按钮左侧的操作区（如模式切换、筛选或“在新窗口打开”按钮）；传入渲染函数时可接收 `close` 方法。"
          },
          {
            "name": "description",
            "type": "ReactNode",
            "description": "标题下方的辅助说明；传入纯文本时渲染为段落，传入元素时渲染为容器。"
          },
          {
            "name": "children",
            "type": "ReactNode | ((opts: { close: () => void }) => ReactNode)",
            "description": "抽屉主体内容，支持滚动；传入渲染函数时可接收 `close` 方法。"
          },
          {
            "name": "footer",
            "type": "ReactNode | ((opts: { close: () => void }) => ReactNode)",
            "description": "固定在底部的操作区（如“取消”与“保存”按钮）；传入渲染函数时可接收 `close` 方法。"
          },
          {
            "name": "bodyPadding",
            "type": "\"default\" | \"none\"",
            "values": [
              "default",
              "none"
            ],
            "default": "\"default\"",
            "description": "正文区域内边距。`default` 保留标准留白；`none` 去掉正文内边距并在标题下加分隔线，适合贴边展示文件预览、代码或表格。"
          },
          {
            "name": "side",
            "type": "\"right\" | \"left\" | \"bottom\"",
            "values": [
              "right",
              "left",
              "bottom"
            ],
            "default": "\"right\"",
            "description": "滑出方向。"
          },
          {
            "name": "size",
            "type": "\"sm\" | \"md\" | \"lg\"",
            "values": [
              "sm",
              "md",
              "lg"
            ],
            "default": "\"md\"",
            "description": "面板宽度（左右方向）或最大高度（底部方向）。左右方向下 sm 为 360px、md 为 480px、lg 为 640px；底部方向下对应视口高度的 40%、60%、85%。窄屏下左右抽屉会自动占满宽度。"
          },
          {
            "name": "isDirty",
            "type": "boolean",
            "default": "false",
            "description": "是否存在未保存的修改；为 `true` 时，通过下滑、按 Esc、点击遮罩、关闭按钮或把手关闭前会先弹出确认框，取消后会保持打开并将底部抽屉弹回原位。"
          },
          {
            "name": "onBeforeClose",
            "type": "() => boolean | Promise<boolean>",
            "description": "关闭前拦截钩子，返回 `false`（或解析为 `false` 的 Promise）会阻止关闭并将底部抽屉弹回原位。传入时优先生效，不再使用默认未保存确认框。"
          },
          {
            "name": "className",
            "type": "string",
            "description": "附加到抽屉面板根元素的自定义类名。"
          }
        ]
      }
    ]
  },
  "popover": {
    "slug": "popover",
    "category": "弹层",
    "summary": "为触发元素提供自动定位、边界翻转与进退场过渡的弹出层容器，用于承载快捷面板或作为下拉组件外壳。",
    "exports": [
      {
        "name": "Popover",
        "description": "基于 React Aria Popover 封装，支持自动定位翻转、点击外部或按 Esc 关闭并将焦点归还触发器。",
        "props": [
          {
            "name": "children",
            "type": "ReactNode",
            "description": "弹层内部展示的内容。"
          },
          {
            "name": "ref",
            "type": "Ref<HTMLElement>",
            "description": "指向弹层根元素的引用。"
          }
        ]
      }
    ]
  },
  "tooltip": {
    "slug": "tooltip",
    "category": "弹层",
    "summary": "指针悬停或键盘聚焦时在触发元素旁展示的简短文字提示，用于补充图标按钮名称或快捷键说明。",
    "exports": [
      {
        "name": "TooltipTrigger",
        "description": "包裹触发元素与 Tooltip，要求触发元素本身可聚焦。",
        "props": [
          {
            "name": "delay",
            "type": "number",
            "default": "600",
            "description": "指针悬停后延迟显示提示的时间（毫秒）；刚显示过一次后短时间内移至其他触发器会立即显示。"
          },
          {
            "name": "closeDelay",
            "type": "number",
            "default": "300",
            "description": "指针离开触发元素后保持打开的缓冲时间（毫秒），便于指针移入提示框（满足 WCAG 1.4.13）。"
          }
        ]
      },
      {
        "name": "Tooltip",
        "description": "基于 React Aria Tooltip 封装，显示时通过 aria-describedby 关联触发元素，支持 Esc 关闭与指针移入保持，触屏设备不显示。",
        "props": [
          {
            "name": "children",
            "type": "ReactNode",
            "description": "简短的纯文本提示内容，不要在其中放置链接或按钮等可交互元素。"
          },
          {
            "name": "ref",
            "type": "Ref<HTMLDivElement>",
            "description": "指向提示框根元素的引用。"
          }
        ]
      },
      {
        "name": "TruncatedText",
        "description": "截断文本组件：仅在文本确实发生单行或多行溢出时才启用 Tooltip 与键盘聚焦；未截断时保持普通静态文本，不渲染 Tooltip 也不写入 `aria-describedby`。",
        "props": [
          {
            "name": "children",
            "type": "ReactNode",
            "required": true,
            "description": "需要截断展示的文本内容；发生溢出时默认直接作为 Tooltip 内容显示全文。"
          },
          {
            "name": "lines",
            "type": "number",
            "default": "1",
            "description": "最多显示的行数。`1` 为单行省略号截断，大于 `1` 时采用多行截断（`-webkit-line-clamp`）。"
          },
          {
            "name": "tooltip",
            "type": "ReactNode",
            "description": "提示框中展示的完整文本；未传入时直接使用 `children`。"
          },
          {
            "name": "placement",
            "type": "TooltipProps[\"placement\"]",
            "default": "\"top\"",
            "description": "提示框相对于截断文本的弹出位置，空间不足时自动翻转。"
          },
          {
            "name": "delay",
            "type": "number",
            "default": "600",
            "description": "指针悬停后延迟显示提示的时间（毫秒）。"
          },
          {
            "name": "closeDelay",
            "type": "number",
            "default": "300",
            "description": "指针离开后保持打开的缓冲时间（毫秒）。"
          },
          {
            "name": "className",
            "type": "string",
            "description": "根元素上的自定义类名。"
          },
          {
            "name": "style",
            "type": "CSSProperties",
            "description": "附加到文本元素上的行内样式。"
          },
          {
            "name": "ref",
            "type": "Ref<HTMLSpanElement>",
            "description": "指向文本根元素的引用。"
          }
        ]
      }
    ]
  },
  "hover-card": {
    "slug": "hover-card",
    "category": "弹层",
    "summary": "悬停或键盘聚焦触发元素时弹出的非模态预览卡片，用于展示成员资料、链接摘要或来源信息。",
    "exports": [
      {
        "name": "HoverCard",
        "description": "非模态悬停预览卡片，不会抢占焦点或遮挡页面其他区域。 鼠标移入卡片内容区时保持打开，按 Esc 或移出后延迟关闭；触屏设备不会触发悬停打开，请勿将关键信息仅放在卡片中。",
        "props": [
          {
            "name": "children",
            "type": "ReactElement<{ \"aria-describedby\"?: string }>",
            "required": true,
            "description": "触发卡片的可聚焦元素（如 `Link` 或 `Button`）；卡片打开时会自动为其添加 `aria-describedby` 关联。"
          },
          {
            "name": "content",
            "type": "ReactNode",
            "required": true,
            "description": "卡片内部展示的只读预览内容；由于焦点不会进入卡片，请勿放入需要键盘操作的链接或按钮。"
          },
          {
            "name": "placement",
            "type": "AriaPopoverProps[\"placement\"]",
            "default": "\"bottom start\"",
            "description": "卡片相对于触发元素的弹出位置，可用空间不足时会自动翻转到对侧。"
          },
          {
            "name": "openDelay",
            "type": "number",
            "default": "500",
            "description": "鼠标悬停后等待打开的延迟时间（毫秒）；同一页面刚开过其他卡片时会缩短等待时间。"
          },
          {
            "name": "closeDelay",
            "type": "number",
            "default": "150",
            "description": "鼠标移出后延迟关闭的时间（毫秒），用于留出指针从触发元素移动到卡片上的缓冲时间。"
          },
          {
            "name": "className",
            "type": "string",
            "description": "附加到卡片根元素的自定义类名。"
          }
        ]
      }
    ]
  },
  "toast": {
    "slug": "toast",
    "category": "反馈",
    "summary": "在屏幕边缘展示操作结果的简短反馈提示（如“已保存”、“复制成功”），支持自动关闭、队列调度与原地更新。 提示区域已由 `UIProvider` 统一挂载，业务侧调用 `toast({ title })` 即可；需要阻断确认或长期提醒请改用 ",
    "exports": [
      {
        "name": "toast",
        "description": "显示一条提示，返回它的 key，可以传给 updateToast、closeToast。传了 id 且那条提示还在时，原地更新它。",
        "props": [
          {
            "name": "id",
            "type": "string",
            "description": "提示的去重标识。若相同 `id` 的提示仍在显示，则原地更新该条目而不再新增叠加，适合连续失败或“正在导出… → 导出完成”等场景。"
          },
          {
            "name": "title",
            "type": "string",
            "required": true,
            "description": "一句话说明提示结果，例如“已保存”。"
          },
          {
            "name": "description",
            "type": "string",
            "description": "补充说明文本，可选。"
          },
          {
            "name": "tone",
            "type": "\"neutral\" | \"success\" | \"warning\" | \"danger\" | \"loading\"",
            "values": [
              "neutral",
              "success",
              "warning",
              "danger",
              "loading"
            ],
            "default": "\"neutral\"",
            "description": "语义语气与图标风格；`danger` 与 `loading` 默认不自动关闭，等待用户阅读或后续状态更新。"
          },
          {
            "name": "action",
            "type": "{ label: string; onAction: () => void }",
            "description": "附带的操作按钮，例如“撤销”；带有操作按钮的提示默认不自动关闭。"
          },
          {
            "name": "timeout",
            "type": "number",
            "description": "自动关闭时长（毫秒）。默认 5000，`warning` 默认 8000；带 `action`、`danger` 或 `loading` 时默认不自动关闭；设为 `0` 可禁止自动关闭。标签页切到后台时暂停倒计时。"
          },
          {
            "name": "onClose",
            "type": "() => void",
            "description": "提示关闭时触发的回调（无论是用户手动关闭还是倒计时结束）。"
          },
          {
            "name": "progress",
            "type": "number",
            "description": "0 到 1 之间的完成进度。仅在 `tone=\"loading\"` 时渲染为进度条，未传入时显示旋转加载图标。 通过 `updateToast(key, { progress })` 仅更新进度时不会触发读屏重播或重置计时；完成后把 `to"
          },
          {
            "name": "progressLabel",
            "type": "string",
            "description": "进度条右侧的自定义数值文案，例如“12 / 40”，未传入时默认格式化为百分比；与 `progress` 一同更新同样不打扰读屏。"
          }
        ]
      },
      {
        "name": "updateToast",
        "description": "原地更新一条仍在显示的提示并重置计时；例如将“正在导出…”（`tone: \"loading\"`）更新为“导出完成”（`tone: \"success\"`）。",
        "props": []
      },
      {
        "name": "closeToast",
        "description": "关闭一条提示。",
        "props": []
      },
      {
        "name": "toastPromise",
        "description": "跟着一个 promise 显示提示：进行中是 loading，完成后原地变成 success 或 danger。返回原来的 promise。 用户提前关掉了提示，结果就不再显示。",
        "props": []
      },
      {
        "name": "ToastRegion",
        "description": "提示区域容器，默认固定在屏幕顶部居中并最多同时展示 3 条提示；通常已由 `UIProvider` 内置渲染。 基于 React Aria `ToastRegion` 封装，作为地标区域支持 `F6` 快速跳转、悬停或聚焦暂停计时，并在关闭",
        "props": [
          {
            "name": "aria-label",
            "type": "string",
            "default": "\"通知\"（英文界面 \"Notifications\"）",
            "description": "读屏读出的区域名称。"
          },
          {
            "name": "placement",
            "type": "ToastPlacement",
            "default": "\"top\"",
            "description": "提示出现的位置。默认顶部居中：用户正在看的地方附近，一眼能看到；右下角容易被忽略，适合不打扰的后台通知。 最新的一条总是离屏幕边缘最近。"
          }
        ]
      },
      {
        "name": "clearToasts",
        "description": "文档站示例和测试用：清空所有提示（包括排队的）。",
        "props": []
      }
    ]
  },
  "spinner": {
    "slug": "spinner",
    "category": "反馈",
    "summary": "用于表示耗时未知的加载过程，例如拉取列表数据或等待异步操作响应。 已知进度时请改用 ProgressBar，按钮内的提交等待请使用 Button 的 `isPending`。",
    "exports": [
      {
        "name": "Spinner",
        "description": "渲染不确定进度的 `progressbar` 加载指示器，并向读屏播报 `aria-label`。 在减弱动效模式下会放慢旋转速度而不停止，以持续标示任务正在进行。",
        "props": [
          {
            "name": "size",
            "type": "\"sm\" | \"md\" | \"lg\"",
            "values": [
              "sm",
              "md",
              "lg"
            ],
            "default": "\"md\"",
            "description": "加载图标尺寸，提供小、中、大三种规格。"
          },
          {
            "name": "aria-label",
            "type": "string",
            "default": "\"加载中\"（英文界面 \"Loading\"）",
            "description": "屏幕阅读器播报的说明文本，建议写明正在加载的具体内容（例如“正在加载干线运单”）。"
          },
          {
            "name": "className",
            "type": "string",
            "description": "根元素上的类名。"
          }
        ]
      }
    ]
  },
  "skeleton": {
    "slug": "skeleton",
    "category": "反馈",
    "summary": "在内容尚未就绪时按照大致结构渲染灰色占位块，用于稳定页面排版并传达加载预期。 局部图标加载或明确进度的任务可分别改用 Spinner 与 ProgressBar。",
    "exports": [
      {
        "name": "Skeleton",
        "description": "渲染对屏幕阅读器隐藏（`aria-hidden`）的占位骨架块，外层容器应配合 `aria-busy` 与隐藏提示文本播报加载状态。 同一页面内所有骨架的扫光动画均对齐到统一时间起点，在减弱动效模式下自动停止。",
        "props": [
          {
            "name": "shape",
            "type": "\"text\" | \"rect\" | \"circle\"",
            "values": [
              "text",
              "rect",
              "circle"
            ],
            "default": "\"text\"",
            "description": "占位形状：`text` 表示单行或多行文字（高度对齐文字行高），`rect` 用于图片与图表区块，`circle` 用于圆形头像。"
          },
          {
            "name": "lines",
            "type": "number",
            "default": "1",
            "description": "当 `shape=\"text\"` 时渲染的文本行数；多行模式下最后一行会自动缩短以贴近真实段落。"
          },
          {
            "name": "width",
            "type": "number | string",
            "description": "占位宽度，支持像素数值或 CSS 长度字符串（如 `120`、`\"60%\"`）；`text` 默认撑满父容器，`circle` 默认 `40px`。"
          },
          {
            "name": "height",
            "type": "number | string",
            "description": "占位高度（适用于 `rect` 和 `circle`）；圆形未传入时默认与宽度相等。"
          },
          {
            "name": "radius",
            "type": "string",
            "description": "矩形占位的圆角大小（如使用测量布局提取的按钮圆角）；未传入时默认采用 `--radius-item`。"
          },
          {
            "name": "className",
            "type": "string",
            "description": "根元素上的类名。"
          },
          {
            "name": "ref",
            "type": "Ref<HTMLSpanElement>",
            "description": "指向根元素。"
          }
        ]
      }
    ]
  }
}

export const UI_EXPORT_TO_SLUG: Record<string, string> = {
  "Card": "card",
  "Stack": "stack",
  "Grid": "grid",
  "Tray": "tray",
  "TrayPanel": "tray",
  "Separator": "separator",
  "ScrollArea": "scroll-area",
  "Badge": "badge",
  "Kbd": "kbd",
  "initialsOf": "avatar",
  "Avatar": "avatar",
  "AvatarGroup": "avatar",
  "Heading": "heading",
  "Text": "text",
  "Alert": "alert",
  "EmptyState": "empty-state",
  "DescriptionList": "description-list",
  "DescriptionItem": "description-list",
  "Timeline": "timeline",
  "JsonViewer": "json-viewer",
  "DiffView": "diff-view",
  "InlineDiff": "inline-diff",
  "RelativeTime": "relative-time",
  "Stat": "stat",
  "LineChart": "chart",
  "BarChart": "chart",
  "DonutChart": "chart",
  "ScatterChart": "chart",
  "Meter": "meter",
  "ProgressBar": "progress-bar",
  "ProgressCircle": "progress-circle",
  "Sparkline": "sparkline",
  "AnimatedNumber": "animated-number",
  "Label": "field",
  "Description": "field",
  "FieldError": "field",
  "Checkbox": "checkbox",
  "CheckboxGroup": "checkbox",
  "NumberField": "number-field",
  "RadioGroup": "radio-group",
  "Radio": "radio-group",
  "SegmentedControl": "segmented-control",
  "Segment": "segmented-control",
  "Select": "select",
  "ListBox": "listbox",
  "ListBoxItem": "listbox",
  "ListBoxSection": "listbox",
  "Slider": "slider",
  "Switch": "switch",
  "Form": "form",
  "Fieldset": "form",
  "FormRow": "form",
  "FormActions": "form",
  "TextField": "text-field",
  "Input": "text-field",
  "useAffixes": "text-field",
  "TextArea": "text-area",
  "UnitField": "unit-field",
  "SearchField": "search-field",
  "ComboBox": "combo-box",
  "TagGroup": "tag-group",
  "Tag": "tag-group",
  "TagField": "tag-field",
  "SettingsGroup": "settings-list",
  "SettingsRow": "settings-list",
  "SettingsNavRow": "settings-list",
  "Button": "button",
  "CopyButton": "copy-button",
  "Disclosure": "disclosure",
  "Accordion": "disclosure",
  "computeBorderRipple": "button-group",
  "RIPPLE_PUSH_PX": "button-group",
  "RIPPLE_STEP_DELAY": "button-group",
  "ButtonGroup": "button-group",
  "SplitButton": "split-button",
  "ToggleButton": "toggle-button",
  "ConfirmButton": "confirm-button",
  "Toolbar": "toolbar",
  "ToolbarGroup": "toolbar",
  "ToolbarSeparator": "toolbar",
  "Tabs": "tabs",
  "TabList": "tabs",
  "Tab": "tabs",
  "TabPanel": "tabs",
  "Steps": "steps",
  "Breadcrumbs": "breadcrumbs",
  "Breadcrumb": "breadcrumbs",
  "pageRange": "pagination",
  "Pagination": "pagination",
  "Table": "table",
  "TableHeader": "table",
  "Column": "table",
  "TableBody": "table",
  "Row": "table",
  "Cell": "table",
  "DataTable": "data-table",
  "Tree": "tree",
  "TreeItem": "tree",
  "Kanban": "kanban",
  "KanbanColumn": "kanban",
  "KanbanCard": "kanban",
  "DialogTrigger": "dialog",
  "Dialog": "dialog",
  "DialogFooter": "dialog",
  "AlertDialog": "dialog",
  "useConfirm": "dialog",
  "MenuTrigger": "menu",
  "SubmenuTrigger": "menu",
  "Menu": "menu",
  "MenuItem": "menu",
  "MenuSection": "menu",
  "MenuSeparator": "menu",
  "DrawerHandle": "drawer",
  "Drawer": "drawer",
  "Popover": "popover",
  "TooltipTrigger": "tooltip",
  "Tooltip": "tooltip",
  "TruncatedText": "tooltip",
  "HoverCard": "hover-card",
  "toast": "toast",
  "updateToast": "toast",
  "closeToast": "toast",
  "toastPromise": "toast",
  "ToastRegion": "toast",
  "clearToasts": "toast",
  "Spinner": "spinner",
  "Skeleton": "skeleton"
}
