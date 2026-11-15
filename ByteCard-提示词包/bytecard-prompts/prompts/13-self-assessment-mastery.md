# 阶段 13 · 答后自评与掌握判定

> 前置：当前仓库的 v1.1.0 已通过阶段 00～12 验收。
> 本阶段先建立“答对不等于掌握”的数据契约；不要同时修改首页布局或队列模式。

---

读 `AGENTS.md`、`spec/01-data-model.md`、`src/cards/registry.ts`、
`src/store/sessionStore.ts`、`src/components/StudySession.tsx`。

## 目标

用户答对后仍需主动选择：

- `掌握`：答对了，也能稳定解释或应用。
- `模糊`：答对了，但判断不完全有把握。
- `不会`：答案碰巧选对，但目前不会。

这三个状态只影响记忆质量和掌握状态，**不改变答案是否正确**。
答对后点“不会”仍计入正确率，不得进入“错题本”。

## 1. 数据迁移

把 `SCHEMA_VERSION` 从 3 升到 4，仅允许加列，不改名、不删列、不碰
`review_logs` / `review_states` 的任何既有行。

在现有 `migrate.ts` 中增加独立的 `if (userVersion < 4)` 迁移：

```sql
ALTER TABLE review_states
ADD COLUMN high_quality_streak INTEGER NOT NULL DEFAULT 0;

ALTER TABLE review_logs
ADD COLUMN self_rating TEXT;
```

要求：

1. 先查 `PRAGMA table_info(...)`，列已存在时跳过对应 `ALTER TABLE`。
2. 整个迁移在事务中执行。
3. 迁移前后记录并验证 `cards`、`review_states`、`review_logs` 行数不变。
4. `PRAGMA user_version = 4` 最后写入。

`self_rating` 只接受应用层定义的：

```ts
type SelfRating = 'know' | 'fuzzy' | 'unknown';
```

不要在 SQLite 中新增 CHECK；旧版本兼容优先。

## 2. 纯函数：把自评映射为 quality

在 `src/srs/selfAssessment.ts` 新建纯函数：

```ts
export type SelfRating = 'know' | 'fuzzy' | 'unknown';

export function applySelfRating(input: {
  isCorrect: boolean;
  baseQuality: number;
  rating: SelfRating | null;
}): number;

export function updateHighQualityStreak(input: {
  previous: number;
  quality: number;
}): number;
```

映射规则：

| 作答结果 | 自评 | quality | 说明 |
| --- | --- | --- | --- |
| 错误或部分正确 | 无 | `baseQuality` | 保留各题型 `grade()` 的结果；完全错误通常为 0，部分正确/近似填空可能为 3 |
| 正确 | `know` | `baseQuality` | 15 秒内为 5，否则为 4 |
| 正确 | `fuzzy` | `3` | 不判错，但不能计入连续高质量 |
| 正确 | `unknown` | `2` | 答对但不会；SM-2 按 lapsed 处理 |

`updateHighQualityStreak`：

- `quality >= 4`：`previous + 1`
- `quality < 4`：`0`

不要修改各题型自己的 `grade()`。自评是作答结果提交前的统一层，
不是第五种题型专属逻辑。

## 3. 会话流程：先判分，再自评，最后落库

当前 `sessionStore.submit()` 会立即写数据库。改成两段式：

```text
grade
  ├─ 错误：立即 submitAnswer，正常显示解析
  └─ 正确：
       先显示答案和解析
       等待用户选择“掌握 / 模糊 / 不会”
       选择后才调用 submitAnswer
```

要求：

1. 可以抽出同步的 `prepareSubmission(card, raw)` 计算 `GradeResult`。
2. 只有当次提交已经最终确定后才允许进入下一张。
3. 用户在选择自评前尝试退出时，复用现有退出确认逻辑；
   不得出现“界面已显示完成，但数据库没有记录”的静默丢失。
4. 错误题的流程和落库时机保持现状，不额外显示自评。
5. 所有题型（单选、多选、填空、判断）都使用同一套答后自评 UI。
6. 未知题型仍走 `UnsupportedCard`，不参与自评。

`submitAnswer()` 入参新增可选：

```ts
selfRating?: SelfRating;
```

事务中：

