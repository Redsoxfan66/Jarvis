"""Small, original geometric app icon, encoded as PNG using only the stdlib."""
from functools import lru_cache
import math
import struct
import zlib


def _chunk(kind, payload):
    data = kind + payload
    return struct.pack(">I", len(payload)) + data + struct.pack(">I", zlib.crc32(data))


@lru_cache(maxsize=3)
def app_icon(size):
    if size not in (180, 192, 512):
        raise ValueError("Unsupported icon size")
    rows = bytearray()
    for y in range(size):
        rows.append(0)
        for x in range(size):
            u = (x + 0.5) / size - 0.5
            v = (y + 0.5) / size - 0.5
            r = math.hypot(u, v)
            light = max(0, 1 - r / 0.62)
            color = (int(5 + 13*light), int(13 + 35*light), int(24 + 49*light))
            if any(abs(r - ring) < width for ring, width in ((0.36, 0.006), (0.30, 0.010), (0.245, 0.004))):
                color = (62, 169, 207)
            if r < 0.18:
                color = (17, 49, 70)
            for i, height in enumerate((0.045, 0.085, 0.13, 0.085, 0.045)):
                if abs(u - (i-2)*0.052) < 0.012 and abs(v) < height/2:
                    color = (151, 236, 255)
            rows.extend(color)
    return (b"\x89PNG\r\n\x1a\n"
            + _chunk(b"IHDR", struct.pack(">IIBBBBB", size, size, 8, 2, 0, 0, 0))
            + _chunk(b"IDAT", zlib.compress(rows, 9))
            + _chunk(b"IEND", b""))
