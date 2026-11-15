# 阶段 14 · 统一进度、已掌握数量与遗忘曲线

> 前置：阶段 13 已完成，`high_quality_streak` 与 `isMastered()` 已通过测试。
> 本阶段只改统计与首页数据展示，不改学习/巩固的出队算法。

---

读 `AGENTS.md`、`spec/01-data-model.md`、
`src/db/statsRepository.ts`、`src/db/queueRepository.ts`、
`app/(tabs)/index.tsx`、`app/(tabs)/stats.tsx`。

## 目标

首页不再只显示“待复习 + 新卡”，而是显示一套统一的学习资产：

- 已学习：至少作答过一次的卡。
- 已掌握：满足阶段 13 的掌握规则。
- 待学习：仍是 `new` 的卡。
- 待复习：`due_at <= now` 且不是 `new` 的卡。

所有数字以**当前学科**为范围，并排除：

- 未注册题型；
- `source = 'ai' AND verified_at IS NULL`；
- 未启用学科。

“当前学科”由阶段 15 引入的 `active_deck_id` 决定。若本阶段单独执行，
可以先用第一个已启用学科作为临时默认；阶段 15 必须替换为真实选择器。

## 1. 统一进度 DTO

在 repository 增加：

```ts
export type DeckLearningProgress = {
  deckId: string;
  total: number;
  learned: number;
  mastered: number;
  newCards: number;
  due: number;
  learningPercent: number;
  masteryPercent: number;
};

getDeckLearningProgress(deckId: string): Promise<DeckLearningProgress>
```

计算规则：

- `total`：该学科所有可学习卡。
- `learned`：`status <> 'new'`，或已有任一作答流水。
- `mastered`：用阶段 13 的掌握条件逐卡判断。
- `newCards`：`status = 'new'`。
- `due`：已学习且 `due_at <= now`。
- `learningPercent = learned / total`，空学科为 0。
- `masteryPercent = mastered / total`，空学科为 0。

不要把掌握结果物化到新表；需要列表时用一条聚合查询或批量读取后内存过滤，
禁止 UI 内 N+1 查询。

## 2. 首页统一仪表盘

`getTodayStats()` 扩展为统一的扫描数据：

```ts
type TodayDashboard = {
  deckId: string;
  doneToday: number;
  targetToday: number;
  learned: number;
  mastered: number;
  newCards: number;
  due: number;
  total: number;
  reviewPrompt: {
    shouldPrompt: boolean;
    completedStudyDays: number;
    cycleDays: number;
  };
};
```

本阶段可以先返回 `reviewPrompt: { shouldPrompt: false, ... }`，
阶段 15 再接入周期复习日。

首页保持现有终端风格，但信息顺序改为：

1. 原有大进度环，表示今日完成 / 今日目标。
2. 下方一行紧凑数据：

```text
已学 42/168 · 已掌握 17
待学习 126 · 待复习 8
```

3. 一个细进度条或双段条：
   - 已掌握段：`success`
   - 已学习未掌握段：`warning`
   - 未学习段：`border`

要求：

- 数字用 `mono`，标签用 `micro`，不增加巨型统计卡。
- 所有容纳文字的行使用 `minHeight`。
- 小屏 390px 下不能换行挤压进度环。
- 首页所有统计都不再区分“学习词汇 / 复习词汇”，只区分学习资产状态。
- 模式切换只影响即将生成的队列，不改变这里的统一进度数字。

## 3. 统计页

概览行保留“连续天数 / 累计作答 / 正确率”，其下新增：

### 3.1 掌握概览

```text
已学习 42 / 168       已掌握 17
[====== 已掌握 ======][=== 学习中 ===][ 未学习 ]
```

右侧显示 `掌握率 10%`。
数据来自 `getDeckLearningProgress(activeDeckId)`。

### 3.2 复习压力

显示未来 `1 / 3 / 7 / 14` 天到期卡数量。
允许同一张卡只计入最早出现的桶，避免重复累加，因此：

- 明天 = `due <= tomorrow`
- 三天内 = `due <= +3d`
- 七天内 = `due <= +7d`

文案必须明确是“累计到期”，不要伪装成“每天新增”。

