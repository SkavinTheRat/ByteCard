from __future__ import annotations

import math
from functools import lru_cache
from pathlib import Path
from typing import Iterable

from PIL import Image, ImageDraw, ImageFilter, ImageFont, ImageOps

ROOT = Path(__file__).resolve().parent
FONTS = Path("C:/Windows/Fonts")
FONT_FILES = {
    "regular": "msyh.ttc",
    "bold": "msyhbd.ttc",
    "light": "msyhl.ttc",
    "mono": "consola.ttf",
    "latin": "segoeui.ttf",
    "serif": "georgia.ttf",
    "chinese_serif": "simsun.ttc",
    "gothic": str(ROOT / "assets" / "fonts" / "PirataOne-Regular.ttf"),
}


def rgb(value: str) -> tuple[int, int, int]:
    value = value.lstrip("#")
    return tuple(int(value[i : i + 2], 16) for i in (0, 2, 4))


def mix(a: str, b: str, amount: float) -> tuple[int, int, int]:
    left, right = rgb(a), rgb(b)
    return tuple(round(x * (1 - amount) + y * amount) for x, y in zip(left, right))


@lru_cache(maxsize=None)
def font(kind: str, size: int) -> ImageFont.FreeTypeFont:
    path = Path(FONT_FILES[kind])
    if not path.is_absolute():
        path = FONTS / path
    return ImageFont.truetype(str(path), size)


def gradient(size: tuple[int, int], stops: list[str]) -> Image.Image:
    width, height = size
    image = Image.new("RGBA", size)
    draw = ImageDraw.Draw(image)
    colors = [rgb(item) for item in stops]
    for y in range(height):
        position = y / max(1, height - 1) * (len(colors) - 1)
        index = min(int(position), len(colors) - 2)
        fraction = position - index
        color = tuple(
            round(colors[index][channel] * (1 - fraction) + colors[index + 1][channel] * fraction)
            for channel in range(3)
        )
        draw.line((0, y, width, y), fill=(*color, 255))
    return image


