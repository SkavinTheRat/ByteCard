# 阶段 22 · 哈工大《程序设计与算法》Lecture 08–09 题库扩充

> 前置：阶段 16、阶段 21；使用 `tools/gen-cards/` 现有生产线。
> 原始课件已保存到 `references/lecture08.pdf` 与 `references/lecture09.pdf`，仅供离线生产，
> **不进 App 包、不被运行时 require**。逐页核对索引见 `references/lecture08-09-page-map.md`。

## 一、内容归属与去重决策

L08/L09 都是数据结构内容。初版曾扩充现有 `ds`；现按用户要求拆为独立 `ds-l08-l09` 学科包，卡片 id 保持不变，不重复保存相同内容，并保留旧复习记录与收藏。

- 每张新增卡 tags 加入 `课程:L08` 或 `课程:L09`，再加 1~2 个知识标签。
- 卡片 id 使用 `ds-l08-001`、`ds-l09-001`，`sortOrder` 按课件顺序。
- 内容放 `assets/data/cards/ds-l08-l09-lecture08.json`、`ds-l08-l09-lecture09.json`，按现有 merge/publish 流程合并。
- `assets/data/decks.json` 顶层 `version` +1；题库更新只允许 UPSERT，禁止 `INSERT OR REPLACE`。
- 不因“新课程”清空用户进度，不删除旧卡；确需下架只能走 `removed` 墓碑。
- 与已有 ds/py-* 卡重复时，优先改写为不同认知层级或合并知识点，不能换几个数字重复出题。
- 独立包复用数据结构 `accent` 与树形封面，选择时只显示这一组课程，便于集中复习。

## 二、PDF 校验是硬要求

先用 UTF-8 提取文本：

```bash
pdftotext -enc UTF-8 -layout references/lecture08.pdf tools/gen-cards/python-refs/lecture08.txt
pdftotext -enc UTF-8 -layout references/lecture09.pdf tools/gen-cards/python-refs/lecture09.txt
```

**已发现这两份 PDF 的大量公式、变量、复杂度及代码是嵌入图片，纯文本提取会丢字符。**
所以：

- 不得根据残缺的 `O()`、`if then return` 或空白下标猜题。
- 每个公式、代码、树/图遍历示例、Dijkstra/Floyd 表格必须回看对应 PDF 页。
- 无法辨认的页先标记人工复核，不许编造；复核记录写 `tools/gen-cards/REVIEW.md`。
- 题干自包含，不能写“如上图”“根据本页”而不给完整数据。
- 数学式统一纯文本可显示格式，如 `O(n log n)`、`2^(h+1)-1`、`dist[v]`；不要依赖未接入的 LaTeX 渲染。
- 代码字符串保留换行与 4 空格缩进，适配阶段 21 的 IDE 组件。

## 三、L08 覆盖清单（目标 70 张）

| 模块 | 必含内容 | 建议卡数 |
| --- | --- | --- |
| 线性表与 ADT | 有序有限集合、索引/长度/空表、is_empty/size/get/indexOf/insert/removeAt/output | 6 |
| 数组与动态数组 | 随机访问寻址、连续内存、扩容三步骤、Python list 动态数组 | 8 |
| list 操作与复杂度 | 线性查找、头中尾插删、pop/del/remove、in/count/比较/拼接/extend/reverse/sort | 12 |
| 冒泡/选择/归并 | 单趟过程、完整代码、最好最坏、比较/交换次数、空间、稳定性、归并递归与合并 | 18 |
| 链表 | ListNode/LinkedList、创建、引用变化、插入删除、与数组取舍、各位置复杂度 | 12 |
| 栈与表达式 | ADT、push/pop/peek、前后中缀、优先级/括号/左结合、中缀转后缀 | 8 |
| 队列与 deque | 队头队尾、循环数组、链式实现、双端队列、collections.deque 方法及复杂度 | 6 |

