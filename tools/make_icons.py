#!/usr/bin/env python3
"""Membuat ikon PWA Balesin (180, 192, 512 px)."""

import math
import os

from PIL import Image, ImageDraw, ImageFilter

OUT_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "icons")
os.makedirs(OUT_DIR, exist_ok=True)

ORANGE = (255, 122, 61)
ROSE = (255, 45, 85)
DOT = (255, 77, 46)


def gradient(size):
    """Gradient diagonal oranye -> rose, dibuat kecil lalu diperbesar."""
    small = Image.new("RGB", (96, 96))
    px = small.load()
    for y in range(96):
        for x in range(96):
            t = (x * 0.55 + y * 0.45) / 95
            t = min(1.0, max(0.0, t))
            px[x, y] = tuple(
                round(ORANGE[i] + (ROSE[i] - ORANGE[i]) * t) for i in range(3)
            )
    return small.resize((size, size), Image.BICUBIC)


def make_icon(size):
    scale = 4
    work = size * scale

    image = gradient(work).convert("RGBA")

    # Sorotan lembut di kanan atas
    glow = Image.new("L", (work, work), 0)
    ImageDraw.Draw(glow).ellipse(
        (work * 0.52, -work * 0.22, work * 1.18, work * 0.48), fill=70
    )
    glow = glow.filter(ImageFilter.GaussianBlur(work * 0.09))
    white = Image.new("RGBA", (work, work), (255, 255, 255, 255))
    image = Image.composite(white, image, glow)

    # Bayangan gelembung chat
    shadow = Image.new("RGBA", (work, work), (0, 0, 0, 0))
    draw = ImageDraw.Draw(shadow)
    draw.rounded_rectangle(
        (work * 0.215, work * 0.285, work * 0.785, work * 0.675),
        radius=work * 0.115,
        fill=(120, 18, 30, 130),
    )
    draw.polygon(
        [
            (work * 0.30, work * 0.64),
            (work * 0.255, work * 0.79),
            (work * 0.45, work * 0.665),
        ],
        fill=(120, 18, 30, 130),
    )
    shadow = shadow.filter(ImageFilter.GaussianBlur(work * 0.022))
    image.alpha_composite(shadow)

    # Gelembung chat putih
    bubble = Image.new("RGBA", (work, work), (0, 0, 0, 0))
    draw = ImageDraw.Draw(bubble)
    draw.rounded_rectangle(
        (work * 0.21, work * 0.26, work * 0.79, work * 0.655),
        radius=work * 0.115,
        fill=(255, 255, 255, 255),
    )
    draw.polygon(
        [
            (work * 0.30, work * 0.625),
            (work * 0.255, work * 0.775),
            (work * 0.445, work * 0.65),
        ],
        fill=(255, 255, 255, 255),
    )
    image.alpha_composite(bubble)

    # Tiga titik (sedang membalas)
    dot = ImageDraw.Draw(image)
    cy = work * 0.455
    radius = work * 0.042
    for dx in (-0.115, 0.0, 0.115):
        cx = work * (0.5 + dx)
        dot.ellipse((cx - radius, cy - radius, cx + radius, cy + radius), fill=DOT)

    image = image.resize((size, size), Image.LANCZOS)
    path = os.path.join(OUT_DIR, "icon-%d.png" % size)
    image.save(path, optimize=True)
    print("wrote", path)


if __name__ == "__main__":
    for icon_size in (512, 192, 180):
        make_icon(icon_size)
