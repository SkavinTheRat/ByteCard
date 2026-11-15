# 阶段 15 · 学习/巩固模式、标签顺序与周期复习日

> 前置：阶段 13、14 已通过验收。
> 本阶段只改变“如何选题、排序和提示复习”，不复制第二套答题 UI。

---

读 `AGENTS.md`、`spec/04-extension-points.md`、
`src/srs/queue.ts`、`src/db/queueRepository.ts`、
`app/(tabs)/index.tsx`、`app/study.tsx`、`src/store/sessionStore.ts`。

## 产品定义

### 学习模式

用于建立知识体系：

- 当前学科内，新卡、到期卡、标记不会/模糊的薄弱卡都进入候选池。
- 按相同标签成组排列。
- 标签组的先后顺序可人工调整。
- 组内先易后难，再按 `sort_order`。

### 巩固模式

用于检验已有知识：

- 只使用当前学科里已经学过的卡，绝不出现 `status = 'new'`。
- 到期和薄弱卡优先，其余已学卡随机。
- 每次会话顺序不同，但同一次会话不得重复。

### 统一仪表盘

首页的模式切换不产生两套进度。模式只决定点击“开始”后如何组卷；
已学习、已掌握、待学习、待复习始终是同一套当前学科数据。

## 1. 当前学科

新增 settings：

```text
active_deck_id = ''
home_mode = 'learning'
review_cycle_days = '4'
review_cycle_anchor_day = ''
learning_tag_order = '{}'
```

规则：

- 启动时若 `active_deck_id` 为空、被禁用或不认识，
  自动选择 `sort_order` 最小的已启用学科并写回。
- `home_mode` 只能是 `learning | consolidate`。
- `review_cycle_days` 只接受 3 或 4，默认 4。
- `learning_tag_order` 是 deckId 到 tag 数组的 JSON：

```json
{
  "ds": ["线性表", "复杂度", "树", "图", "排序"],
  "os": ["进程", "内存", "文件"]
}
```

不要新增学科维度的 SQL 表；当前阶段用 settings 足够。

## 2. 首页左上角模式滑块

新建 `src/components/ModeSegmentedControl.tsx`。

结构：

```text
┌─────────────────────┐
│ 学习    │   巩固     │
└─────────────────────┘
```

行为：

- 两个等宽 Pressable，`minHeight: 40`，禁止固定 `height`。
- 当前项用 Reanimated 滑动的 `primarySoft` 指示块，180～220ms。
- 点击或横向拖动均可切换。
- 左侧“学习”：`library-outline`；右侧“巩固”：`refresh-outline`。
- 无障碍角色使用 `tablist` / `tab`，选中状态明确。
- 切换后立即写 `home_mode`，首页数据不闪空。

布局：

- 放在首页标题区左上角，不能遮住日期。
- 右侧同时放当前学科选择器，显示 `408-DS`，点击打开底部面板。
- 底部面板只列已启用学科，选择后写 `active_deck_id` 并刷新统一仪表盘。
- 小屏必须允许标题换到下一行，但模式控件不能裁字或横向溢出。

## 3. 标签顺序设置

在“我的 > 学习”增加 `标签学习顺序` 入口。

新建 `app/tag-order.tsx`：

- 顶部选择学科。
- 展示该学科所有实际使用过的标签。
- 每行：序号、标签名、使用卡数、上移、下移。
- 只用 Ionicons `arrow-up` / `arrow-down`，不引入拖拽库。
- 调整后立即保存 `learning_tag_order`。
- 未出现在数组中的新标签，按卡片首次出现的稳定顺序追加，不能消失。
- 重置按钮恢复为“按卡片首次出现顺序”。

标签标准化只做首尾空格清理，不做同义词合并。题库质量规则仍要求复用已有标签。

## 4. 学习模式队列

在 `src/srs/learningQueue.ts` 新建纯函数：

```ts
buildLearningQueue(input: {
  cards: LearningQueueCard[];
  tagOrder: string[];
  newLimit: number;
  reviewLimit: number;
}): LearningQueueCard[];
```

