"""Reads and packs brush.bin and garden.bin, the shrubs that src/regions/pa/thicket.ts plants: one height in quarter metres for each square."""
import numpy as np


def pack(v, x0, z0):
    """Rows of squares: height and how many alike; a bare run takes a second byte for its length. The same as brush.bin."""
    out = bytearray(); q = v.ravel(); cut = np.flatnonzero(np.diff(q)) + 1; at = np.concatenate([[0], cut]); run = np.diff(np.concatenate([at, [q.size]]))
    for h, r in zip(q[at].tolist(), run.tolist()):
        m = 16 if h else 4096
        while r > 0: c = min(r, m); r -= c; c -= 1; out += bytes((h << 4 | c,)) if h else bytes((c >> 8, c & 255))
    return np.array([x0, z0, v.shape[1], v.shape[0]], '<i2').tobytes() + bytes(out)


def read(path):
    """The heights as rows of squares, and the place of the first one."""
    b = open(path, 'rb').read(); x0, z0, w, h = map(int, np.frombuffer(b[:8], '<i2')); v = np.zeros(w * h, 'u1'); q = b[8:]; i = k = 0
    while i < len(q):
        t = q[i] >> 4
        if t: e = k + (q[i] & 15) + 1; v[k:e] = t; k = e
        else: k += ((q[i] & 15) << 8 | q[i + 1]) + 1; i += 1
        i += 1
    assert k == w * h, path + ' is damaged'; return v.reshape(h, w), x0, z0
