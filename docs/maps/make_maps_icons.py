"""Make the SocialCall map icons (pin + line glyph) and a mockup on a Maps screenshot."""
import math
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageFont

SHOT = Path(sys.argv[1])
OUT = Path(sys.argv[2])
OUT.mkdir(parents=True, exist_ok=True)

GREEN = (47, 107, 78)  # #2F6B4E, the app's brand green
GREEN_HEX = "#2F6B4E"
GREY = (94, 94, 94)  # Maps secondary text colour, sampled from the screenshot
SS = 8  # supersampling factor

PETAL_SVG = "M5.4 0C9 -3.6 14.5 -3.9 19 0C14.5 3.9 9 3.6 5.4 0Z"


def cubic(p0, p1, p2, p3, n=40):
    return [
        (
            (1 - t) ** 3 * p0[0] + 3 * (1 - t) ** 2 * t * p1[0] + 3 * (1 - t) * t**2 * p2[0] + t**3 * p3[0],
            (1 - t) ** 3 * p0[1] + 3 * (1 - t) ** 2 * t * p1[1] + 3 * (1 - t) * t**2 * p2[1] + t**3 * p3[1],
        )
        for t in (i / n for i in range(n + 1))
    ]


def petal(cx, cy, angle_deg, scale):
    pts = cubic((5.4, 0), (9, -3.6), (14.5, -3.9), (19, 0)) + cubic((19, 0), (14.5, 3.9), (9, 3.6), (5.4, 0))
    a = math.radians(angle_deg)
    ca, sa = math.cos(a), math.sin(a)
    return [(cx + scale * (x * ca - y * sa), cy + scale * (x * sa + y * ca)) for x, y in pts]


def tf(pts, k, dx=0, dy=0):
    return [(x * k + dx, y * k + dy) for x, y in pts]


def circle(d, c, r, k, **kw):
    d.ellipse([(c[0] - r) * k, (c[1] - r) * k, (c[0] + r) * k, (c[1] + r) * k], **kw)


# ---------- Pin: 48 x 64 units ----------
def pin_outline():
    # Teardrop: tip at (24,TIP), circle centre (24,22) r=20.
    left = cubic((24, TIP), (21, 45), (4, 37), (4, 22))
    arc = [(24 - 20 * math.cos(math.pi * i / 60), 22 - 20 * math.sin(math.pi * i / 60)) for i in range(61)]
    right = cubic((44, 22), (44, 37), (27, 45), (24, TIP))
    return left + arc + right


PIN_W, PIN_H = 48, 56
TIP = 51
WHEEL_IN_PIN = 0.8


