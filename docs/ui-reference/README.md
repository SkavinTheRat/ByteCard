# ByteCard 最终 UI 参考快照

本目录集中保存当前已确认的视觉版本，便于在项目根目录直接查阅。
这是**设计参考与实施提示词快照**，不代表功能已经接入 App。

原始工作文件仍保留在项目根目录的 `ByteCard-提示词包/bytecard-prompts/`；
本目录是便于查看的副本，后续修改视觉稿时应同步更新两处。

## 新对话实施入口

直接打开并复制 [**EXECUTION_PROMPT.md**](EXECUTION_PROMPT.md) 全文给新对话中的 AI。
它会先读取当前仓库和最终快照，给出阶段 18 文件计划；你回复“继续”后再开始改代码。

## 快速预览

- [三主题总览](design/renders/08-theme-overview.png)
- [最终浅色学习页](design/renders/02-study-light.png)
- [实色选项与正误反馈](design/renders/10-study-feedback.png)
- [中世纪手抄本主题](design/renders/07-medieval-study.png)
- [我的学习](design/renders/03-me-library.png)
- [学科封面](design/renders/06-cover-collection.png)

## 最终确认的设计要点

- 隐藏时间、Wi-Fi、电池等系统状态栏信息，保留顶部安全区。
- 顶栏为 `08/19`（已完成/未完成）、左向回退箭头和小型星标。
- 选项为实色大圆角卡片：16dp 圆角、64dp 最小高度；无渐隐、无渐变、无边缘虚化。
- 选中/答对为 `#ADE9DF` 浅绿，答错为 `#F2C4C6` 浅粉。
- 浅色背景使用 `#F8F1E8 → #F6F1EB → #EFDCCB` 的明亮暖色过渡，不含灰黑光团。
- 多选底部只有居中“确认”；浅色为近黑文字与 16dp 绿色短下划线。
- 中世纪使用偏白羊皮纸和公共领域手抄本页边；拉丁字符用 Pirata One，中文用宋体，代码保持等宽。
- 代码保留行号、缩进参考线、原始换行和语法色。

## 目录内容

| 路径 | 内容 |
| --- | --- |
| `design/renders/` | 最终 10 张高清 PNG |
| `design/*.py` | 可重复生成全部图片的离线脚本 |
| `design/assets/` | 中世纪素材、Pirata One 字体及 OFL 许可 |
| `design/README.md` | 图片索引、尺寸与重绘说明 |
| `prompts/` | 阶段 18–23 实施提示词 |
| `art-sources.md` | 素材链接、作者、许可与参考截图取色记录 |
| `lecture08-09-page-map.md` | 第 8–9 讲 PDF 逐页核对索引 |

原始 PDF 仍在 `ByteCard-提示词包/bytecard-prompts/references/`，未重复复制到本目录。

## 重绘

```bash
cd docs/ui-reference/design
python generate.py
```

脚本使用当前电脑已有的 Pillow 和字体，仅用于离线设计，不是 App 运行依赖。
执行后会生成 10 张 PNG；不要把生成过程产生的 `__pycache__` 提交到仓库。

## 实施顺序

按 `18 → 19 → 20 → 21 → 22 → 23` 阅读提示词。每阶段先核对现有未提交代码，
再制定小批文件计划，不得用本视觉稿覆盖现有学习、SRS 或数据库逻辑。