def glow(image: Image.Image, center: tuple[int, int], radius: int, color: str, opacity: int) -> None:
    mask = Image.radial_gradient("L").resize((radius * 2, radius * 2))
    mask = ImageOps.invert(mask).point(lambda value: value * opacity // 255)
    layer = Image.new("RGBA", mask.size, (*rgb(color), 255))
    image.paste(layer, (center[0] - radius, center[1] - radius), mask)


class Canvas:
    def __init__(self, width: int, height: int, scale: int = 3, background: str = "#FFFFFF") -> None:
        self.width, self.height, self.s = width, height, scale
        self.image = Image.new("RGB", (width * scale, height * scale), rgb(background))
        self.draw = ImageDraw.Draw(self.image, "RGBA")

    def v(self, value: float) -> int:
        return round(value * self.s)

    def box(self, values: Iterable[float]) -> tuple[int, ...]:
        return tuple(self.v(value) for value in values)

    def rect(self, values, fill, outline=None, width: float = 1) -> None:
        self.draw.rectangle(self.box(values), fill=fill, outline=outline, width=self.v(width))

    def rounded(self, values, radius: float, fill, outline=None, width: float = 1) -> None:
        self.draw.rounded_rectangle(
            self.box(values), radius=self.v(radius), fill=fill, outline=outline, width=self.v(width)
        )

    def circle(self, x: float, y: float, radius: float, fill=None, outline=None, width: float = 1) -> None:
        self.draw.ellipse(
            self.box((x - radius, y - radius, x + radius, y + radius)),
            fill=fill, outline=outline, width=self.v(width),
        )

    def line(self, points, fill, width: float = 1, joint: str = "curve") -> None:
        self.draw.line([(self.v(x), self.v(y)) for x, y in points], fill=fill, width=self.v(width), joint=joint)

    def polygon(self, points, fill=None, outline=None) -> None:
        self.draw.polygon([(self.v(x), self.v(y)) for x, y in points], fill=fill, outline=outline)

    def arc(self, values, start: float, end: float, fill, width: float = 1) -> None:
        self.draw.arc(self.box(values), start=start, end=end, fill=fill, width=self.v(width))

    def text(self, x: float, y: float, value: str, size: float, fill, kind: str = "regular", anchor: str = "lt") -> None:
        self.draw.text((self.v(x), self.v(y)), value, font=font(kind, self.v(size)), fill=fill, anchor=anchor)

    def text_width(self, value: str, size: float, kind: str = "regular") -> float:
        return self.draw.textlength(value, font=font(kind, self.v(size))) / self.s

    def composite(self, layer: Image.Image, destination: tuple[int, int] = (0, 0)) -> None:
        self.image.paste(layer, destination, layer)
        self.draw = ImageDraw.Draw(self.image, "RGBA")

    def card(self, values, radius: float = 20, fill=(255, 255, 255, 220), shadow: bool = True) -> None:
        if shadow:
            layer = Image.new("RGBA", self.image.size)
            draw = ImageDraw.Draw(layer, "RGBA")
            shifted = (values[0], values[1] + 5, values[2], values[3] + 5)
            draw.rounded_rectangle(self.box(shifted), radius=self.v(radius), fill=(14, 20, 32, 24))
            layer = layer.filter(ImageFilter.GaussianBlur(self.v(12)))
            self.composite(layer)
        self.rounded(values, radius, fill)

    def bezier(self, points, fill, width: float = 1, steps: int = 36) -> None:
        p0, p1, p2, p3 = points
        result = []
        for index in range(steps + 1):
            t = index / steps
            u = 1 - t
            result.append((
                u**3 * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t**3 * p3[0],
                u**3 * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t**3 * p3[1],
            ))
        self.line(result, fill, width)

    def icon(self, name: str, x: float, y: float, color, size: float = 20, width: float = 1.6) -> None:
        r = size / 2
        if name == "back":
            self.line([(x + r * 0.3, y - r), (x - r * 0.55, y), (x + r * 0.3, y + r)], color, width)
        elif name == "chevron":
            self.line([(x - r * 0.3, y - r * 0.65), (x + r * 0.3, y), (x - r * 0.3, y + r * 0.65)], color, width)
        elif name == "undo":
            self.arc((x - r, y - r, x + r, y + r), 195, 505, color, width)
            self.line([(x - r, y - r * 0.2), (x - r, y - r), (x - r * 0.15, y - r)], color, width)
        elif name == "previous":
            self.line([(x-r*.9,y-r*.1),(x-r*.45,y-r*.55),(x-r*.45,y+r*.35),(x-r*.9,y-r*.1),(x-r*.05,y-r*.1)],color,width)
            self.bezier([(x-r*.05,y-r*.1),(x+r*.9,y-r*.45),(x+r*.95,y+r*.9),(x-r*.05,y+r*.7)],color,width,steps=22)
        elif name == "bookmark":
            self.line([(x-r*.55,y-r),(x-r*.55,y+r),(x,y+r*.5),(x+r*.55,y+r),(x+r*.55,y-r),(x-r*.55,y-r)], color, width)
        elif name == "star":
            points = []
            for index in range(10):
                angle = -math.pi / 2 + index * math.pi / 5
                radius = r if index % 2 == 0 else r * .46
                points.append((x + math.cos(angle) * radius, y + math.sin(angle) * radius))
            points.append(points[0])
            self.line(points, color, width)
        elif name == "check":
            self.line([(x-r*.7,y),(x-r*.15,y+r*.55),(x+r*.75,y-r*.65)], color, width)
        elif name == "close":
            self.line([(x-r*.6,y-r*.6),(x+r*.6,y+r*.6)], color, width)
            self.line([(x+r*.6,y-r*.6),(x-r*.6,y+r*.6)], color, width)
        elif name == "gear":
            self.circle(x, y, r * .68, outline=color, width=width)
            self.circle(x, y, r * .23, outline=color, width=width)
            for angle in range(0, 360, 45):
                a = math.radians(angle)
                self.line([(x+math.cos(a)*r*.76,y+math.sin(a)*r*.76),(x+math.cos(a)*r,y+math.sin(a)*r)], color, width)
        elif name == "calendar":
            self.rounded((x-r*.8,y-r*.65,x+r*.8,y+r*.8),r*.14,None,color,width)
            self.line([(x-r*.8,y-r*.22),(x+r*.8,y-r*.22)],color,width)
            self.line([(x-r*.4,y-r),(x-r*.4,y-r*.45)],color,width)
            self.line([(x+r*.4,y-r),(x+r*.4,y-r*.45)],color,width)
        elif name == "chart":
            self.line([(x-r*.8,y+r*.8),(x-r*.8,y-r*.8)],color,width)
            self.line([(x-r*.8,y+r*.8),(x+r*.85,y+r*.8)],color,width)
            self.line([(x-r*.45,y+r*.25),(x-r*.05,y-r*.15),(x+r*.3,y+r*.05),(x+r*.75,y-r*.65)],color,width)
        elif name == "home":
            self.line([(x-r,y-r*.05),(x,y-r),(x+r,y-r*.05),(x+r,y+r),(x-r,y+r),(x-r,y-r*.05)],color,width)
        elif name == "user":
            self.circle(x,y-r*.38,r*.34,outline=color,width=width)
            self.arc((x-r*.8,y+r*.05,x+r*.8,y+r*1.35),180,360,color,width)
        elif name == "clock":
            self.circle(x,y,r*.85,outline=color,width=width)
            self.line([(x,y-r*.48),(x,y),(x+r*.4,y+r*.25)],color,width)
        elif name == "layers":
            self.polygon([(x,y-r),(x+r,y-r*.35),(x,y+r*.3),(x-r,y-r*.35)],outline=color)
            self.line([(x-r,y+r*.1),(x,y+r*.72),(x+r,y+r*.1)],color,width)
        elif name == "more":
            for dx in (-r*.55,0,r*.55): self.circle(x+dx,y,r*.09,fill=color)
        elif name == "arrow":
            self.line([(x-r,y),(x+r,y),(x+r*.35,y-r*.55),(x+r,y),(x+r*.35,y+r*.55)],color,width)

    def status(self, dark: bool = False) -> None:
        color = (232,235,243,230) if dark else (40,44,50,230)
        self.text(24, 13, "9:41", 11, color, "latin")
        self.arc((329,16,341,26),205,335,color,1.3)
        self.arc((332,19,338,25),205,335,color,1.3)
        self.circle(335,24,1.2,fill=color)
        self.rounded((348,15,370,25),2,None,color,1)
        self.rect((370,18,372,22),color)
        self.rounded((350,17,366,23),1.2,color)

    def home_indicator(self, dark: bool = False) -> None:
        color = (235,238,245,150) if dark else (35,39,45,100)
        self.rounded((128,831,262,835),2.5,color)

    def switch(self, x: float, y: float, on: bool, accent: str, dark: bool = False) -> None:
        track = (*rgb(accent),220) if on else ((85,94,110,100) if dark else (85,90,96,65))
        self.rounded((x,y,x+38,y+22),11,track)
        knob = (250,249,246,255) if on else ((190,195,204,255) if dark else (255,255,255,255))
        self.circle(x+(28 if on else 10),y+11,8,fill=knob)

    def save(self, name: str) -> Path:
        target = ROOT / "renders" / name
        target.parent.mkdir(parents=True, exist_ok=True)
        self.image.convert("RGB").save(target, quality=96)
        return target