`LearningQueueCard` 至少包含：

```ts
{
  card: Card;
  isNew: boolean;
  isDue: boolean;
  isUncertain: boolean;
  lastQuality: number | null;
}
```

规则：

1. 候选池包含当前学科的新卡、到期卡、最近自评为 `fuzzy/unknown` 的卡。
2. 分别执行 `newLimit` 和 `reviewLimit`，最终数量仍受两个上限约束。
3. 一张卡有多个标签时，只归入 `tagOrder` 中最靠前的匹配标签，避免会话重复。
4. 没有匹配标签的卡归入末尾的“其他”。
5. 标签顺序按用户配置；未配置标签按首次出现稳定追加。
6. 组内排序：
   - 未掌握优先；
   - `difficulty` 升序；
   - `sortOrder` 升序；
   - `id` 升序兜底。
7. 保留跨学科的确定性：当前模式只在当前学科内组卷。

不要按 `card.type` 分支。

## 5. 巩固模式队列

在 `src/srs/consolidationQueue.ts` 新建纯函数：

```ts
buildConsolidationQueue(input: {
  cards: ConsolidationQueueCard[];
  limit: number;
  recentCardIds: string[];
  random: () => number;
}): Card[];
```

规则：

1. 只接收当前学科已学习的卡。
2. 到期卡和最近 `fuzzy/unknown` 的卡进入优先池。
3. 优先池占最多 60% 名额，且随机打乱。
4. 剩余名额从其他已学卡中随机抽取，避免均匀重复。
5. 尽量排除 `recentCardIds` 中最近两轮出现过的卡；
   候选不足时再放回。
6. 最终整体再洗牌一次，但同一卡不能重复。
7. 使用可注入的 `random()`，测试时传固定序列，生产时才用 `Math.random()`。
8. 若没有已学习卡，返回空队列；首页提示“先学几张，再来巩固。”

“相对随机”不等于完全忽略 SRS：到期和薄弱卡必须先获得更高机会。

## 6. repository 组队入口

保留 `buildTodayQueue()` 作为底层兼容入口，新增：

```ts
buildSessionQueue(input: {
  mode: 'learning' | 'consolidate';
  deckId: string;
  recentCardIds?: string[];
  random?: () => number;
}): Promise<Card[]>
```

组件只能调用这个入口，不能自行拼 SQL。

所有查询必须：

- 限定 `deck_id = ?`；
- 限定学科已启用；
- 过滤未注册题型；
- 过滤未确认 AI 卡；
- 读取 `tags`、`difficulty`、`sort_order`、`high_quality_streak`、
  `last_quality`、`due_at`、`status`。

## 7. 周期复习日

新建 `src/srs/reviewCycle.ts`：

```ts
export type ReviewCycleStatus = {
  cycleDays: 3 | 4;
  completedStudyDays: number; // 今天之前、anchor 之后的不同学习日数
  shouldPrompt: boolean;
  isDueToday: boolean;
};

getReviewCycleStatus(now?: Date): Promise<ReviewCycleStatus>
completeReviewCycle(today?: string): Promise<void>
```

计数规则：

1. “学习日”是 `review_logs.day` 中存在至少一条记录的本地自然日。
2. 同一自然日学多轮只算 1 天。
3. `review_cycle_anchor_day` 是上一次完成周期复习的日期；
   为空时没有起始扣除日，统计全部历史学习日。
4. `completedStudyDays` 只统计 anchor 之后且早于今天的 `DISTINCT day`。
   这样第 3 个学习日刚结束的当天不会立刻弹提示，而是在下一个学习日弹出。
5. 默认周期 4 天：今天之前已有 3 个学习日时，在今天的首页提示复习。
6. 若用户在“我的”把周期改为 3 天：今天之前已有 2 个学习日时提示。
7. 用户在待提示状态连续多天没打开 App，提示继续保持，
   不叠加多个提醒。

不要用如下逻辑：

