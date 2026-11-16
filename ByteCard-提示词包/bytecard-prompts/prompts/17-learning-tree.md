# 阶段 17 · 「我的 → 学习」内容区改树形展示（含「学会了」打勾）

> 前置：阶段 5（设置页）已完成；建议与阶段 16（Python 包）配套做——
> 树的价值在「内容变多之后」才体现出来。
> 本阶段**不改数据库 schema、不加依赖**；持久化复用现有 `getSetting/setSetting`。
>
> **已确认的决策（2026-11-16）**：启用 Switch 保留在行右；
> 行**左侧加一个方框勾选框**，学会该包后手动打勾；不显示卡数。

---

## 一、目标效果

把「我的 → 学习 → 学习内容」现在的平铺 `SettingsRow` 列表
（`src/components/MeLearningSettings.tsx` 里 `decks.map(...)` 那段），
改成等宽字体渲染的树，样式照终端 `tree` 命令风格：

```
学习内容
[✓] ├── Python 基础        PY-BASE · 语法、流程控制、数据类型与容器
[ ] ├── Python 进阶        PY-PRO · 函数、文件 I/O、OOP、模块与复杂度
[ ] ├── Python 内置方法    PY-BUILTIN · 内置函数与容器方法
[ ] ├── CPython 底层       PY-CORE · 对象模型、帧对象、字节码与 GIL
[✓] ├── 数据结构           408-DS · 线性表、树、图、排序与查找
[ ] └── ……                 ……
```

- 每行从左到右：**勾选框 → 连接符（`├──`/`└──`）→ 名称（+ code）→ 简介 → 启用 Switch**。
- 勾选框语义是「这个包我学会了」，纯手动标记，与 SRS 进度无关、不参与队列逻辑。
- **排序规则：从上至下由基础到进阶**，即按 `decks.json` 的 `sortOrder` 升序。
  （阶段 16 里 4 个 Python 包的 sortOrder 11~14 已按此排；
  本阶段如果发现现有 10 个包的 sortOrder 不符合「基础→进阶」，
  只改 `decks.json` 里的 sortOrder 数值并 `version` +1，不改其他任何字段。）

---

## 二、持久化：复用 settings 表，不加表

「学会了」标记存成一个 setting 键，模式照抄 `enabled_decks`：

- 键名：`learned_decks`，值为 JSON 数组（如 `["py-basic","ds"]`）。
- 解析工具：在 `src/utils/settings.ts` 加 `parseLearnedDecks()`，
  仿照现有 `parseEnabledDecks`（容错：非数组/非字符串项一律丢弃）。
- 读写用 `repository` 已有的 `getSetting` / `setSetting`，**不改 schema、
  不写迁移、不加 repository 函数**。

---

## 三、实现约束

### 新组件 `src/components/DeckTree.tsx`

- 输入：
  ```ts
  type DeckTreeProps = {
    decks: Deck[];
    enabled: Set<string>;
    learned: Set<string>;
    onToggle: (id: string, value: boolean) => void;   // 启用 Switch
    onToggleLearned: (id: string, value: boolean) => void; // 勾选框
  };
  ```
- 结构：一个根节点行（文案走 `zh.me.decks`）+ 每 deck 一个树行。
- 每行五列（flexDirection: 'row'，alignItems: 'center'）：
  1. **勾选框列**：固定宽度的 Pressable 方框。未勾：`colors.border` 描边方框；
     已勾：`colors.primary` 描边 + 内部对勾（用 `@expo/vector-icons` 的
     `checkmark`，不画 SVG）。命中区域用 `hitSlop` 加大到 ≥ 40dp。
     勾上时触发一次 `expo-haptics` 轻震动（项目已有此依赖）。
  2. **连接符列**：固定宽度（按 3 个等宽字符量），等宽字体渲染
     `├──` / `└──`（用 tokens 的等宽字体 token，不要手写 fontFamily 字面量），
     颜色 `textMute`。**连接符列不随内容换行**——这是 1.3x 字体缩放下
     树形不错位的关键。
  3. **名称列**：`deck.name`；已学会的 deck 名称加删除线或降为 `textMute`
     （二选一，实现时挑视觉更稳的，写进交付说明）。`deck.code` 用 `textMute` 小字。
  4. **简介列**：`deck.description`，`textMute`，允许换行。
  5. **右侧**：启用 Switch（现有样式照搬）。
- **颜色全部来自 `src/theme/tokens.ts`**；行高用 **`minHeight`，禁止 `height`**。
- 文件超 250 行就把行渲染拆成 `DeckTreeRow.tsx`。

### 接线（`app/(tabs)/me.tsx` + `MeLearningSettings.tsx`）

- `me.tsx`：仿照 `enabled` 状态，加 `learned` state；
  `load()` 的 `Promise.all` 里多读一个 `getSetting('learned_decks')`；
  加 `toggleLearned(id, value)`：乐观更新 + `setSetting` 持久化，
  失败回滚并 `showToast(zh.me.loadError)`（照抄 `toggleDeck` 的模式）。
- `MeLearningSettings.tsx`：删掉 `decks.map(...)` 的 SettingsRow 列表，
  换成 `<DeckTree ... />`，props 透传。其余（每日新卡上限、复习上限、
  提醒、标签顺序）一律不动。

### i18n

新增文案进 `src/i18n/zh.ts`（如勾选框的 accessibilityLabel「标记为已学会」、
空态「暂无学习内容」），不许在组件里写字面量中文。

---

## 四、明确不做

- **不做折叠/展开交互**——本期树只有一层。将来若要「deck → 知识点」两层树，
  数据源用 `assets/data/topics.json` 裁剪版，那是另一个阶段的事。
- **不显示卡数**（用户明确不要）。
- **勾选框不与掌握度/复习数据联动**——纯手动标记。将来若想自动打勾
  （如掌握度 ≥ 阈值），再加派生逻辑，本期不做。
- **不改 `listDecks()`、不改数据库表结构**。排序完全依赖 decks.json 的 `sortOrder`。
- **不做横向滚动**。名称太长就换行，勾选框列和连接符列保持对齐。

---

## 五、验收

1. `npx tsc --noEmit` 零错误；`npm test` 全绿（本阶段不该碰被测逻辑，
   `parseLearnedDecks` 如需测试，仿 `parseEnabledDecks` 的既有测试风格加一条）。
2. Expo Go 打开「我的 → 学习」：学习内容显示为树，末行是 `└──`，
   顺序与 decks.json 的 sortOrder 一致。
3. 点方框打勾 → 杀进程重开 App → 勾选状态还在（持久化生效）。
4. 启用 Switch 仍可正常切换，与勾选框互不影响。
5. 系统字体调到 1.3x 后复验：连接符列不错位、行不被裁切（minHeight 生效）。

先不要写代码。用 10 行以内列出你打算改哪些文件、每个文件做什么，等我确认。
