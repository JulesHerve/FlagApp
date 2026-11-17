#!/usr/bin/env python3
"""Draws the Android widget picker previews (flaggapp/assets/images/widget-preview-*.png),
in the style of the widgets in flaggapp/src/widgets. Re-run after changing their look."""
import os
from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
APP = os.path.join(HERE, "..", "flaggapp")
FONTS = os.path.join(APP, "node_modules", "@expo-google-fonts", "bricolage-grotesque")
OUT = os.path.join(APP, "assets", "images")
SABLE, OR, WHITE = (20, 19, 18), (255, 210, 30), (255, 255, 255)
S = 3  # pixels per dp


def font(weight, size):
    return ImageFont.truetype(os.path.join(FONTS, weight, f"BricolageGrotesque_{weight}.ttf"), size * S)


def canvas(colour, w=170, h=170):
    img = Image.new("RGBA", (w * S, h * S), (0, 0, 0, 0))
    ImageDraw.Draw(img).rounded_rectangle((0, 0, w * S - 1, h * S - 1), radius=22 * S, fill=colour)
    return img


def flag_preview():
    # Argentina, on its colour field, like the small Flag of the Day widget.
    field = (117, 173, 223)
    img = canvas(field)
    d = ImageDraw.Draw(img)
    flag = Image.open(os.path.join(APP, "assets", "flags", "Countries", "Argentina.png")).convert("RGBA")
    fw = 138 * S
    flag = flag.resize((fw, round(fw * flag.height / flag.width)))
    x, y = 16 * S, 22 * S
    d.rectangle((x - 2 * S, y - 2 * S, x + flag.width + 2 * S, y + flag.height + 2 * S), fill=WHITE)
    img.paste(flag, (x, y), flag)
    dash, gap = 24 * S, 4 * S
    for i in range(5):
        dx = 16 * S + i * (dash + gap)
        d.rounded_rectangle((dx, 120 * S, dx + dash, 124 * S), radius=2 * S, fill=SABLE if i < 1 else SABLE + (77,))
    d.text((16 * S, 132 * S), "Argentina", font=font("800ExtraBold", 18), fill=SABLE)
    img.save(os.path.join(OUT, "widget-preview-flag.png"))


def streak_preview():
    img = canvas(OR)
    d = ImageDraw.Draw(img)
    d.ellipse((16 * S, 16 * S, 46 * S, 46 * S), fill=SABLE)
    # The widget's flame: Material Symbols "local_fire_department" (filled).
    symbols = ImageFont.truetype(os.path.join(APP, "node_modules", "@expo-google-fonts", "material-symbols",
                                              "400Regular_Filled", "MaterialSymbols_400Regular_Filled.ttf"), 18 * S)
    d.text((31 * S, 31 * S), chr(0xEF55), font=symbols, fill=OR, anchor="mm")
    tag = font("800ExtraBold", 10)
    d.rectangle((108 * S, 22 * S, 154 * S, 40 * S), fill=SABLE)
    d.text((114 * S, 25 * S), "DONE", font=tag, fill=WHITE)
    d.text((14 * S, 74 * S), "12", font=font("800ExtraBold", 54), fill=SABLE)
    d.text((16 * S, 138 * S), "Day streak", font=font("600SemiBold", 13), fill=SABLE)
    img.save(os.path.join(OUT, "widget-preview-streak.png"))


if __name__ == "__main__":
    flag_preview()
    streak_preview()
    print("wrote widget previews")