1. 根据 `quality` 更新 `review_states`。
2. 用 `updateHighQualityStreak()` 更新 `high_quality_streak`。
3. 在同一事务插入 `review_logs`，保存 `self_rating`。
4. 返回下一次到期时间、interval、quality。

## 4. 答后面板 UI

在 `AnswerPanel` 的解析区域上方增加一行自评：

```text
这题掌握了吗？
[ 不会 ]  [ 模糊 ]  [ 掌握 ]
```

视觉要求：

- 三个按钮等宽，`minHeight: 44`，禁止 `height`。
- 默认态：`surface` + `border` + `textDim`。
- 选中态：`primarySoft` + `primary` 描边 + `text`。
- “不会”不使用红色，避免把“诚实自评”表现成系统报错；可使用 `warningSoft`
  或 `surfaceHigh`，但颜色必须来自 `tokens.ts`。
- 使用 Ionicons：`help-circle-outline` / `ellipse-outline` / `checkmark-circle-outline`。
- 文字全部进入 `src/i18n/zh.ts`。
- 未选择前禁用“下一张”，按钮下方显示 `先选择掌握程度`。
- 选择后立即落库并解除“下一张”禁用。

不要把自评做成弹窗；它属于解析的一部分，不能遮挡知识内容。

## 5. 错题本语义

“答对但点不会”不得出现在错题本。

修改 `getWrongCards()` / `getWrongCard()`：

- 错题本只保留实际答错过的卡：存在 `review_logs.is_correct = 0`。
- `lapses` 仍保留 SM-2 语义，不能为了错题本而改算法。
- 新增 `getUncertainCards(deckId?)`，返回：
  - 最近一次自评为 `unknown` 或 `fuzzy` 的卡；
  - 且当前未被实际答错、未标记删除。
- 本阶段可以先只提供 repository 接口与测试，不新增完整页面；
  阶段 15 会把它用于学习模式。

## 6. 掌握状态

在 `src/srs/mastery.ts` 新建纯函数：

```ts
export function isMastered(input: {
  highQualityStreak: number;
  intervalDays: number;
  lastQuality: number | null;
}): boolean;
```

判定必须同时满足：

1. `highQualityStreak >= 2`
2. `intervalDays >= 21`
3. `lastQuality !== null && lastQuality >= 4`

“不会”和“模糊”都会重置 `highQualityStreak`，因此不会误算为已掌握。

`review_states.status` 仍是 SM-2 的 `new | learning | review | lapsed`，
不要塞入 `mastered`。掌握是派生状态，不是调度状态。

## 7. 测试

新增或修改：

- `__tests__/selfAssessment.test.ts`
- `__tests__/mastery.test.ts`
- `__tests__/repository.test.ts`（若现有测试结构允许）

至少覆盖：

- 答对 + `know`，quality 为 5 或 4，`is_correct = 1`
- 答对 + `fuzzy`，quality 为 3，`is_correct = 1`
- 答对 + `unknown`，quality 为 2，`is_correct = 1`
- 完全答错 quality 0、部分正确/近似填空保留原 quality，且 `is_correct = 0`
- `unknown` 后 `high_quality_streak = 0`
- 连续两次 q>=4 但 interval 仍小于 21 时不掌握
- interval >= 21 且连续两次 q>=4 时掌握
- 答对但点不会的卡不出现在错题本
- 迁移后旧数据行数不减少，旧 quality / due_at 不变

## 不要做的事

- 不要把“不会”直接改写成 `is_correct = 0`。
- 不要新增集中式 `grading.ts`。
- 不要在 `StudySession.tsx` 里按 `card.type` 分支。
- 不要把自评值塞进 `cards.payload`。
- 不要一次重构整个学习页，只改提交时序和答案解析区。

## 验收

- [ ] 四种题型答对后都能选择三档自评
- [ ] “不会”仍在正确率中计为答对
- [ ] “不会”后下一次复习时间按 q=2 安排为次日
- [ ] 自评前不能滑到下一张，也不能静默丢记录
- [ ] 旧数据库升级后历史进度、错题、打卡记录完整
- [ ] 错题本只含实际答错的题
- [ ] `npx tsc --noEmit`
- [ ] `npm test`

## 交付时告诉我

1. 两段式提交的状态机，以及中途退出的处理方式。
2. 迁移前后三张表各自的行数。
3. 你如何证明“答对但不会”没有污染错题本。

