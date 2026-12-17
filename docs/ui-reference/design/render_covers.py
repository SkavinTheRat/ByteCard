from __future__ import annotations

from renderkit import Canvas, mix, rgb


def symbol(c: Canvas, kind: str, cx: float, cy: float, size: float, accent: str) -> None:
    color = (*rgb(accent), 235)
    faint = (*rgb(accent), 100)
    w = max(1.2, size * .025)
    if kind == "python":
        c.bezier([(cx-size*.23,cy-size*.45),(cx+size*.5,cy-size*.35),(cx-size*.48,cy+size*.05),(cx+size*.2,cy+size*.18)],color,w*1.8)
        c.bezier([(cx+size*.2,cy-size*.25),(cx-size*.45,cy-size*.05),(cx+size*.48,cy+size*.25),(cx-size*.12,cy+size*.48)],faint,w*1.8)
        c.circle(cx-size*.2,cy-size*.43,size*.065,fill=color)
        c.circle(cx+size*.2,cy-size*.25,size*.055,fill=faint)
    elif kind == "ai":
        c.bezier([(cx,cy-size*.43),(cx-size*.58,cy-size*.58),(cx-size*.6,cy+size*.12),(cx-size*.32,cy+size*.18)],color,w)
        c.bezier([(cx-size*.32,cy+size*.18),(cx-size*.5,cy+size*.55),(cx-size*.08,cy+size*.48),(cx,cy+size*.28)],color,w)
        c.bezier([(cx,cy-size*.43),(cx+size*.58,cy-size*.58),(cx+size*.6,cy+size*.12),(cx+size*.32,cy+size*.18)],color,w)
        c.bezier([(cx+size*.32,cy+size*.18),(cx+size*.5,cy+size*.55),(cx+size*.08,cy+size*.48),(cx,cy+size*.28)],color,w)
        c.line([(cx,cy-size*.42),(cx,cy+size*.3)],faint,w)
        for side in (-1,1):
            for dy in (-.2,.08,.3):
                x,y=cx+side*size*.24,cy+size*dy
                c.line([(cx,y-size*.08),(x,y)],faint,w)
                c.circle(x,y,size*.045,outline=color,width=w)
    elif kind in ("tree","lecture09"):
        nodes=[(cx,cy-size*.38),(cx-size*.28,cy),(cx+size*.28,cy),(cx-size*.4,cy+size*.38),(cx-size*.12,cy+size*.38),(cx+size*.18,cy+size*.38),(cx+size*.42,cy+size*.38)]
        for index in (1,2): c.line([nodes[0],nodes[index]],faint,w)
        for parent,children in ((1,(3,4)),(2,(5,6))):
            for child in children: c.line([nodes[parent],nodes[child]],faint,w)
        for index,(x,y) in enumerate(nodes): c.circle(x,y,size*(.085 if index==0 else .065),fill=(*rgb(accent),40),outline=color,width=w)
    elif kind == "chip":
        c.rounded((cx-size*.32,cy-size*.32,cx+size*.32,cy+size*.32),size*.05,(*rgb(accent),25),color,w)
        c.rounded((cx-size*.14,cy-size*.14,cx+size*.14,cy+size*.14),size*.025,None,faint,w)
        for step in (-.22,0,.22):
            for side in (-1,1):
                c.line([(cx+size*step,cy+side*size*.32),(cx+size*step,cy+side*size*.47)],color,w)
                c.line([(cx+side*size*.32,cy+size*step),(cx+side*size*.47,cy+size*step)],color,w)
    elif kind == "os":
        for index in range(3):
            offset=(2-index)*size*.09
            c.rounded((cx-size*.35+offset,cy-size*.28+offset,cx+size*.25+offset,cy+size*.22+offset),size*.04,(*rgb(accent),18+index*12),color,w)
    elif kind in ("network","agent"):
        points=[(cx,cy),(cx,cy-size*.42),(cx+size*.4,cy-size*.12),(cx+size*.25,cy+size*.38),(cx-size*.25,cy+size*.38),(cx-size*.4,cy-size*.12)]
        for x,y in points[1:]: c.line([points[0],(x,y)],faint,w)
        c.line(points[1:]+[points[1]],faint,w)
        for index,(x,y) in enumerate(points): c.circle(x,y,size*(.1 if index==0 else .065),fill=(*rgb(accent),40),outline=color,width=w)
    elif kind == "llm":
        for row in range(4):
            for column in range(4):
                alpha=210 if (row+column)%3==0 else 65
                c.rounded((cx-size*.4+column*size*.22,cy-size*.4+row*size*.22,cx-size*.26+column*size*.22,cy-size*.26+row*size*.22),size*.025,(*rgb(accent),alpha))
    elif kind == "lecture08":
        for index in range(3):
            x=cx-size*.42+index*size*.34
            c.rounded((x,cy-size*.16,x+size*.25,cy+size*.16),size*.025,(*rgb(accent),25),color,w)
            if index<2:
                c.line([(x+size*.25,cy),(x+size*.33,cy)],color,w)
                c.polygon([(x+size*.31,cy-size*.035),(x+size*.37,cy),(x+size*.31,cy+size*.035)],fill=color)
    else:
        c.circle(cx,cy,size*.34,outline=color,width=w)
        c.text(cx,cy,"{ }",size*.34,color,"mono","mm")


def draw_cover(c: Canvas, values, kind: str, title: str, code: str, accent: str, dark: bool = False) -> None:
    x1,y1,x2,y2=values
    width,height=x2-x1,y2-y1
    base="#241C1A" if dark else "#F9F6EF"
    fill=mix(base,accent,.13 if dark else .075)
    c.card(values,min(16,width*.14),(*fill,255),shadow=True)
    c.rounded((x1+1,y1+1,x2-1,y1+height*.055),min(15,width*.13),(*rgb(accent),150))
    c.circle(x2-width*.18,y1+height*.19,width*.18,fill=(*rgb(accent),15))
    symbol(c,kind,(x1+x2)/2,y1+height*.4,width*.68,accent)
    ink=(236,239,243,245) if dark else (*rgb("#28313A"),245)
    muted=(190,199,211,190) if dark else (*rgb("#626C75"),190)
    c.text(x1+width*.1,y1+height*.72,title,max(9,width*.092),ink,"bold")
    c.text(x1+width*.1,y1+height*.86,code,max(6.5,width*.052),muted,"latin")
    c.circle(x2-width*.12,y2-height*.1,max(1.5,width*.016),fill=(*rgb(accent),220))
