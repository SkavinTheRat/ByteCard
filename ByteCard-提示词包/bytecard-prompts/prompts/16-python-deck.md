# 阶段 16 · Python 学科包（lecture01–07 → 题库）

> 前置：阶段 8（离线题库生产线）已跑通，`tools/gen-cards/` 下的
> generate / validate / merge 可用。本阶段**只产出 JSON 与 syllabus，不改 App 代码**。
> 内容来源：哈工大《程序设计与算法》课件 `D:\杂项\lecture01.pdf ~ lecture07.pdf`。
>
> **已确认的决策（2026-11-16）**：拆 4 包；首版题量 200~300 张，**求全、求细、求有深度**；
> L07 出 Python 视角的复杂度卡；CPython 内容允许超出课件。

---

## 一、先建参考资料（不进 App 包）

PDF 里的中文必须用 UTF-8 提取，否则乱码：

```bash
cd /d/杂项
for i in 01 02 03 04 05 06 07; do
  pdftotext -enc UTF-8 lecture$i.pdf /d/ByteZhan/tools/gen-cards/python-refs/lecture$i.txt
done
```

`tools/gen-cards/python-refs/` 是**开发期参考资料**：只用于写 syllabus 和出题时核对，
不进 `assets/`，App 运行时不得引用（AGENTS.md 第 9 节）。

各讲实际内容（已从 PDF 提取确认）：

| 讲 | 内容 | 去向 |
| --- | --- | --- |
| L01 | 计算思维、程序设计概述、Python 语言简介、开发环境 | py-basic |
| L02 | Vibe Coding 入门（2~3 张概念卡）、Python 基础语法、流程控制 | py-basic |
| L03 | 数据类型：基本类型 + 容器类型 | py-basic + py-builtins |
| L04 | 函数（声明/参数/返回值/作用域）、递归、lambda、异常处理 | py-advanced |
| L05 | 输入输出、文件 I/O、标准流、对象序列化、字符集 | py-advanced |
| L06 | OOP（封装/继承/多态）、`__init__`/`__new__`/`__del__`、模块化 | py-advanced |
| L07 | 数据结构、算法、复杂度渐近分析 | **Python 视角复杂度卡**（见下） |

**L07 不照搬进 `ds` 包，而是出 Python 视角的复杂度卡**，进 py-advanced 与
py-internals：渐近分析与大 O（py-advanced）、`timeit` 实测（py-advanced）、
list/dict/set 各操作的实际复杂度及其底层原因（py-internals）。
与 `ds` 包的重复靠 validate 的相似度检查兜底。

**CPython 底层内容（帧对象、字节码、GIL、垃圾回收、内存管理）在课件里几乎不涉及**
（仅 L06 提到一次引用计数）。py-internals 包依据权威资料
（CPython 源码、《CPython Internals》、官方文档）出题，以 **CPython 3.12+** 为准，
在 REVIEW.md 里标记为「课件外补充」，抽查比例 ≥ 30%。

---

## 二、新增 4 个学科包

仿照 `llm-basic` / `llm-advanced` 的拆法，**从上至下由基础到进阶**，
加进 `assets/data/decks.json` 的 `decks` 数组末尾（`version` +1）：

| id | name | code | description | accent（取自 tokens 调色板） | sortOrder |
| --- | --- | --- | --- | --- | --- |
| `py-basic` | Python 基础 | PY-BASE | 语法、流程控制、数据类型与容器 | `#34D399` | 11 |
| `py-advanced` | Python 进阶 | PY-PRO | 函数、文件 I/O、OOP、模块与复杂度 | `#22D3EE` | 12 |
| `py-builtins` | Python 内置方法 | PY-BUILTIN | 内置函数与 str/list/dict/set 常用方法 | `#FBBF24` | 13 |
| `py-internals` | CPython 底层 | PY-CORE | 对象模型、引用计数、帧对象、字节码与 GIL | `#A78BFA` | 14 |

`accent` 只能复用 `src/theme/tokens.ts` 调色板里已有的色值，不许新造颜色。
卡片 JSON 放 `assets/data/cards/py-basic.json` 等 4 个文件，
卡片 id 用 `py-basic-001` 风格顺排，`sortOrder` 按基础→进阶。

---

## 三、扩 `tools/gen-cards/syllabus.json`（求全求细求有深度）

在 `decks` 里新增上述 4 个键。粒度比阶段 8 更细：「一个知识点 = 1~3 张卡」，
**topic 拆到课件小节级别，points 覆盖每个小节的全部要点**，不只做高频考点。
首版 `target` 总量 **220~280 张**，分包配额：

| 包 | topics | target | 难度 |
| --- | --- | --- | --- |
| py-basic | 16~18 | 60~75 | 以 `[1,2]` 为主 |
| py-advanced | 16~18 | 60~75 | `[1,2,3]` |
| py-builtins | 10~12 | 40~50 | `[1,2]` |
| py-internals | 12~14 | 45~60 | 以 `[2,3]` 为主 |

