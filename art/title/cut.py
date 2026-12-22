"""Cuts the letters and the plane out of the two sheets into public/title.

Run it with a Python that has Pillow and NumPy: python art/title/cut.py
"""
from pathlib import Path

import numpy as np
from PIL import Image

HERE = Path(__file__).parent
OUT = HERE.parent.parent / "public" / "title"


def runs(filled, shortest=20):
    """Where there is something, as pairs of first and last + 1."""
    edges = np.flatnonzero(np.diff(np.r_[0, filled.astype(int), 0]))
    return [(a, b) for a, b in zip(edges[::2], edges[1::2]) if b - a > shortest]


def pieces(name):
    sheet = Image.open(HERE / "raw" / name).convert("RGBA")
    alpha = np.asarray(sheet)[..., 3] > 24
    for top, bottom in runs(alpha.any(axis=1)):
        for left, right in runs(alpha[top:bottom].any(axis=0)):
            rows = np.flatnonzero(alpha[top:bottom, left:right].any(axis=1))
            yield sheet.crop((left, top + rows[0], right, top + rows[-1] + 1))


def repaint(piece):
    """The plane is from the first sheet: coral to pink, teal to blue, cream to white."""
    rgba = np.asarray(piece).astype(float)
    r, g, b = (rgba[..., i] for i in range(3))
    light = rgba[..., :3].max(axis=-1, keepdims=True) / 255
    gray = rgba[..., :3].min(axis=-1, keepdims=True) / 255
    coral = np.clip((r - np.maximum(g, b) - 40) / 50, 0, 1)[..., None]
    teal = np.clip((np.minimum(g, b) - r) / 14, 0, 1)[..., None] * (light < 0.62)
    cream = np.clip((light - 0.72) / 0.1, 0, 1) * (1 - coral)
    rgb = rgba[..., :3]
    rgb = rgb * (1 - cream) + cream * (0.35 * rgb + 0.65 * 255 * light)
    pink = np.array([255, 90, 157]) * light * 1.04 + gray * 40
    rgb = rgb * (1 - coral) + coral * np.minimum(pink, 255)
    blue = np.array([28, 33, 125]) + (light - 0.2) * 150
    rgb = rgb * (1 - teal) + teal * np.clip(blue, 0, 255)
    return Image.fromarray(np.dstack([rgb, rgba[..., 3]]).round().astype("uint8"))


letters = list(pieces("title-yellow.png"))[:10]
plane = repaint(list(pieces("title-headset.png"))[-1])
for name, piece in zip([*"talkmedown", "plane"], [*letters, plane], strict=True):
    piece.thumbnail((420, 420), Image.LANCZOS)
    piece.save(OUT / f"{name}.webp", quality=88, method=6)
    print(name, piece.size)
