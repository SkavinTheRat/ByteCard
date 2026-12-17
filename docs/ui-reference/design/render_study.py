from __future__ import annotations

import re

from PIL import Image, ImageDraw, ImageFilter

from render_medieval import medieval_ornaments
from renderkit import Canvas, gradient, glow, rgb

CODE = [
    "class Flyable:",
    "    def fly(self):",
    '        print("Flying...")',
    "",
    "class Swimmable:",
    "    def swim(self):",
    '        print("Swimming...")',
    "",
    "class Duck(Animal, Flyable, \\",
    "           Swimmable):",
    "    pass",
    "",
    'd = Duck("Donald")',
    "d.speak();  d.fly();  d.swim()",
]

PALETTES = {
    "dark": {
        "stops": ["#151311", "#1D1917", "#241C1A"], "text": "#F0EBE4", "dim": "#B8AA9B",
        "mute": "#80756B", "accent": "#D4A373", "surface": "#51433A",
        "editor": "#282422", "editor_head": "#35302B", "code": "#C7BBA9",
    },
    "light": {
        "stops": ["#F8F1E8", "#F6F1EB", "#EFDCCB"], "text": "#332E2A", "dim": "#81756B",
        "mute": "#A3978D", "accent": "#A96846", "surface": "#CDB9A8",
        "editor": "#F0ECE7", "editor_head": "#E7DFD7", "code": "#514A45",
    },
    "medieval": {
        "stops": ["#F5F0E6", "#FBF7ED", "#E7DDC9"], "text": "#3B2E24", "dim": "#80705C",
        "mute": "#AA987C", "accent": "#833F3B", "surface": "#D7C6A5",
        "editor": "#322B25", "editor_head": "#44382D", "code": "#D8CBB4",
    },
}


def soft_light(c: Canvas, values, color: str, alpha: int, blur: float) -> None:
    layer = Image.new("RGBA", c.image.size)
    ImageDraw.Draw(layer, "RGBA").ellipse(c.box(values), fill=(*rgb(color), alpha))
    c.composite(layer.filter(ImageFilter.GaussianBlur(c.v(blur))))


def background(c: Canvas, theme: str) -> None:
    p = PALETTES[theme]
    c.image = gradient(c.image.size, p["stops"]).convert("RGB")
    c.draw = ImageDraw.Draw(c.image, "RGBA")
    if theme == "dark":
        glow(c.image, (c.v(55), c.v(105)), c.v(250), "#6B4934", 65)
        soft_light(c, (-130, 570, 260, 990), "#704A3C", 75, 75)
        soft_light(c, (225, -90, 480, 260), "#805C3E", 42, 70)
    elif theme == "light":
        glow(c.image, (c.v(30), c.v(70)), c.v(320), "#FFF9F0", 95)
        glow(c.image, (c.v(375), c.v(790)), c.v(350), "#F1D3BD", 65)
    else:
        soft_light(c, (-120, -90, 260, 300), "#FFFDF6", 140, 65)
        soft_light(c, (250, 530, 500, 900), "#D9C5A7", 48, 80)
        medieval_ornaments(c)
    c.draw = ImageDraw.Draw(c.image, "RGBA")


def soft_option(c: Canvas, y: float, letter: str, label: str, state: str, p: dict, theme: str) -> None:
    x, width, height = (48, 294, 64) if theme == "medieval" else (18, 354, 64)
    is_wrong = state == "wrong"
    is_colored = state in ("selected", "correct", "missed", "wrong")
    default = "#F4EBD8" if theme == "medieval" else "#40362F" if theme == "dark" else "#FBF8F3"
    base = "#F2C4C6" if is_wrong else "#ADE9DF" if is_colored else default
    text_value = "#633B3E" if is_wrong else "#30473F" if is_colored else p["text"]
    c.rounded((x,y,x+width,y+height),16,(*rgb(base),255))
    c.text(x+20,y+21,label,15,(*rgb(text_value),255),"mono")


def code_colors(theme: str) -> dict:
    if theme == "light":
        return {"keyword":"#A15D38","function":"#82683F","string":"#627654","number":"#906F78","self":"#8A6A78","comment":"#948A81","plain":"#514A45"}
    return {"keyword":"#D08A4E","function":"#E3B872","string":"#8A9A67","number":"#C59AAF","self":"#B68FA8","comment":"#8B8177","plain":"#C7BBA9" if theme == "dark" else "#D8CBB4"}


