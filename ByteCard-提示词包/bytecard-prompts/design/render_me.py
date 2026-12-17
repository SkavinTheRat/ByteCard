from __future__ import annotations

from renderkit import Canvas, glow, gradient, rgb
from render_covers import draw_cover
from render_study import PALETTES, background


def colors(theme: str) -> dict:
    p = PALETTES[theme]
    return {key: (*rgb(p[key]), 255) for key in ("text", "dim", "mute", "accent", "surface")}


def bottom_nav(c: Canvas, theme: str, active: str = "me") -> None:
    p = PALETTES[theme]
    col = colors(theme)
    c.rect((0,768,390,844),(*rgb(p["stops"][0]),235))
    items=[("home","today","今日",70),("chart","stats","统计",195),("user","me","我的",320)]
    for icon,key,label,x in items:
        selected=key==active
        color=col["accent"] if selected else col["mute"]
        c.icon(icon,x,795,color,21,1.5)
        c.text(x,817,label,9.5,color,anchor="mt")
        if selected: c.rounded((x-11,779,x+11,781),1,col["accent"])
    c.home_indicator(theme=="dark")


def header(c: Canvas, theme: str, title: str, back: bool = False, settings: bool = False) -> None:
    col=colors(theme)
    if back: c.icon("back",26,66,col["dim"],20,1.6)
    c.text(195,65,title,20,col["text"],"bold","mm")
    if settings: c.icon("gear",346,66,col["dim"],20,1.4)


def overview(c: Canvas, theme: str, y: float) -> None:
    col=colors(theme)
    fill=(255,253,248,188) if theme=="light" else (47,39,34,178)
    c.card((20,y,370,y+94),20,fill,shadow=True)
    metrics=[("6","连续 / 天",80),("486","累计 / 张",195),("87%","正确率",310)]
    for value,label,x in metrics:
        c.text(x,y+22,value,23,col["text"],"mono","mt")
        c.text(x,y+60,label,9.5,col["dim"],anchor="mt")
    for x in (137.5,252.5): c.line([(x,y+22),(x,y+70)],(*rgb(PALETTES[theme]["mute"]),45),.7)


def week_calendar(c: Canvas, theme: str, y: float) -> None:
    col=colors(theme)
    fill=(255,253,248,175) if theme=="light" else (47,39,34,165)
    c.card((20,y,370,y+116),20,fill,shadow=False)
    c.text(36,y+15,"2026年12月",11,col["text"],"bold")
    c.text(352,y+16,"连续 6 天",9.5,col["dim"],anchor="rt")
    days=[("一","14"),("二","15"),("三","今"),("四","17"),("五","18"),("六","19"),("日","20")]
    for index,(weekday,date) in enumerate(days):
        x=48+index*49
        c.text(x,y+46,weekday,9,col["mute"],anchor="mt")
        studied=index in (0,1,2)
        if studied: c.circle(x,y+83,14,fill=(*rgb(PALETTES[theme]["accent"]),28),outline=(*rgb(PALETTES[theme]["accent"]),170),width=1)
        c.text(x,y+82,date,10.5,col["accent"] if index==2 else col["text"],"bold" if index==2 else "regular","mm")


def render_me(calendar_visible: bool = True, filename: str = "03-me-library.png") -> None:
    theme="light"
    c=Canvas(390,844,3,"#F4F0E8")
    background(c,theme)
    col=colors(theme)
    header(c,theme,"我的学习",settings=True)
    c.text(22,105,"计划",13,col["text"],"bold")
    c.text(350,107,"切换学科",10,col["accent"],anchor="rt")
    c.icon("chevron",360,111,col["mute"],10,1.2)
    c.card((20,133,370,302),22,(255,253,248,202),shadow=True)
    draw_cover(c,(35,151,107,258),"python","Python","PY-PRO","#34D399")
    c.text(126,153,"Python 进阶",18,col["text"],"bold")
    c.text(126,184,"函数 · OOP · 模块",10,col["dim"])
    c.text(126,216,"128",22,col["text"],"mono")
    c.text(173,223,"/ 260 张",10,col["dim"])
    c.rounded((126,250,346,254),2,(*rgb("#D8CEC4"),90))
    c.rounded((126,250,232,254),2,col["accent"])
    c.line([(36,270),(354,270)],(*rgb("#68717D"),30),.7)
    c.text(36,280,"每日新学 15",10.5,col["dim"])
    c.text(351,280,"调整",10.5,col["accent"],anchor="rt")
    c.card((20,318,370,364),17,(255,253,248,145),shadow=False)
    c.icon("star",42,341,col["accent"],18,1.5)
    c.text(61,331,"标记",12,col["text"],"bold")
    c.text(336,332,"12 张",10,col["dim"],anchor="rt")
    c.icon("chevron",353,341,col["mute"],11,1.2)
    c.text(22,390,"统计",13,col["text"],"bold")
    overview(c,theme,418)
    c.text(22,540,"签到日历",13,col["text"],"bold")
    c.switch(316,533,calendar_visible,PALETTES[theme]["accent"],False)
    if calendar_visible:
        week_calendar(c,theme,570)
    bottom_nav(c,theme)
    c.save(filename)


