"""Adds chimney smoke and mist to the land, and writes the files the game loads.

    python finish.py RENDER_DIR ART_DIR
"""

import json
import os
import random
import sys

from PIL import Image, ImageChops, ImageDraw, ImageEnhance, ImageFilter

src, out = sys.argv[1], sys.argv[2]
rng = random.Random(3)


def clouds(size, seed, cells):
    """Soft noise, light where the mist is thick."""
    r = random.Random(seed)
    total = Image.new('L', size, 0)
    for k, weight in ((cells, 0.6), (cells * 2, 0.3), (cells * 5, 0.18)):
        small = Image.new('L', (k, max(2, k * size[1] // size[0])))
        small.putdata([r.randrange(256) for _ in range(small.width * small.height)])
        total = ImageChops.add(total, small.resize(size, Image.BICUBIC).point(lambda v: int(v * weight)))
    return total


def land():
    im = Image.open(os.path.join(src, 'land.png')).convert('RGB')
    edge = 160
    scale = im.width / (1640 + 2 * edge)
    quarter = (im.width // 4, im.height // 4)
    smoke = Image.new('L', quarter, 0)
    for x, y in json.load(open(os.path.join(src, 'land.png.smoke.json'))):
        puffs = Image.new('L', quarter, 0)
        draw = ImageDraw.Draw(puffs)
        px, py = (x + edge) * scale / 4, (y + edge - 52) * scale / 4
        drift = rng.uniform(1.0, 1.7)
        for i in range(26):
            t = i / 25
            cx = px + scale * (t * 17 * drift + rng.gauss(0, 1.3 * t))
            cy = py - scale * (t**0.75 * 15 + rng.gauss(0, 0.9 * t))
            r = scale * (0.7 + 4.4 * t)
            draw.ellipse((cx - r, cy - r, cx + r, cy + r), fill=int(190 * (1 - t) ** 0.9))
        smoke = ImageChops.screen(smoke, puffs.filter(ImageFilter.GaussianBlur(1.1 * scale)))
    im.paste('#a79fb4', mask=smoke.resize(im.size, Image.BICUBIC).point(lambda v: int(v * 0.8)))
    mist = clouds(quarter, 5, 5).point(lambda v: max(0, v - 135)).resize(im.size, Image.BICUBIC)
    im.paste('#7f86b8', mask=mist.point(lambda v: int(v * 0.6)))
    # Light from the windows spreads a little.
    bright = im.resize(quarter).point(lambda v: max(0, v - 150) * 2).filter(ImageFilter.GaussianBlur(2.2 * scale))
    im = ImageChops.screen(im, bright.resize(im.size, Image.BICUBIC).point(lambda v: int(v * 0.55)))
    im = ImageEnhance.Color(im).enhance(1.05)
    # Fade into the page around the board.
    rim = int(120 * scale)
    keep = Image.new('L', im.size, 0)
    ImageDraw.Draw(keep).rectangle((rim // 2, rim // 2, im.width - rim // 2, im.height - rim // 2), fill=255)
    keep = keep.resize(quarter).filter(ImageFilter.GaussianBlur(rim / 4 / 4)).resize(im.size, Image.BICUBIC)
    Image.composite(im, Image.new('RGB', im.size, '#0c0f1b'), keep).save(
        os.path.join(out, 'land.webp'), quality=72, method=6
    )


def pieces():
    folder = os.path.join(src, 'pieces')
    for name in sorted(os.listdir(folder)):
        im = Image.open(os.path.join(folder, name)).convert('RGBA')
        im = im.crop(im.getchannel('A').point(lambda v: 255 if v > 20 else 0).getbbox())
        side = max(im.size)
        square = Image.new('RGBA', (side, side))
        square.paste(im, ((side - im.width) // 2, (side - im.height) // 2))
        size = 96 if name.startswith('cube') or name == 'beer.png' else 224
        square.resize((size, size), Image.LANCZOS).save(os.path.join(out, name.replace('.png', '.webp')), quality=82, method=6)


def views():
    for name in sorted(os.listdir(src)):
        if not (name.startswith('view-') and name.endswith('.png')):
            continue
        im = Image.open(os.path.join(src, name)).convert('RGB')
        w, h = im.size
        for x, y, r, depth in sorted(json.load(open(os.path.join(src, name.replace('.png', '.smoke.json')))), key=lambda s: -s[3]):
            plume = Image.new('L', (w // 2, h // 2), 0)
            draw = ImageDraw.Draw(plume)
            x, y, r = x * w / 2, y * h / 2, r * w / 2
            drift = rng.uniform(5, 9)
            for i in range(70):
                t = i / 69
                cx = x + r * (t**1.3 * drift * 1.6 + rng.gauss(0, 0.9 * t))
                cy = y - r * (t**0.8 * 9 + rng.gauss(0, 0.5 * t))
                q = r * (0.8 + 3.0 * t) * rng.uniform(0.7, 1.1)
                draw.ellipse((cx - q, cy - q, cx + q, cy + q), fill=int(215 * (1 - t) ** 0.8))
            plume = plume.filter(ImageFilter.GaussianBlur(max(0.8, r * 0.45)))
            plume = ImageChops.multiply(plume, clouds(plume.size, int(x) + 9, 22).point(lambda v: min(255, 90 + v)))
            near = depth < 26
            im.paste('#7d6675' if near else '#b98578', mask=plume.resize((w, h), Image.BICUBIC).point(lambda v: int(v * (0.72 if near else 0.4))))
        im.save(os.path.join(out, name.replace('.png', '.webp')), quality=74, method=6)


if __name__ == '__main__':
    os.makedirs(out, exist_ok=True)
    land()
    pieces()
    views()