def code_panel(c: Canvas, y: float, theme: str, p: dict) -> None:
    x, width, line_height = (47, 296, 14.4) if theme == "medieval" else (25, 340, 14.4)
    height = 35 + len(CODE) * line_height + 10
    c.card((x,y,x+width,y+height),13,(*rgb(p["editor"]),255),shadow=True)
    c.rounded((x+1,y+1,x+width-1,y+32),12,(*rgb(p["editor_head"]),255))
    c.rect((x+1,y+20,x+width-1,y+32),(*rgb(p["editor_head"]),255))
    c.circle(x+15,y+16,2.1,fill=(*rgb(p["accent"]),190))
    c.text(x+25,y+9,"duck.py",10 if theme == "medieval" else 9,(*rgb(p["dim"]),210),"gothic" if theme == "medieval" else "mono")
    colors = code_colors(theme)
    char_width = c.text_width("0",9.4,"mono")
    for index, line in enumerate(CODE):
        line_y = y + 39 + index * line_height
        c.text(x+24,line_y,str(index+1),8.5,(*rgb(p["mute"]),170),"mono","rt")
        indent = len(line) - len(line.lstrip(" "))
        for level in range(1, indent // 4 + 1):
            guide_x = x + 42 + (level * 4 - 1) * char_width
            c.line([(guide_x,line_y+1),(guide_x,line_y+12)],(140,125,110,34),.55)
        cursor = x + 42
        last = 0
        pattern = re.compile(r'"(?:[^"\\]|\\.)*"|#.*$|\b(?:class|def|pass|self|print)\b|\b\d+\b|[A-Za-z_]\w*(?=\()')
        for match in pattern.finditer(line):
            token = match.group()
            prefix = line[last:match.start()]
            c.text(cursor,line_y,prefix,9.4,(*rgb(colors["plain"]),255),"mono")
            cursor += c.text_width(prefix,9.4,"mono")
            if token.startswith('"'): key = "string"
            elif token in ("class","def","pass"): key = "keyword"
            elif token == "self": key = "self"
            elif token.isdigit(): key = "number"
            elif token.startswith("#"): key = "comment"
            else: key = "function"
            c.text(cursor,line_y,token,9.4,(*rgb(colors[key]),255),"mono")
            cursor += c.text_width(token,9.4,"mono")
            last = match.end()
        c.text(cursor,line_y,line[last:],9.4,(*rgb(colors["plain"]),255),"mono")


def render_study(theme: str, feedback: bool = False) -> None:
    p = PALETTES[theme]
    c = Canvas(390,844,3,p["stops"][0])
    background(c,theme)
    text,dim,mute,accent = [(*rgb(p[key]),255) for key in ("text","dim","mute","accent")]
    nav_ink = text if theme == "medieval" else dim
    if theme == "medieval":
        c.rounded((13,47,377,88),8,(251,247,237,226))
    c.icon("back",25,67,nav_ink,18,1.5)
    if theme == "medieval":
        c.text(50,56,"08/19",21,nav_ink,"gothic")
    else:
        c.text(50,62,"08/19",14,nav_ink,"mono")
    c.icon("previous",299,67,nav_ink,17,1.35)
    c.icon("star",344,67,accent,18,1.35)
    c.rounded((25,96,365,97.5),.75,(*rgb(p["surface"]),55))
    c.rounded((25,96,123,97.5),.75,(*rgb(p["accent"]),155))
    c.text(26 if theme != "medieval" else 49,126,"Duck 调用了哪些实例方法？",19,text,"chinese_serif" if theme == "medieval" else "bold")
    code_panel(c,166,theme,p)
    options = [("A","speak()","correct"),("B","fly()","correct"),("C","swim()","missed"),("D","Flying...","wrong")] if feedback else [("A","speak()","selected"),("B","fly()","selected"),("C","swim()","selected"),("D","Flying...","default")]
    for index,(letter,label,state) in enumerate(options):
        soft_option(c,428+index*74,letter,label,state,p,theme)
    action_color = "#252323" if theme == "light" else p["accent"]
    underline = "#279A7C" if theme == "light" else p["accent"]
    action_font = "chinese_serif" if theme == "medieval" else "bold"
    c.text(195,750,"继续" if feedback else "确认",15,(*rgb(action_color),255),action_font,"mm")
    c.rounded((187,775,203,778),1.5,(*rgb(underline),235))
    c.home_indicator(dark=theme == "dark")
    filename = "10-study-feedback.png" if feedback else {"dark":"01-study-dark.png","light":"02-study-light.png","medieval":"07-medieval-study.png"}[theme]
    c.save(filename)


if __name__ == "__main__":
    for name in ("dark","light","medieval"):
        render_study(name)
