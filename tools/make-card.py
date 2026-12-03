"""Project card for the GitHub profile README. See DESIGN.md.

Usage:
  python3 tools/make-card.py --icon assets/icons/foo.png --title "Foo" \
    --subtitle "One short line." --tags "Firefox,Privacy" --accent F07800 --out assets/foo.png
"""
import argparse
from PIL import Image, ImageDraw, ImageFilter, ImageFont

WIDTH, HEIGHT = 1200, 400
BACKGROUND = (17, 17, 19)
FONT = "/System/Library/Fonts/HelveticaNeue.ttc"  # index 1 = Bold, 0 = Regular
ICON_SIZE = 200
TEXT_LEFT = 340


def hex_to_rgb(hex_color):
    return tuple(int(hex_color[index:index + 2], 16) for index in (0, 2, 4))


def lighten(color, amount=0.25):
    return tuple(round(channel + (255 - channel) * amount) for channel in color)


def parse_args():
    parser = argparse.ArgumentParser()
    parser.add_argument("--icon", required=True)
    parser.add_argument("--title", required=True)
    parser.add_argument("--subtitle", required=True)
    parser.add_argument("--tags", default="")
    parser.add_argument("--accent", default="F07800", help="hex, no #")
    parser.add_argument("--out", required=True)
    return parser.parse_args()


def draw_glow(card, accent):
    glow = Image.new("L", (WIDTH, HEIGHT), 0)
    ImageDraw.Draw(glow).ellipse((-40, -60, 400, 460), fill=110)
    card.paste(Image.new("RGB", (WIDTH, HEIGHT), accent), (0, 0), glow.filter(ImageFilter.GaussianBlur(80)))


def draw_icon(card, icon_path):
    icon = Image.open(icon_path).convert("RGB").resize((ICON_SIZE, ICON_SIZE), Image.LANCZOS)
    # Supersampled mask for smooth rounded corners (22% radius); also hides white corners in the source
    big = ICON_SIZE * 4
    mask = Image.new("L", (big, big), 0)
    ImageDraw.Draw(mask).rounded_rectangle((4, 4, big - 4, big - 4), round(big * 0.22), fill=255)
    card.paste(icon, (80, (HEIGHT - ICON_SIZE) // 2), mask.resize((ICON_SIZE, ICON_SIZE), Image.LANCZOS))


def draw_text(draw, title, subtitle):
    title_font = ImageFont.truetype(FONT, 64, index=1)
    while draw.textlength(title, font=title_font) > WIDTH - TEXT_LEFT - 60 and title_font.size > 36:
        title_font = ImageFont.truetype(FONT, title_font.size - 2, index=1)
    draw.text((TEXT_LEFT, 110), title, font=title_font, fill="white")
    draw.text((TEXT_LEFT + 2, 196), subtitle, font=ImageFont.truetype(FONT, 28, index=0), fill=(190, 190, 196))


def draw_tags(draw, tags, accent):
    tag_font = ImageFont.truetype(FONT, 22, index=1)
    left = TEXT_LEFT + 2
    for tag in [tag.strip() for tag in tags.split(",") if tag.strip()]:
        tag_width = draw.textlength(tag, font=tag_font)
        draw.rounded_rectangle((left, 256, left + tag_width + 28, 292), 18, outline=accent, width=2)
        draw.text((left + 14, 262), tag, font=tag_font, fill=lighten(accent))
        left += tag_width + 42


def main():
    args = parse_args()
    accent = hex_to_rgb(args.accent)
    card = Image.new("RGB", (WIDTH, HEIGHT), BACKGROUND)
    draw_glow(card, accent)
    draw_icon(card, args.icon)
    draw = ImageDraw.Draw(card)
    draw_text(draw, args.title, args.subtitle)
    draw_tags(draw, args.tags, accent)
    card.save(args.out, optimize=True)


if __name__ == "__main__":
    main()