## 4. 遗忘曲线与保持率

新建纯函数 `src/srs/retention.ts`：

```ts
export type RetentionPoint = {
  dayOffset: number;
  predicted: number; // 0~1
};

export function estimateRetention(input: {
  now: Date;
  lastReviewedAt: string | null;
  dueAt: string;
  intervalDays: number;
  lastQuality: number | null;
}): number;

export function buildRetentionCurve(input: {
  now: Date;
  lastReviewedAt: string | null;
  dueAt: string;
  intervalDays: number;
  lastQuality: number | null;
  days?: number;
}): RetentionPoint[];
```

采用明确标注为“启发式预测”的指数衰减模型：

```text
elapsedDays = max(0, now - lastReviewedAt) / 1 day
targetRetention = 0.90
stabilityDays = max(1, intervalDays / -ln(targetRetention))
predicted = exp(-elapsedDays / stabilityDays)
```

补充规则：

- `lastReviewedAt` 为空：返回 `null`，UI 显示“尚未学习”。
- `intervalDays <= 0`：视为新卡，不画保持率。
- `lastQuality <= 2`：stability 再乘 `0.7`。
- `lastQuality === 3`：stability 再乘 `0.85`。
- 结果 clamp 到 `0.05..1`。
- 同一天曲线只取一个点，未来 14 天固定输出 15 个点。

**这是产品提示模型，不是科研结论。** UI 标题必须叫
`预计保持率`，不得写“真实遗忘率”或“记忆强度”。

## 5. 曲线组件

新建 `src/components/RetentionCurve.tsx`，只用已安装的 `react-native-svg`：

- 宽高由父容器测量，不引入图表库。
- 横轴 0～14 天，纵轴 50%～100%。
- 主线 `primary`，90% 目标线 `warning` 虚线。
- 当前日期点用 `primary` 实心小圆；今天之后曲线降低透明度。
- 下方只标 `今天`、`7天`、`14天`，不要塞 15 个标签。
- 曲线为空时显示 `学完一张卡后，这里会显示预计保持率。`

统计页曲线表示当前学科所有已学习卡的平均预计保持率：

- 对每张卡的 15 个点求均值；
- 无已学习卡时不画线；
- 旁边显示 `当前平均保持率 87%`。

这是展示层聚合，不要写入 SQLite。

## 6. repository 接口

新增：

```ts
getDeckLearningProgress(deckId: string): Promise<DeckLearningProgress>
getAllDeckLearningProgress(): Promise<DeckLearningProgress[]>
getRetentionStates(deckId: string): Promise<Array<{
  cardId: string;
  lastReviewedAt: string | null;
  dueAt: string;
  intervalDays: number;
  lastQuality: number | null;
}>>
```

禁止从组件里直接访问 SQLite。

## 7. 测试

新增：

- `__tests__/retention.test.ts`
- `__tests__/mastery-progress.test.ts`

至少覆盖：

- 新卡不产生保持率点。
- 到期日附近预计保持率接近 90%。
- q=2 的衰减速度快于 q=5。
- 结果不会超出 5%～100%。
- 已学习、待学习、已掌握互不重复计数。
- 关闭学科后不计入当前进度。
- 未确认 AI 卡不计入总卡数。

## 不要做的事

- 不要新增 `daily_stats` 表。
- 不要引入图表库。
- 不要声称该指数模型是经过用户数据校准的 FSRS。
- 不要让当前模式改变进度数字。
- 不要用满分 100 的“学习力”等复合评分代替可解释计数。

## 验收

- [ ] 首页同时显示已学习、已掌握、待学习、待复习
- [ ] 统计页能显示当前学科掌握率
- [ ] 14 天预计保持率曲线使用真实 `review_states`
- [ ] 新用户显示空状态，不显示虚假的 100%
- [ ] 三个指标之和关系可解释：`learned + newCards = total`
- [ ] `npx tsc --noEmit`
- [ ] `npm test`

## 交付时告诉我

1. 掌握判定的 SQL 或内存聚合方式，是否有 N+1。
2. 保持率公式在到期日的实际数值。
3. 首页新信息的实机截图或 390px 布局验证结果。