- 不能用 `new Date() % 4`；
- 不能从首次安装日期按普通日历每 4 天提醒；
- 不能在用户没有学习的空白日自动推进周期；
- 不能每答一张卡增加一次计数。
- 不能在第 3 个学习日刚完成的当天提前弹下一天的复习提示。

## 8. 复习日 UI

当 `reviewPrompt.shouldPrompt = true`：

- 首页顶部出现一条 44～64px 的横幅，使用 `warning` / `warningSoft` token。
- 文案：`复习日到了 · 用一组随机题检验最近所学。`
- 两个操作：
  - `开始巩固`：写 `home_mode = 'consolidate'`，调用 `buildSessionQueue`
    并进入学习页。
  - `稍后`：本次会话隐藏，今天内不重复弹；下次打开仍提示。
- 横幅不能替代原有“开始学习”按钮。
- 点击“开始巩固”后，巩固模式必须锁定当前学科；
  中途切换学科则重新组卷并确认是否结束当前会话。

`completeReviewCycle()` 的调用时机：

- 只在周期复习会话至少完成 1 张后调用；
- 写 `review_cycle_anchor_day = 今日本地日期`；
- 下一周期从该日之后重新统计。

普通学习和普通巩固不重置周期；只有从复习日横幅进入并完成的那一轮算周期复习。

会话需要携带：

```ts
source: 'mode' | 'review-cycle'
```

它不是题型字段，放 session store，不要写进 `cards.payload`。

## 9. 我的页设置

“我的 > 学习”新增：

- `复习周期`：3 天 / 4 天，默认 4 天。
- `标签学习顺序`：进入 `app/tag-order.tsx`。

选择器复用现有底部数字选择器样式，不新增弹窗组件。

## 10. 测试

新增：

- `__tests__/learning-queue.test.ts`
- `__tests__/consolidation-queue.test.ts`
- `__tests__/review-cycle.test.ts`

至少覆盖：

- 同标签卡连续出现，不同标签按人工顺序。
- 多标签卡不会重复。
- 新标签追加不会覆盖人工顺序。
- 学习模式同时包含新卡、到期卡、薄弱卡。
- 巩固模式不包含新卡。
- 巩固模式只取当前学科。
- 固定 `random()` 时结果稳定；同一会话无重复。
- 到期/薄弱卡进入优先池。
- 同日多轮学习只计 1 个学习日。
- 周期 4 天时，完成 3 个学习日后的下一个学习日提示。
- 周期 3 天时，完成 2 个学习日后的下一个学习日提示。
- 完成周期复习后，下一个周期从头计数。

## 不要做的事

- 不要复制 `StudySession` 为“学习页”和“巩固页”。
- 不要在 `study.tsx` 中写 `if (mode === 'learning')` 来渲染不同答题组件。
- 不要按题型改变组卷策略。
- 不要让巩固模式忽略 SRS 到期状态。
- 不要新增拖拽排序依赖。
- 不要引入账号、班级、同桌、排行榜或后端。

## 验收

- [ ] 首页左上角可滑动切换学习/巩固，模式重启后保留
- [ ] 首页可切换当前学科，统一进度随学科变化
- [ ] 学习模式按标签成组，标签顺序可人工调整
- [ ] 学习模式包含新卡、到期卡、薄弱卡
- [ ] 巩固模式仅使用当前学科已学习卡，顺序随机且无新卡
- [ ] 周期复习日按实际完成学习日推进，不按普通日历
- [ ] 周期 3 天 / 4 天设置生效
- [ ] 复习日横幅“稍后”不在当天反复弹
- [ ] 完成周期复习后计数重置
- [ ] 退出、切学科、重启 App 后没有重复卡或静默丢进度
- [ ] 390px 宽度下模式控件、学科选择、进度数字不重叠
- [ ] `npx tsc --noEmit`
- [ ] `npm test`

## 交付时告诉我

1. 学习模式如何分配多标签卡，贴出组队后的前 10 张顺序。
2. 巩固模式的随机与优先池权重，如何证明没有新卡混入。
3. 周期复习日的 SQL 和 anchor 更新时机。
4. 390px 首页截图，重点看模式滑块与学科选择器。

