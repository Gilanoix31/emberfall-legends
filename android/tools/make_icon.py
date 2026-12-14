#!/usr/bin/env python3
"""Generate the Emberfall Legends launcher icon (no PIL).

Dark tile, gold shield outline, ember flame in warm bands. Pure PNG via zlib.
"""
import math
import os
import struct
import zlib

SIZE = 192
SS = 4  # supersampling

BG = (10, 7, 18)
SHIELD_FILL = (21, 15, 32)
GOLD = (240, 194, 116)
GOLD_DIM = (120, 91, 49)
FLAME = [
    (0.00, (255, 214, 145)),
    (0.35, (255, 154, 70)),
    (0.72, (255, 122, 61)),
    (1.00, (178, 59, 255)),
]


def mix(a, b, t):
    return tuple(int(a[i] + (b[i] - a[i]) * t) for i in range(3))


def flame_color(t):
    t = max(0.0, min(1.0, t))
    for i in range(len(FLAME) - 1):
        p0, c0 = FLAME[i]
        p1, c1 = FLAME[i + 1]
        if t <= p1:
            return mix(c0, c1, (t - p0) / max(1e-6, p1 - p0))
    return FLAME[-1][1]


def shield(x, y):
    """Signed inside test for a pointed shield (top wide, bottom point)."""
    if y < 26:
        return False
    if y <= 92:
        half = 60 - (y - 26) * 0.06
        return abs(x - 96) <= half
    # lower half narrows to the point at (96, 180)
    t = (y - 92) / 88.0
    half = 56 * (1 - t) ** 1.35 + 2
    return abs(x - 96) <= half


def flame(x, y):
    """Two-lobed ember flame, inside the shield."""
    cx = 96
    # main teardrop body
    if 52 <= y <= 146:
        t = (y - 52) / 94.0
        half = 7 + 30 * math.sin(math.pi * min(1.0, t * 1.12)) ** 0.8
        # narrow at the very top, widest near the base
        half *= 0.55 + 0.45 * t
        if abs(x - cx) <= half * (1 - 0.25 * max(0, t - 0.72)):
            # cut a notch so the flame splits into two tongues
            if not (y < 82 and abs(x - cx) < 4 + (82 - y) * 0.15):
                return True
    # side tongues
    for sx, sy, h, w in ((72, 104, 50, 9), (120, 104, 50, 9)):
        t = (y - sy) / h
        if 0 <= t <= 1:
            half = w * (1 - t) ** 0.7
            if abs(x - sx) <= half:
                return True
    return False


def ember_sparks(x, y):
    for cx, cy, r in ((58, 52, 2.2), (138, 46, 1.8), (74, 164, 1.6), (122, 170, 2.0)):
        if (x - cx) ** 2 + (y - cy) ** 2 <= r * r:
            return True
    return False


def sample(x, y):
    glow = max(0.0, 1 - math.hypot(x - 96, y - 100) / 150)
    bg = mix(BG, (56, 28, 46), glow * 0.55)
    if abs(x - 96) <= 84 and 16 <= y <= 180:
        # outer shield stroke
        if shield(x, y):
            if not shield(x + 4, y) or not shield(x - 4, y) or not shield(x, y + 4) or not shield(x, y - 4):
                return GOLD
            if not shield(x + 8, y) or not shield(x - 8, y) or not shield(x, y + 8) or not shield(x, y - 8):
                return GOLD_DIM
            if flame(x, y):
                t = (y - 50) / 100.0
                return flame_color(t)
            return SHIELD_FILL
    if ember_sparks(x, y):
        return (255, 179, 92)
    return bg


rows = []
for py in range(SIZE):
    row = bytearray([0])
    for px in range(SIZE):
        r = g = b = 0
        for sy in range(SS):
            for sx in range(SS):
                c = sample(px + (sx + 0.5) / SS, py + (sy + 0.5) / SS)
                r += c[0]
                g += c[1]
                b += c[2]
        n = SS * SS
        row += bytes((r // n, g // n, b // n, 255))
    rows.append(bytes(row))

raw = b"".join(rows)


def chunk(tag, data):
    return (struct.pack(">I", len(data)) + tag + data
            + struct.pack(">I", zlib.crc32(tag + data) & 0xFFFFFFFF))


png = (b"\x89PNG\r\n\x1a\n"
       + chunk(b"IHDR", struct.pack(">IIBBBBB", SIZE, SIZE, 8, 6, 0, 0, 0))
       + chunk(b"IDAT", zlib.compress(raw, 9))
       + chunk(b"IEND", b""))

out = os.path.join(os.path.dirname(os.path.abspath(__file__)),
                   "..", "res", "mipmap-xxhdpi", "ic_launcher.png")
os.makedirs(os.path.dirname(out), exist_ok=True)
with open(out, "wb") as f:
    f.write(png)
print(f"wrote {out} ({len(png)} bytes)")