def render_pin(px_w):
    """Render the pin at px_w pixels wide, with a soft shadow, RGBA."""
    k = px_w / PIN_W * SS
    W, H = int(PIN_W * k), int(PIN_H * k)
    pad = int(4 * k)
    img = Image.new("RGBA", (W + 2 * pad, H + 2 * pad), (0, 0, 0, 0))
    outline = tf(pin_outline(), k, pad, pad)

    shadow = Image.new("L", img.size, 0)
    ImageDraw.Draw(shadow).polygon(tf(pin_outline(), k, pad, pad + 1.2 * k), fill=90)
    shadow = shadow.filter(ImageFilter.GaussianBlur(1.6 * k))
    img.paste((0, 0, 0, 255), (0, 0), shadow)

    d = ImageDraw.Draw(img)
    d.line(outline + [outline[0]], fill="white", width=int(3 * 2 * k / 2) * 2, joint="curve")
    d.polygon(outline, fill=GREEN)
    c = (24 * k + pad, 22 * k + pad)
    for i in range(6):
        d.polygon(petal(c[0], c[1], -90 + 60 * i, WHEEL_IN_PIN * k), fill="white")
    s = WHEEL_IN_PIN * k
    d.ellipse([c[0] - 4.3 * s, c[1] - 4.3 * s, c[0] + 4.3 * s, c[1] + 4.3 * s], fill="white")
    d.ellipse([c[0] - 2 * s, c[1] - 2 * s, c[0] + 2 * s, c[1] + 2 * s], fill=GREEN)
    small = img.resize((img.width // SS, img.height // SS), Image.LANCZOS)
    return small, pad // SS  # pad tells where the 48x64 box starts


def pin_svg():
    petals = "".join(
        f'<path transform="translate(24 22) scale({WHEEL_IN_PIN}) rotate({-90 + 60 * i})" d="{PETAL_SVG}" fill="#fff"/>'
        for i in range(6)
    )
    return (
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="-2 -2 52 56" width="52" height="56">'
        '<path d="M24 51C21 45 4 37 4 22A20 20 0 1 1 44 22C44 37 27 45 24 51Z" '
        f'fill="{GREEN_HEX}" stroke="#fff" stroke-width="3" stroke-linejoin="round" paint-order="stroke"/>'
        f"{petals}"
        f'<circle cx="24" cy="22" r="{4.3 * WHEEL_IN_PIN:.2f}" fill="#fff"/>'
        f'<circle cx="24" cy="22" r="{2 * WHEEL_IN_PIN:.2f}" fill="{GREEN_HEX}"/>'
        "</svg>\n"
    )


# ---------- Line glyph: 24 x 24, 2-unit stroke, one colour ----------
G_RING_R = 9.5
G_SCALE = 0.42  # petals run 5.4..19 in the 48 grid -> about 2.3..8.0 here
G_HUB = 1.6


def render_glyph(px, color):
    k = px / 24 * SS
    img = Image.new("RGBA", (int(24 * k), int(24 * k)), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    c = (12 * k, 12 * k)
    d.ellipse(
        [c[0] - (G_RING_R + 1) * k, c[1] - (G_RING_R + 1) * k, c[0] + (G_RING_R + 1) * k, c[1] + (G_RING_R + 1) * k],
        outline=color,
        width=int(2 * k),
    )
    for i in range(6):
        d.polygon(petal(c[0], c[1], -90 + 60 * i, G_SCALE * k), fill=color)
    d.ellipse([c[0] - G_HUB * k, c[1] - G_HUB * k, c[0] + G_HUB * k, c[1] + G_HUB * k], fill=color)
    return img.resize((px, px), Image.LANCZOS)


def glyph_svg():
    petals = "".join(
        f'<path transform="translate(12 12) scale({G_SCALE}) rotate({-90 + 60 * i})" d="{PETAL_SVG}"/>'
        for i in range(6)
    )
    return (
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24" fill="currentColor">'
        f'<circle cx="12" cy="12" r="{G_RING_R}" fill="none" stroke="currentColor" stroke-width="2"/>'
        f"{petals}"
        f'<circle cx="12" cy="12" r="{G_HUB}"/>'
        "</svg>\n"
    )


# ---------- write icon files ----------
(OUT / "socialcall-map-pin.svg").write_text(pin_svg())
(OUT / "socialcall-map-glyph.svg").write_text(glyph_svg())
for w in (48, 96, 192):
    render_pin(w)[0].save(OUT / f"socialcall-map-pin-{w}.png")
for px in (24, 48, 96):
    render_glyph(px, GREEN).save(OUT / f"socialcall-map-glyph-{px}.png")
    render_glyph(px, GREY).save(OUT / f"socialcall-map-glyph-grey-{px}.png")

# ---------- mockup ----------
shot = Image.open(SHOT).convert("RGBA")
f = shot.width / 1186  # display -> original pixels
PIN_PX = 80  # pin width in screenshot pixels; Maps' own pins are about this size
pin, pad = render_pin(PIN_PX)
k = PIN_PX / PIN_W


def drop_pin(display_xy):
    tip_x, tip_y = display_xy[0] * f, display_xy[1] * f
    x = int(tip_x - (24 * k + pad))
    y = int(tip_y - (TIP * k + pad))
    shot.alpha_composite(pin, (x, y))


# Unlabelled pins on open ground between existing places.
drop_pin((690, 700))
drop_pin((470, 1000))
drop_pin((1035, 1210))

# Details row: "14 min  ·  (wheel) Pads, tampons"
d = ImageDraw.Draw(shot)
font = ImageFont.truetype("/System/Library/Fonts/SFNS.ttf", 41)
row_cy = 1746
x = 268
d.text((x, row_cy), "·", font=font, fill=GREY, anchor="lm")
x += 34
g = render_glyph(46, GREEN)
shot.alpha_composite(g, (x, row_cy - 23))
x += 46 + 12
d.text((x, row_cy), "Pads · tampons", font=font, fill=GREY, anchor="lm")

# Side panel explaining the proposal.
panel_w = 760
canvas = Image.new("RGBA", (shot.width + panel_w, shot.height), (255, 255, 255, 255))
canvas.alpha_composite(shot, (0, 0))
cd = ImageDraw.Draw(canvas)
cd.line([(shot.width, 0), (shot.width, shot.height)], fill=(220, 220, 220), width=2)
L = shot.width + 70
h1 = ImageFont.truetype("/System/Library/Fonts/SFNS.ttf", 56)
body = ImageFont.truetype("/System/Library/Fonts/SFNS.ttf", 36)
small = ImageFont.truetype("/System/Library/Fonts/SFNS.ttf", 30)
y = 140
cd.text((L, y), "SocialCall on maps", font=h1, fill=(32, 33, 36))
y += 80
cd.text((L, y), "Concept mockup. Not a Google feature.", font=small, fill=(120, 120, 120))
y += 120


def wrap(text, font, width):
    words, lines, cur = text.split(), [], ""
    for w in words:
        t = (cur + " " + w).strip()
        if cd.textlength(t, font=font) <= width:
            cur = t
        else:
            lines.append(cur)
            cur = w
    lines.append(cur)
    return lines


def block(icon, title, text):
    global y
    canvas.alpha_composite(icon, (L, y))
    tx = L + 150
    cd.text((tx, y + 4), title, font=body, fill=(32, 33, 36))
    yy = y + 56
    for line in wrap(text, small, panel_w - 70 - 150 - 40):
        cd.text((tx, yy), line, font=small, fill=(95, 99, 104))
        yy += 42
    y = max(y + icon.height, yy) + 90


big_pin, _ = render_pin(110)
block(big_pin, "Map pin", "Marks a place where people have reported free pads or tampons in the last week.")
block(render_glyph(110, GREEN), "Details icon", "Sits in a place's details row, like the bike time, and says what is stocked.")
block(render_glyph(110, GREY), "One-colour icon", "Single-colour version for providers that draw amenity icons in their own colour.")
cd.text(
    (L, y),
    "Any map provider may use the wheel,",
    font=small,
    fill=(95, 99, 104),
)
cd.text((L, y + 42), "unchanged, to show SocialCall reports.", font=small, fill=(95, 99, 104))

canvas.convert("RGB").save(OUT / "socialcall-maps-mockup.png", optimize=True)
print("done", sorted(p.name for p in OUT.iterdir()))
