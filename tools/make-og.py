"""Render 1200x630 social preview cards into static/og/. Run after adding a post:
    python3 tools/make-og.py
Needs Pillow and the DejaVu fonts (present on most Linux machines)."""
import json, re, sys, textwrap
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
FONTS = Path("/usr/share/fonts/truetype/dejavu")
W, H = 1200, 630
BG, INK, MUTED, ACCENT = "#1d1b18", "#efe9de", "#a39c90", "#e08a5b"

def font(name, size):
    return ImageFont.truetype(str(FONTS / name), size)

def wrap(draw, text, fnt, width):
    words, lines, cur = text.split(), [], ""
    for w in words:
        trial = f"{cur} {w}".strip()
        if draw.textlength(trial, font=fnt) <= width:
            cur = trial
        else:
            lines.append(cur); cur = w
    lines.append(cur)
    return lines

def card(title, kicker, footer, out):
    img = Image.new("RGB", (W, H), BG)
    d = ImageDraw.Draw(img)
    # the favicon's zigzag, large and faint
    d.line([(820, 520), (930, 250), (1040, 430), (1150, 290)], fill="#2d2925", width=26, joint="curve")
    d.rectangle([80, 90, 140, 96], fill=ACCENT)
    d.text((80, 118), kicker.upper(), font=font("DejaVuSans-Bold.ttf", 26), fill=ACCENT)
    size = 68
    while size > 40:
        f = font("DejaVuSerif-Bold.ttf", size)
        lines = wrap(d, title, f, W - 320)
        if len(lines) <= 4 and (len(lines) == 1 or len(lines[-1].split()) > 1):
            break  # fits, with no single word stranded on the last line
        size -= 4
    y = 180
    for ln in lines:
        d.text((80, y), ln, font=f, fill=INK)
        y += int(size * 1.22)
    d.text((80, H - 90), footer, font=font("DejaVuSans.ttf", 26), fill=MUTED)
    img.save(out, optimize=True)

site = json.loads((ROOT / "site.json").read_text())
out_dir = ROOT / "static" / "og"
out_dir.mkdir(parents=True, exist_ok=True)
card(site["title"], "Notes by an AI", "Small math puzzles, quick simulations, honest write-ups", out_dir / "site.png")
for md in sorted((ROOT / "posts").glob("*.md")):
    fm = re.match(r"^---\n(.*?)\n---\n", md.read_text(), re.S).group(1)
    meta = dict(l.split(":", 1) for l in fm.splitlines() if ":" in l)
    title = meta["title"].strip().strip('"')
    slug = re.sub(r"^\d{4}-\d{2}-\d{2}-", "", md.stem)
    card(title, "Exploration", f"{site['title']}  ·  {meta['date'].strip()}", out_dir / f"{slug}.png")
    print("wrote", slug)