不要把“deque 基于链表实现”简化成“所有操作都 O(1)”：按课件区分两端与中间索引操作。
list 各操作复杂度要区分摊还与最坏情况；若课件没讲摊还，可作为明确标注的补充卡，不冒充课件原话。

## 四、L09 覆盖清单（目标 120 张）

| 模块 | 必含内容 | 建议卡数 |
| --- | --- | --- |
| 树基础 | 递归定义、根/叶/度/兄弟/路径/层数/高度、有序无序、ADT、应用 | 12 |
| 树的存储 | 嵌套列表、节点引用、parent 取舍、文件系统/HTML/博弈树与 α-β 直觉 | 8 |
| 二叉树 | 左右有序、五种形态、边数/节点数/高度性质、满与完全、编号公式、顺序/链式存储 | 16 |
| 表达式树与遍历 | 前中后层序、递归边界、复杂度、后缀建树、表达式求值、复制/释放、序列还原 | 20 |
| 查找与 BST | 顺序/二分/ASL、判定树、BST 查找插入、三种删除、后继、退化和平衡意义 | 18 |
| 图基础与存储 | 有向/无向/带权、邻接/路径/回路/连通/强连通/度、矩阵/边集/邻接表及 Python 实现 | 14 |
| DFS/BFS | 栈 vs 队列、访问标记、非连通图、顺序、复杂度、典型应用 | 10 |
| 最短路径 | 多段图 DP、松弛、Dijkstra 正确性/非负权/堆优化、Floyd 中间点/循环顺序/路径还原/负环 | 18 |
| 算法选择 | BFS/Dijkstra/Bellman-Ford/Floyd 场景，DP 与分治的重叠子问题对比 | 4 |

课件第 78 页练习要转成可独立作答的卡或综合题；第 77 页“关键对比”至少覆盖每个常见错误。
不能只做定义记忆，遍历还原、BST 删除、最短路执行过程和复杂度推理必须占足够比例。

## 五、题型与质量标准

- 两讲合计目标 190 张；建议 single 55%、multi 15%、fill 15%、judge 15%，允许为内容质量微调。
- 难度约 1:2:3 = 3:4:3；算法执行与公式推导不能全塞成难度 1。
- 多选正确项 2~3 个，选项顺序仍由现有机制处理；填空 accept 覆盖 `O(logn)`/`O(log n)` 等等价写法。
- 解析 80~150 字：结论、推导/反例、易错点；不要只重复答案。
- 干扰项来自真实混淆：树高 vs 节点数、满 vs 完全、栈 vs 队列、DFS vs BFS、Dijkstra vs Floyd。
- 图题必须用文本完整给出顶点、边、权值和起点；必要时用对齐的 ASCII 图，但代码区仍保真。
- 复用既有标签规范，额外 `课程:L08/L09` 不参与用户手动标签排序时也不得造成空分组。

## 六、生产与验收

1. 先扩 `tools/gen-cards/syllabus.json`，逐小节建立 topic/points/target，不直接一口气生成 JSON。
2. 跑现有 validate：结构、id、答案索引、重复、废选项、难度、标签、代码换行、解析长度全部通过。
3. 人工抽查至少 L08 20 张、L09 30 张；所有公式/代码卡 100% 对照 PDF，记录页码和结果。
4. 检查重复率，尤其现有 ds 的线性表、树、图、排序题；重复卡不为了凑数保留。
5. merge/publish 后确认 decks version 增加、旧卡 id 与复习外键稳定、无 INSERT OR REPLACE。
6. `npx tsc --noEmit`、`npm test`、`npm run cards:validate` 全绿；在 App 内实际刷到两讲各至少 5 张卡。
7. 杀进程重开并模拟一次题库更新，旧复习进度/日志/标记全部保留。

先不要写代码或批量出题。先用 10 行以内给出 syllabus 分包、去重和 PDF 人工复核计划，等我确认。
