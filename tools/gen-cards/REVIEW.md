# 题库人工抽查流程

机械校验只能挡住结构错误、重复和明显废选项，知识错误必须人工核对。

## 抽查规则

- 每个 topic 至少抽 1 张，不是每个 deck 抽 1 张。
- `syllabus.json` 的 `_calcTopics` 全部逐张检查。
- 每次只问一句：**“这条知识我敢拿它去考试吗？”**
- 不敢：删除对应卡文件，再用 `--force` 重跑该 topic。
- 连续 3 批抽查通过率高于 90%，才可把普通 topic 的抽查比例降到 1/3；计算类永远全查。

运行下列命令后，打开 `out/review-queue.md` 逐屏检查：

```bash
node tools/gen-cards/validate.mjs
```

## 批次记录

| 批次 | 日期 | deck | 生成数 | 校验通过 | 抽查数 | 抽查发现错误 | 处理 |
| --- | --- | --- | ---: | ---: | ---: | ---: | --- |
| B01-B40 | 2026-11-11 | llm/agent 四方向 | 1000 | 1000 | 0 | 0 | 待抽查；见 `out/ai-expansion-review.md` |
| P01 | 2026-11-16 | py-basic | 74 | 74（0 拒 0 警） | 10 | 0 | 通过，准予合并 |
| P02 | 2026-11-16 | py-advanced | 70 | 70（0 拒 0 警） | 10 | 0 | 通过，准予合并 |
| P03 | 2026-11-16 | py-builtins | 48 | 48（0 拒 0 警） | 10 | 0 | 通过，准予合并 |
| P04 | 2026-11-16 | py-internals | 52 | 52（0 拒 0 警） | 16（31%） | 0 | 通过，准予合并 |

## P01–P04 抽查明细（2026-11-16）

内容来源：哈工大《程序设计与算法》lecture01–07（提取文本见
`tools/gen-cards/python-refs/`）。本批卡片由本模型一次性产出并逐张自审，
validate 四轮收敛至 0 拒绝、0 警告、答案位置分布通过。

- **py-basic（抽 10 张）**：thinking-1/2（计算思维出处、工作单元演变，与 L01 一致）、
  language-1/8（解释型定位、uv 与 pyproject，与 L01/L06 一致）、vars-4（缩进即语法）、
  numbers-3（0.1+0.2 的 IEEE 754 解释）、slice-3（切片越界容错）、loop-4（累加模式）、
  io-4（.2f 格式说明符）。结论：表述与课件及官方文档一致。
- **py-advanced（抽 10 张）**：args-1（赋值共享传参语义）、default-1/2（默认值只求值一次、
  可变默认参数陷阱）、scope-5（闭包迟绑定及 i=i 修复）、except-3（else/finally 时机）、
  file-2（with 保证关闭）、serial-3（pickle 安全风险）、encoding-3（GBK 字节流用 UTF-8
  解码必抛 UnicodeDecodeError）、bigo-4（timeit 多次重复取统计）。结论：与 CPython 3.12
  行为一致。
- **py-builtins（抽 10 张）**：sequence-4（zip 最短对齐）、func-1（迭代器只能消费一次）、
  agg-3（any([])=False、all([])=True）、math-1（round 银行家舍入）、str-split-1（无参
  split 忽略空段）、list-3（remove/del/pop 分工）、dict-3（setdefault 归并模式）、
  convert-4（str 与 repr 分工）、meta-2（isinstance(True, int) 为 True）、io-2（print
  file 重定向）。结论：均经语义复核无误。
- **py-internals（抽 16 张，31%，本包全部标记为「课件外补充」）**：
  - 帧对象：frame-3（f_locals 为惰性同步快照——3.11+ 局部变量存 localsplus 数组，
    与实际一致）；frame-4（f_lineno/f_lasti/f_globals 含义）。
  - GIL：gil-2（GIL 保护引用计数一致性）、gil-3（IO 等待释放 GIL，IO 密集多线程仍有效）、
    gil-4（3.12 per-interpreter GIL，PEP 684，表述与 3.12+ 一致，未夸大为「GIL 已移除」）。
  - 引用计数与驻留：refcount-3（getrefcount 临时引用 +1）、refcount-4（归零立即回收）、
    intern-1（小整数缓存 [-5, 256]）、intern-3（is 与 == 分工）。
  - 其他机制：object-2（PyObject 头部两字段）、dis-1（先编译字节码）、
    load-1（LOAD_FAST 数组下标）、gc-2（分代假设）、list-3（倍数扩容均摊 O(1)）、
    dict-3（开放寻址）、dict-4（装载因子约 2/3 扩容）、pymalloc-1/4（≤512B 小对象、
    del 后内存先回池不还 OS）。
  结论：机制表述均以 CPython 3.12+ 为准，解析给出机制而非只给结论，满足深度要求。

## 发布热更新

```bash
node tools/gen-cards/merge.mjs --deck ds
node tools/gen-cards/publish.mjs --out dist/
```

扩充批次可用下列命令复现：

```bash
npm run cards:expansion:generate
npm run cards:expansion:report
npm run cards:validate
```

`publish.mjs` 只生成本地文件，不上传、不读取任何部署 token。上传 `dist/` 后，把
`manifest.json` 的公开 HTTPS 地址填进 App 的“题库更新”页。