topic 参考（**不完备**，以 python-refs/ 提取文本为准逐小节核对补充）：

- **py-basic**：计算思维与程序设计概念、Python 语言特性、解释器与环境、
  变量与命名规则、数字类型与运算、字符串基础、布尔与 None、类型转换、
  列表、元组、字典、集合、切片与索引、推导式、if 分支、while/for 循环、
  break/continue/else、输入输出与格式化、注释与缩进规则、Vibe Coding 概念（2~3 张）。
- **py-advanced**：函数声明与调用、参数传递语义、默认参数与可变默认参数陷阱、
  `*args/**kwargs`、多返回值、LEGB 作用域、闭包、递归与栈深、
  lambda 与高阶函数、try/except/else/finally、自定义异常与异常链、
  文件读写与 with、路径与文件对象、json/pickle 序列化、字符集与编解码、
  类与实例、`__init__`/`__new__`/`__del__`、封装与名称改写、继承与 MRO、
  多态与鸭子类型、模块与包、`__name__` 与入口、大 O 与渐近分析、`timeit` 实测。
- **py-builtins**：`len/range/enumerate/zip`、`map/filter/sorted/reversed`、
  `min/max/sum/any/all`、`abs/round/divmod/pow`、`str` 方法全集
  （split/rsplit/join/strip/replace/find/format/f-string/大小写/判断类方法）、
  `list` 方法（append/extend/insert/pop/remove/sort/reverse/copy）、
  `dict` 方法（get/keys/values/items/setdefault/update/pop）、
  `set` 运算与去重、类型转换函数（int/float/str/list/dict/set/tuple）、
  `isinstance/type/id/hash`、`open` 与文件对象方法、`print` 的 sep/end/file 参数。
- **py-internals**：PyObject 头部与类型对象、引用计数与 `sys.getrefcount`、
  可变/不可变语义、小整数缓存与字符串驻留、帧对象属性
  （`f_code`/`f_globals`/`f_locals`/`f_lineno`/`f_lasti`/`f_back`）、
  字节码与 `dis` 模块、LOAD_NAME/LOAD_FAST/LOAD_GLOBAL 的差异、
  GIL 的作用与影响（3.12+ 的 per-interpreter GIL 只需概念级）、
  分代垃圾回收与循环引用、list 的扩容策略与 append 均摊 O(1)、
  dict 的开放寻址与查找 O(1)、set/dict 操作复杂度表、内存池（pymalloc）概念。

出题要求：

- `points` 必须可单独成题；代码类 topic 在 `types` 里允许 `fill`
  （代码填空用现有 `fill` 题型，**不许为本阶段新造题型**）。
- 每题涉及代码的，题干/解析里的代码段 ≤ 8 行（手机一屏能看完）。
- **深度要求**：py-internals 不允许停在「GIL 是全局锁」这种一句话概念，
  至少要能出「为什么 `f_locals` 在函数内不实时同步」「`list.append` 为什么是
  均摊 O(1)」这种带机制的题目；解析里给出机制，不只给结论。

---

## 四、生成、校验、合并

完全复用阶段 8 的流水线，逐包跑：

```bash
node tools/gen-cards/generate.mjs --deck py-basic
node tools/gen-cards/validate.mjs --deck py-basic
node tools/gen-cards/merge.mjs   --deck py-basic
# 其余三包同理
```

- 每包生成后先人工抽查 10 张再合并；py-internals 抽查 ≥ 30%，重点核对：
  帧对象字段含义、GIL 表述是否与 CPython 3.12+ 一致、引用计数与驻留示例。
  抽查记录写进 `tools/gen-cards/REVIEW.md`。
- py-advanced 的复杂度卡与 `ds` 包用 validate 的相似度检查防重复。
- 量大了之后**分批生成**（每批 ≤ 20 张），别一次让模型吐一整包——后半段质量会跌。
- `assets/data/topics.json` 用现有 build-topics 脚本重新生成轻量版。
- 合并完成后 `decks.json` 的 `version` 再 +1（内容变更）。

---

## 五、验收

1. `node tools/gen-cards/validate.mjs` 对 4 个包全绿（结构/去重/废选项/难度分布）。
2. App 内「我的 → 学习内容」出现 4 个 Python 包，顺序在 agent-advanced 之后。
3. 启用 py-basic 后，次日队列能刷出 Python 卡；标签学习顺序页能列出 Python 标签。
4. `npx tsc --noEmit` 零错误（本阶段不该动任何 `.ts/.tsx`，动了就说明做错了）。

先不要写代码。用 10 行以内列出你打算改哪些文件、每个文件做什么，等我确认。
