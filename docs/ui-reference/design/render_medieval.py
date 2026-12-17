from __future__ import annotations

from PIL import Image, ImageDraw, ImageEnhance, ImageOps

from renderkit import ROOT, Canvas, rgb


def _tinted(image: Image.Image, opacity: int) -> Image.Image:
    image = ImageEnhance.Color(image).enhance(.82).convert("RGBA")
    image.putalpha(opacity)
    return image


def medieval_ornaments(c: Canvas) -> None:
    source = Image.open(ROOT / "assets" / "medieval-metz-book-of-hours.png").convert("RGB")
    scale = c.s
    top = source.crop((55, 25, 1060, 180)).resize((390 * scale, 62 * scale), Image.Resampling.LANCZOS)
    c.composite(_tinted(top, 188), (0, 43 * scale))

    left = source.crop((48, 180, 155, 1430)).resize((48 * scale, 700 * scale), Image.Resampling.LANCZOS)
    right = source.crop((850, 230, 965, 1490)).resize((48 * scale, 700 * scale), Image.Resampling.LANCZOS)
    c.composite(_tinted(left, 205), (0, 105 * scale))
    c.composite(_tinted(ImageOps.mirror(right), 215), ((390 - 48) * scale, 105 * scale))

    c.card((40, 108, 350, 814), 5, (251, 247, 237, 245), shadow=True)
    c.rounded((37, 103, 353, 818), 4, None, (*rgb("#A7874F"), 115), .8)
    c.rounded((42, 110, 348, 812), 3, None, (*rgb("#A7874F"), 48), .55)
    c.draw = ImageDraw.Draw(c.image, "RGBA")
