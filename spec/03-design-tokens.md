# 设计规格：暖色三主题

> 现行视觉以 `docs/ui-reference/` 为确认稿。完整色板只在 `src/theme/themes.ts`，
> 布局常量保留在 `src/theme/tokens.ts`。业务代码不直接写颜色字面量，
> 组件通过 `useTheme()` 或 `useThemedStyles()` 订阅，不在运行时修改全局颜色对象。

## 1. 主题与背景

| 主题 | 页面背景 | 表面与正文 | 点缀 |
| --- | --- | --- | --- |
| dark | `#151311 → #1D1917 → #241C1A` | 暖灰表面、`#F0EBE4` | 柔金 `#D4A373` |
| light | `#F8F1E8 → #F6F1EB → #EFDCCB` | 柔白表面、`#332E2A` | 陶土 `#A96846` |
| medieval | `#F5F0E6 → #FBF7ED → #E7DDC9` | 纸白表面、`#3B2E24` | 朱砂 `#833F3B`、泥金 `#A7874F` |

- 背景由 `GradientBackground` 使用 `react-native-svg` 绘制纵向渐变和径向柔光。
  浅色只使用暖白、淡桃和浅暖灰光团，禁止灰黑斑块。
- `Screen` 承载背景，路由、Tab、Sheet、Toast、Modal 使用同主题不透明兜底。
- 学科封面颜色仍以 `decks.json` 的 `accent` 为唯一真相，不被主题覆盖。
- 中世纪使用公共领域《梅斯时辰书》页边；中央纸面与代码区保持干净。
  素材及 OFL 位于 `assets/medieval/`、`assets/fonts/`，授权登记见
  `docs/ui-reference/art-sources.md`。

## 2. 字体与排版

```ts
regular: Inter_400Regular
medium: Inter_500Medium
semibold: Inter_600SemiBold
mono: JetBrainsMono_400Regular
monoBold: JetBrainsMono_700Bold
displayLatin: 中世纪 PirataOne_400Regular；其他主题 monoBold
displayChinese: 中世纪系统 serif；其他主题 Inter
```

- Pirata One 只用于拉丁字母、数字与装饰性文件名，中文不得回退成缺字哥特体。
- 代码始终使用 JetBrains Mono；复制不包含行号、参考线或文件名。
- 字号阶梯：`micro 11/15`、`caption 12/17`、`small 13/19`、`body 15/23`、
  `card 17/26`、`title 20/28`、`display 28/34`。
- 文本容器使用 `minHeight`，底部位置取真实 `useSafeAreaInsets().bottom`。

## 3. 间距、圆角与描边

```ts
space: xs 4, sm 8, md 12, lg 16, xl 20, xxl 24, xxxl 32
radius: sm 8, md 12, lg 16, xl 22, pill 999
stroke: hair 1, thin 1.5, thick 2
```

选项统一 `minHeight: 64`、`borderRadius: 16`、水平 padding 20，禁止固定高度裁字。

## 4. 学习页

- 顶栏为返回、`done/remaining`、小型左向弯箭头与星标；图标命中区域至少 44×44。
  前者为已完成数，后者为未完成数，无障碍标签读出完整含义。
- 回退只恢复当前会话内存快照，历史只读，不删日志、不改 SRS、不重复完成。
- 题干上方不显示学科/内容标签，选项下方不显示“已选择/多选”。
- 选项为完整实色卡片，无渐变、渐隐、柔边、阴影、字母、勾选框或圆点。
  选中/答对/漏选正确项为 `#ADE9DF`，答错为 `#F2C4C6`，正误同时由解析文字说明。
- 多选底部仅居中“确认”；浅色文字 `#252323`，16dp 绿色 `#279A7C` 下划线。
  单选、多选、填空、判断与下一题沿用题型注册表的提交流程。
- 新题进入使用 180ms、8dp 淡入；系统减少动态效果时取消动画。

## 5. 代码

- `CodeView` 逐行渲染，行号右对齐，长行在代码区内横向滚动。
- 保留换行、空行、连续空格、缩进、续行符和可复制原文；CRLF 显示统一，tab 展开为 4 空格。
- 深色编辑器以 `#2B2B2B` 为底，关键字 `#CC7832`、字符串 `#6A8759`、
  函数 `#FFC66D`、数字 `#C59AAF`、行号 `#606366`、参考线 `#3B3F41`。
- 浅色使用柔白底和高对比语法色；中世纪使用深胡桃木底，装饰不进入字符区。
- 行高随字体缩放调整，缩进参考线只出现在行首空白区域。

## 6. 我的、统计与日历

- 主页面顺序：我的学习与设置入口、计划、标记、统计概览、签到日历。
- AI、题库更新、提醒、标签顺序、缓存、导出与重置保留在二级“偏好与数据”。
- 计划使用 `DeckCover` 本地 SVG 线稿，新增 deck 有通用回退。
- 概览显示连续天数、累计完成和正确率；详细统计仍由底部统计 Tab 承载。
- 日历周一开头，默认周视图，可展开月视图；`calendar_visible` 持久化折叠状态。
  关闭后保留标题行与滑块，不新增手工签到数据表。

## 7. 动效与可访问性

- 主题切换 180ms 淡化，不重挂载 App，不丢学习草稿或当前会话。
- 日历折叠 160–200ms，减少动态效果时即时切换。
- 选项与操作有完整序号、选中、正误和禁用状态说明，不能只靠颜色区分。
- 文字行使用 `minHeight`；Android edge-to-edge 下保留顶部和底部真实 SafeArea。
