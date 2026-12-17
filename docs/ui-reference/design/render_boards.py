from __future__ import annotations

from PIL import Image, ImageDraw

from renderkit import ROOT, Canvas, glow, gradient, rgb
from render_covers import draw_cover


def cover_collection() -> None:
    c=Canvas(1200,850,2,"#F2EFE9")
    c.image=gradient(c.image.size,["#F4F0E8","#F8F6F1","#E7EAED"]).convert("RGB")
    glow(c.image,(c.v(1060),c.v(90)),c.v(300),"#FFFFFF",100)
    c.draw=ImageDraw.Draw(c.image,"RGBA")
    c.text(70,48,"BYTECARD / LIBRARY",11,(*rgb("#68717D"),220),"latin")
    c.text(70,79,"学科，各有其形。",34,(*rgb("#282D35"),255),"bold")
    c.text(70,130,"统一线稿 · 学科主题色 · 离线封面",12,(*rgb("#68717D"),230))
    covers=[
        ("python","Python","PY-PRO","#34D399","Python 进阶"),
        ("ai","AI","AI-BASE","#F472B6","人工智能"),
        ("tree","Data","408-DS","#22D3EE","数据结构"),
        ("chip","Core","408-CO","#A78BFA","组成原理"),
        ("os","System","408-OS","#34D399","操作系统"),
        ("network","Network","408-CN","#FBBF24","计算机网络"),
        ("agent","Agent","AI-AGENT","#60A5FA","智能体"),
        ("llm","Model","LLM-PRO","#A78BFA","大模型"),
        ("lecture08","Linear","L08","#22D3EE","线性表 · 章节"),
        ("lecture09","Tree","L09","#34D399","树与图 · 章节"),
    ]
    for index,(kind,title,code,accent,caption) in enumerate(covers):
        column=index%5
        row=index//5
        x=140+column*190
        y=180+row*302
        draw_cover(c,(x,y,x+160,y+218),kind,title,code,accent)
        c.text(x+80,y+238,caption,12,(*rgb("#3C434B"),240),"bold","mt")
        c.text(x+80,y+260,f"{index+1:02d}",8.5,(*rgb("#68717D"),180),"mono","mt")
    c.text(70,807,"L08 / L09 作为数据结构课程章节，不重复建立学科包。",10,(*rgb("#68717D"),210))
    c.text(1130,807,"COVER SYSTEM / V1",9,(*rgb("#68717D"),180),"latin","rt")
    c.save("06-cover-collection.png")


def paste_phone(c: Canvas, filename: str, x: int, y: int) -> None:
    image=Image.open(ROOT/"renders"/filename).convert("RGB").resize((c.v(300),c.v(650)),Image.Resampling.LANCZOS)
    mask=Image.new("L",image.size)
    ImageDraw.Draw(mask).rounded_rectangle((0,0,image.width-1,image.height-1),radius=c.v(30),fill=255)
    shadow=Image.new("RGBA",c.image.size)
    ImageDraw.Draw(shadow).rounded_rectangle(c.box((x,y+10,x+300,y+660)),radius=c.v(30),fill=(20,25,35,35))
    c.composite(shadow)
    c.image.paste(image,(c.v(x),c.v(y)),mask)
    c.draw=ImageDraw.Draw(c.image,"RGBA")
    c.rounded((x,y,x+300,y+650),30,None,(60,65,75,45),1)


def theme_overview() -> None:
    c=Canvas(1400,1050,2,"#F2F0EB")
    c.image=gradient(c.image.size,["#F5F2EC","#F0F1F2"]).convert("RGB")
    c.draw=ImageDraw.Draw(c.image,"RGBA")
    c.text(70,48,"BYTECARD / APPEARANCE",11,(*rgb("#68717D"),220),"latin")
    c.text(70,82,"三种气质，同一套学习逻辑。",33,(*rgb("#282D35"),255),"bold")
    c.text(70,133,"柔和背景，清晰正文；装饰退后，内容向前。",13,(*rgb("#68717D"),230))
    entries=[
        (100,"01-study-dark.png","01 / EMBER","深色","暖炭黑 · 可可棕 · 柔金",["#151311","#1D1917","#51433A","#D4A373","#F0EBE4"]),
        (550,"02-study-light.png","02 / PORCELAIN","浅色","珍珠白 · 淡桃灰 · 陶土",["#F8F1E8","#F6F1EB","#EFDCCB","#A96846","#332E2A"]),
        (1000,"07-medieval-study.png","03 / CODEX","中世纪","纸白 · 泥金 · 朱砂",["#F5F0E6","#E7DDC9","#A7874F","#833F3B","#3B2E24"]),
    ]
    for x,filename,eyebrow,title,description,palette in entries:
        c.text(x,177,eyebrow,9.5,(*rgb("#68717D"),210),"latin")
        paste_phone(c,filename,x,205)
        c.text(x,883,title,22,(*rgb("#282D35"),255),"bold")
        c.text(x,921,description,11.5,(*rgb("#68717D"),230))
        for index,color in enumerate(palette):
            c.circle(x+10+index*32,963,9,fill=(*rgb(color),255),outline=(60,60,60,25),width=.6)
    c.line([(70,1010),(1330,1010)],(*rgb("#68717D"),40),.8)
    c.text(70,1025,"CONCEPT RENDERS / 390 × 844 / 3× EXPORT",8.5,(*rgb("#68717D"),180),"latin")
    c.text(1330,1025,"内容数据均为视觉样例",9,(*rgb("#68717D"),190),anchor="rt")
    c.save("08-theme-overview.png")


if __name__ == "__main__":
    cover_collection()
    theme_overview()