def month_calendar(c: Canvas, theme: str, y: float) -> None:
    col=colors(theme)
    c.card((20,y,370,y+361),22,(45,37,32,185),shadow=True)
    c.icon("back",42,y+28,col["dim"],13,1.3)
    c.text(195,y+27,"2026年12月",13,col["text"],"bold","mm")
    c.icon("chevron",348,y+28,col["dim"],13,1.3)
    for index,label in enumerate(("一","二","三","四","五","六","日")):
        c.text(48+index*49,y+64,label,9,col["mute"],anchor="mt")
    start=2
    studied={1,2,3,4,7,8,9,10,11,12,14,15,16}
    for row in range(5):
        for column in range(7):
            day=row*7+column-start+1
            if day<1 or day>31: continue
            x=48+column*49
            yy=y+105+row*47
            if day in studied: c.circle(x,yy,14,fill=(*rgb(PALETTES[theme]["accent"]),24),outline=(*rgb(PALETTES[theme]["accent"]),130),width=.8)
            if day==16: c.circle(x,yy,17,outline=col["accent"],width=1.5)
            c.text(x,yy,str(day),10.5,col["accent"] if day==16 else col["text"],"bold" if day==16 else "regular","mm")
    c.text(36,y+334,"16 个学习日",9.5,col["dim"])
    c.text(352,y+334,"连续 6 天",9.5,col["accent"],anchor="rt")


def render_month() -> None:
    theme="dark"
    c=Canvas(390,844,3,"#151311")
    background(c,theme)
    col=colors(theme)
    header(c,theme,"我的学习",settings=True)
    c.text(22,110,"统计",13,col["text"],"bold")
    overview(c,theme,139)
    c.text(22,265,"签到日历",13,col["text"],"bold")
    c.switch(316,258,True,PALETTES[theme]["accent"],True)
    month_calendar(c,theme,296)
    bottom_nav(c,theme)
    c.save("04-me-calendar.png")


def render_bookmarks() -> None:
    theme="dark"
    c=Canvas(390,844,3,"#151311")
    background(c,theme)
    col=colors(theme)
    header(c,theme,"标记",back=True)
    c.text(25,108,"12 张卡片",10,col["dim"])
    c.text(365,108,"全部学科",10,col["accent"],anchor="rt")
    c.card((20,139,370,464),20,(45,38,33,188),shadow=True)
    c.text(38,158,"PYTHON · 多重继承",9,col["accent"],"regular")
    c.icon("star",346,163,col["accent"],18,1.5)
    c.text(38,190,"Duck 调用了哪些实例方法？",15,col["text"],"bold")
    c.rounded((36,230,354,336),12,(46,40,35,255))
    c.text(49,242,"duck.py",8,col["mute"],"mono")
    lines=[("class Duck(Animal, Flyable, \\", "#CC7832"),("           Swimmable):", "#C7BBA9"),("    pass", "#CC7832"),("d = Duck(\"Donald\")", "#C7BBA9"),("d.speak();  d.fly();  d.swim()", "#C7BBA9")]
    for index,(line,color) in enumerate(lines):
        c.text(49,261+index*13,line,8.6,(*rgb(color),255),"mono")
    c.text(38,354,"答案",9,col["mute"])
    c.text(38,375,"speak() · fly() · swim()",12,col["accent"],"mono")
    c.text(38,405,"Duck 通过多继承获得三个方法；",10.5,col["dim"])
    c.text(38,425,"最后的实例调用由 MRO 依次解析。",10.5,col["dim"])
    cards=[("数据结构 · L08","归并排序为什么需要 O(n) 额外空间？","494"),("数据结构 · L09","Dijkstra 为什么要求边权非负？","610")]
    for title,question,y in cards:
        c.card((20,int(y),370,int(y)+98),18,(45,38,33,150),shadow=False)
        c.text(38,int(y)+16,title,9,col["accent"])
        c.text(38,int(y)+45,question,12.5,col["text"],"bold")
        c.icon("star",346,int(y)+25,col["dim"],17,1.4)
        c.text(38,int(y)+73,"查看答案与解析",9,col["mute"])
        c.icon("chevron",346,int(y)+72,col["mute"],10,1.1)
    c.home_indicator(True)
    c.save("05-bookmarks.png")


if __name__ == "__main__":
    render_me()
    render_month()
    render_bookmarks()
