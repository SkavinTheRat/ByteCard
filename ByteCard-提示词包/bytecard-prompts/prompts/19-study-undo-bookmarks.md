# 阶段 19 · 学习页回滚与标记（含“我的 → 标记”明细）

> 前置：阶段 18。参考 `design/renders/01-study-dark.png` 和
> `design/renders/05-bookmarks.png`。本阶段要完整实现功能，禁止只有图标没有逻辑。

## 一、已确定的交互语义

### 回滚

“回滚”指 **在当前学习会话内返回上一题查看**，不是删除学习历史。

- 可回看本题之前的已答题，恢复当时的题干、选项顺序、用户答案、正误、解析和自评。
- 历史题默认只读，不重复提交、不重复增加完成数、不改写 SRS。
- 再点“下一题”沿历史前进，回到最远进度后继续正常学习。
- **绝不为了回滚删除 `review_logs`、重置 `review_states` 或重放整个队列。**
- 首题、提交中、切题动画中禁用回滚；等待首次自评时也禁用，避免未落库状态分叉。
- 回看时显示简短状态“回看上一题 · 记录已保留”，不要弹阻断式对话框。

这样处理是有意的安全取舍：保留真实学习轨迹，避免误触回滚破坏复习算法。
若以后要“撤销最近一次作答并恢复 SRS”，必须另开阶段设计事务、并发和审计，不在本阶段偷做。

### 标记

- 右上书签图标切换当前卡标记状态，立即给出图标/触感反馈。
- 标记是收藏，不是“学会了”，不影响 enabled、掌握度、每日队列和 SRS。
- 杀进程重开后仍存在；取消标记不删除卡片及任何复习记录。
- “我的”提供可点击的标记入口和具体卡片列表，而不是只有一个数字。

## 二、会话内回滚实现

先阅读 `src/store/sessionStore.ts`、`StudySession.tsx`、`StudyHeader.tsx` 与
`useSingleOptionOrder`。选项显示顺序必须能按 card id 恢复，不能回看后重新随机。

建议会话状态增加：

```ts
type CardSessionView = {
  cardId: string;
  draft: unknown;
  draftText: string;
  phase: 'answering' | 'revealed';
  result: GradeResult | null;
  selfRating: SelfRating | null;
  pendingElapsedMs: number;
  pendingAnswerRaw: string;
  optionOrder?: number[];
};
```

- 用 `Map<cardId, CardSessionView>` 或等价结构保存本轮视图；另存最远到达下标。
- 不写完整 Card 副本，queue 仍是卡片真相来源。
- 回滚/前进只恢复视图，不调用 `submit()`、`flushSelfRating()` 或 `next()` 的落库分支。
- 历史页所有作答控件禁用，并隐藏“重新提交”按钮；保留下一题用于返回。
- 新会话 `start()`、结束 `end()` 时清理历史；不得泄漏到另一学科或另一轮。
- 内存快照即可，本阶段不把 UI 历史塞 SQLite。

优先补纯函数测试：连续回滚到首题、逐题前进、回到最远题后继续作答、完成数不变、
新会话清空历史。不得删除或放宽已有 session 测试来迁就实现。

## 三、标记持久化

采用独立表，避免把不断增长的 id 数组塞 settings：

```sql
CREATE TABLE IF NOT EXISTS card_bookmarks (
  card_id TEXT PRIMARY KEY REFERENCES cards(id) ON DELETE CASCADE,
  created_at TEXT NOT NULL
);
```

- `SCHEMA_VERSION` 加 1；新增独立 `if (userVersion < N)`、事务、幂等迁移。
- 迁移只新增此表和必要索引，**绝不触碰 review_states / review_logs**。
- SQL 只在 `src/db/`。repository 提供：
  - `isCardBookmarked(cardId)` 或批量 `listBookmarkedCardIds(cardIds)`；
  - `setCardBookmarked(cardId, marked)`，UPSERT/DELETE 幂等；
  - `listBookmarkedCards()`，联表读取卡片和学科，按标记时间倒序。
- 标记切换失败要回滚乐观 UI 并 `showToast`；不能静默失败。
- 卡片被题库墓碑合法删除时，其收藏可随外键删除；不得用 `INSERT OR REPLACE` 更新题库。

## 四、“我的 → 标记”明细

新增 `app/bookmarks.tsx`，从“我的”进入。主页面最终布局在阶段 20 调整，本阶段先把入口接通。

列表项只显示：学科小色点/图标、题干（最多 2 行）、标记时间；点击展开详情或进入详情页。

详情必须能看：

- 题干、保留缩进的代码（复用 `CodeView`）、正确答案、离线解析、标签；
- 用户当时的答案若 repository 能可靠取得则显示，否则不伪造；
- 取消标记按钮；未知题型用 `UnsupportedCard` 风格降级，不白屏。

空态只说一句“标记的题会放在这里”，配返回/去学习动作。无需搜索、文件夹、云同步和社交分享。

## 五、顶栏视觉与可访问性

- 右侧顺序：小型“左向弯箭头”`UndoPreviousIcon`、`star-outline/star`；视觉尺寸约 17~18dp。回退图标按新参考图二绘制：箭头朝左、右侧为开放弯钩，不沿用上一版的环形撤销箭头。可用已有 `react-native-svg` 自绘，不新增图标依赖。
- 星标就是“标记”，不另加一个书签图标；已标记使用当前暖色主题主色，未标记使用 textDim。
- 回滚禁用态不仅降透明度，还设置 `accessibilityState={{ disabled: true }}`。
- 图标线宽、尺寸一致，视觉尺寸约 21~22dp，命中区域 ≥44dp。
- 文案如“回滚上一题”“标记此题”“取消标记”“回看记录已保留”全部进 `zh.ts`。

## 六、交付拆分与验收

若总改动将超过 6 个文件，先分两步：A. 迁移 + repository + session 纯逻辑；
B. 顶栏 + 标记页 + “我的”入口。每一步都保持 App 可运行，不留 TODO。

验收：

1. 连答 3 题后逐题回滚到首题，答案与选项顺序完全恢复，再逐题前进；完成数和数据库日志不重复。
2. 标记当前题 → 杀进程 → “我的 → 标记”能看到完整题干、答案、解析和格式化代码；取消后消失。
3. 普通卡、AI 已审核卡、带代码卡、未知类型卡均不崩；未审核 AI 卡不会因标记进入每日队列。
4. 旧数据库升级后复习进度、日志、设置逐项一致；重复执行迁移不报错。
5. `npx tsc --noEmit`、`npm test` 全绿，1.3x 字体下顶栏不挤压计数和图标。

先不要写代码。用 10 行以内列出 A/B 两步文件计划、回滚的数据安全边界，等我确认。
