#!/usr/bin/env python3
"""Generate the 512×512 TV Playa launcher icon (gold T on navy)."""

from __future__ import annotations

import pathlib
import struct
import zlib

WIDTH = HEIGHT = 512


def pixel(x: int, y: int) -> tuple[int, int, int, int]:
    cx, cy = WIDTH / 2, HEIGHT / 2
    dist = ((x - cx) ** 2 + (y - cy) ** 2) ** 0.5
    r, g, b = 7, 9, 15
    if dist < 220:
        r, g, b = 16, 20, 28
    if 188 < dist < 202:
        r, g, b = 244, 211, 138
    # T bar
    if 165 <= x <= 347 and 148 <= y <= 182:
        r, g, b = 244, 211, 138
    # T stem
    if 236 <= x <= 276 and 148 <= y <= 368:
        r, g, b = 244, 211, 138
    return r, g, b, 255


def chunk(tag: bytes, data: bytes) -> bytes:
    crc = zlib.crc32(tag + data) & 0xFFFFFFFF
    return struct.pack(">I", len(data)) + tag + data + struct.pack(">I", crc)


def write_png(path: pathlib.Path) -> None:
    raw = b"".join(
        b"\x00" + bytes(ch for x in range(WIDTH) for ch in pixel(x, y)) for y in range(HEIGHT)
    )
    ihdr = struct.pack(">IIBBBBB", WIDTH, HEIGHT, 8, 6, 0, 0, 0)
    png = b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", ihdr) + chunk(b"IDAT", zlib.compress(raw, 9)) + chunk(b"IEND", b"")
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(png)


if __name__ == "__main__":
    target = pathlib.Path(__file__).resolve().parents[1] / "public" / "icon.png"
    write_png(target)
    print(f"wrote {target}")
