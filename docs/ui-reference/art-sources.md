# 美术素材来源登记

## 本次视觉稿实际使用

| 本地文件 | 来源 | 用途 | 授权状态 |
| --- | --- | --- | --- |
| `design/assets/medieval-frame.jpg` | 用户提供：`D:\杂项\中世纪-美术资源\下载 (4).jpg` | 中世纪主题四角/边框参考 | 仅用于本地设计预览；上线前确认授权或替换 |
| `design/assets/medieval-manuscript.jpg` | 用户提供：`D:\杂项\中世纪-美术资源\Medieval manuscript layout design.jpg` | 手抄本藤蔓与版式参考 | 同上 |
| `design/assets/medieval-creatures.jpg` | 用户提供：`D:\杂项\中世纪-美术资源\下载 (1).jpg` | 手抄本生物插画参考 | 同上 |
| 学科封面线稿 | 本项目 `design/render_covers.py` 绘制 | Python 蟒蛇、AI 大脑、芯片、树、网络等 | 原创预览稿，可继续修改 |

## 参考界面

- `D:\杂项\APP-UI-resource\`：用户提供的 App 内截图，仅用于布局、留白、日历、封面和图标研究。
- 用户消息中的 PyCharm 代码截图：仅用于代码缩进、行号、缩进线和语法色研究。

## Pinterest 使用规则

本次制作期间内置浏览器在打开 Pinterest 后发生用户接管，未能可靠取得具体 Pin 页面，
因此渲染图**没有声称使用或引用任何 Pinterest 图片**。没有把搜索页当作素材来源，也没有热链图片。

后续正式选图必须逐张补充：

```text
素材名称：
精确 Pin URL：
作者/画手：
原始作品 URL：
授权或许可证：
是否允许修改与再分发：
下载文件与压缩记录：
审核人及日期：
```

只有搜索页 URL、无法找到作者或许可、标注“仅供灵感”的图片，不直接打进 App。
Pinterest 是发现作品的渠道，不代表图片可自由商用。不能确认授权时使用本项目原创线稿，
或替换为明确允许再分发的素材。游戏《庄园领主》《天国：拯救》仅作美术方向参考，
不直接提取游戏文件或截图进安装包。


---

## 暖色与中世纪修订版新增资源（2026-12-16）

### 实际使用：Pirata One 哥特字体

- 作品：Pirata One，作者 Rodrigo Fuenzalida、Nicolas Massi。
- 展示页：https://fonts.google.com/specimen/Pirata+One
- 字体文件：https://raw.githubusercontent.com/google/fonts/main/ofl/pirataone/PirataOne-Regular.ttf
- 许可：https://raw.githubusercontent.com/google/fonts/main/ofl/pirataone/OFL.txt
- 许可结论：SIL Open Font License 1.1，可嵌入、修改和再分发，字体不得单独出售，需保留版权与许可。
- 本地：`design/assets/fonts/PirataOne-Regular.ttf`、`design/assets/fonts/OFL.txt`。
- 用途：中世纪主题的拉丁字母、数字与装饰性文件名；中文回退宋体，代码继续使用等宽字体。

### 实际使用：《梅斯时辰书》公共领域页边

- 作品：Book of Hours (Use of Metz): Fol. 27r, Decorated Initials，约 1440 年，作者不详。
- 收藏：Cleveland Museum of Art，编号 1942.1514.27.a。
- 博物馆来源：https://clevelandart.org/art/1942.1514.27.a/
- Wikimedia 文件页：https://commons.wikimedia.org/wiki/File:Book_of_Hours_(Use_of_Metz)_Fol._27r,_Decorated_Initials.jpg
- 页面明确标注：Public domain；元数据同时给出 https://creativecommons.org/publicdomain/zero/1.0/ 。
- 摄影：David Brichford；媒介：Ink, tempera, and gold on vellum。
- 公开 960px 预览：https://upload.wikimedia.org/wikipedia/commons/thumb/0/0c/Book_of_Hours_%28Use_of_Metz%29_Fol._27r%2C_Decorated_Initials.jpg/960px-Book_of_Hours_%28Use_of_Metz%29_Fol._27r%2C_Decorated_Initials.jpg
- 本地：`design/assets/medieval-metz-book-of-hours.png`。因命令行网络连接重置，此 PNG 是内置浏览器打开该公开预览后的视口捕获，再在本地裁切页边；不是冒称原 TIFF 原件。
- 用途：左右手抄本页边、顶部藤叶装饰。中央题目与选项不覆盖古文正文。

### 实际使用：用户提供纹章边框

- `design/assets/medieval-illuminated-border.jpg` 来自用户提供的
  `D:\杂项\中世纪-美术资源\The Arms of the Michaux family.jpg`，作为彩色纹章/页边备选。
- 授权仍按“本地设计预览，正式上线前确认”处理；新版主渲染优先使用上述公共领域素材。

### 仅作视觉研究，不打包的游戏页面

- Manor Lords 官网：https://manorlords.com/
- Manor Lords Steam 官方页：https://store.steampowered.com/app/1363080/Manor_Lords/
- Kingdom Come: Deliverance II 官方页（重定向至 Deep Silver）：https://www.deepsilver.com/games/kingdom-come-deliverance-ii
- 研究内容：自然纸张与木质层次、纹章、泥金、历史感边框。未提取、复制或再分发游戏截图和 UI 素材。

Pinterest 在本轮仍跳转到登录页，因此新版不依赖 Pinterest 图片；改用上述可直接核验许可的公共资源。


### 柔光与选项状态色复核（2026-12-16 第二轮）

- 浅色柔光参考：https://unsplash.com/s/photos/warm-minimalist-interior 与
  https://www.pantone.com/color-of-the-year/2024 （PANTONE 13-1023 Peach Fuzz）。
  仅研究米白、浅灰、暖桃色的低饱和搭配，不复制网页图片。
- 选中/答对薄荷绿与答错浅粉直接从用户提供的第三张参考截图取样：
  - 浅绿像素 `(173, 233, 223)`，即 `#ADE9DF`；
  - 浅粉像素 `(242, 196, 198)`，即 `#F2C4C6`；
  - 页面浅灰像素 `(237, 235, 236)`，即 `#EDEBEC`。
- 浅色确认文字使用近黑色，下划线改为短绿色；不把品牌主色强行套到所有状态上。
