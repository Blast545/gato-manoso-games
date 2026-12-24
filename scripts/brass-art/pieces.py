"""The industries, goods and vehicles, each on a transparent ground.

    python pieces.py OUT_DIR [NAME ...]
"""

import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import kit
from kit import box, bricks, gable, glow, lathe, lump, mottled

SIZE = 384


def wood():
    return mottled('wood', '#7a4a1e', '#d79a4a', 5, 0.6, stretch=(0.6, 6, 6))


def oak():
    return mottled('oak', '#5a2f14', '#b06a30', 6, 0.5, stretch=(5, 5, 0.6))


def hoop():
    return mottled('hoop', '#22262c', '#6a727c', 3, 0.35, 0.9, 0.1)


def brass():
    return mottled('brass', '#a06a1c', '#f0bf5a', 3, 0.25, 1.0, 0.08)


def iron():
    return mottled('iron', '#1d2228', '#4d5661', 4, 0.42, 0.75, 0.2)


def coal():
    return mottled('coal', '#171b23', '#4c5768', 5, 0.24, 0.25, 0.6)


def brick():
    return bricks('brick', '#a8432c', '#c96745', '#d9b08c', 5.5)


def slate():
    return mottled('slate', '#3c5560', '#86a7ad', 5, 0.55, stretch=(1, 6, 1))


def cotton():
    wall, roof, lit = brick(), slate(), glow('lit', '#ff9a20', 1.1)
    stone = mottled('stone', '#a89a86', '#e2d6c0', 4)
    box(0, 0, 0, 2.5, 1.25, 1.35, wall)
    box(0, 0, 0, 2.62, 1.37, 0.12, stone)
    box(0, 0, 1.33, 2.62, 1.37, 0.08, stone)
    gable(0, 0, 1.4, 2.5, 1.25, 0.62, roof, hang=0.1, ends=wall)
    for i in range(5):
        for k in range(2):
            x, z = -0.98 + i * 0.49, 0.28 + k * 0.55
            box(x, -0.63, z, 0.26, 0.04, 0.38, lit, 0)
            box(x, -0.655, z - 0.04, 0.34, 0.06, 0.05, stone, 0.01)
            box(x, -0.655, z, 0.025, 0.03, 0.38, stone, 0)
    for i in range(2):
        for k in range(2):
            box(1.255, -0.28 + i * 0.56, 0.28 + k * 0.55, 0.04, 0.26, 0.38, lit, 0)
    for i in range(4):
        box(-0.85 + i * 0.57, -0.34, 1.62, 0.3, 0.03, 0.02, lit, 0, tilt=(0.78, 0))
    lathe(-0.95, 0.75, 0, [(0.3, 0), (0.21, 2.6), (0.29, 2.62), (0.29, 2.78), (0.22, 2.8)], wall, 20)
    lathe(-0.95, 0.75, 2.8, [(0.2, 0), (0.2, 0.01)], coal(), 20)


def goods():
    w, nail = wood(), hoop()
    dark = mottled('wood2', '#5d3614', '#a86d2e', 5, 0.6, stretch=(6, 6, 0.6))

    def crate():
        for i in range(4):
            box(0, 0, 0.04 + i * 0.36, 2.0, 1.4, 0.33, w, 0.025)
        for i in range(4):
            box(0, -0.525 + i * 0.35, 1.44, 2.08, 0.33, 0.09, w, 0.025)
        for sx in (-1, 1):
            for sy in (-1, 1):
                box(sx * 0.92, sy * 0.73, 0, 0.22, 0.1, 1.46, dark, 0.02)
                box(sx * 1.03, sy * 0.63, 0, 0.1, 0.22, 1.46, dark, 0.02)
            box(sx * 0.92, 0, 1.52, 0.2, 1.5, 0.08, dark, 0.02)
        for z0 in (0.02, 1.26):
            box(0, -0.74, z0, 1.7, 0.09, 0.2, dark, 0.02)
            box(1.04, 0, z0, 0.09, 1.1, 0.2, dark, 0.02)
        length = math.hypot(1.62, 1.04)
        brace = box(0, -0.74, 0.74, length, 0.07, 0.18, dark, 0.02)
        brace.rotation_euler[1] = -math.atan2(1.04, 1.62)
        for sx in (-1, 1):
            for k in (0.12, 1.36):
                box(sx * 0.92, -0.79, k, 0.06, 0.03, 0.06, nail, 0)

    kit.group(crate, 0.05, 0, 0, 0, 1.12)
    kit.group(crate, -0.2, 0.05, 1.8, 0.35, 0.62)


def pottery():
    wall = bricks('kiln', '#9d3f2a', '#c4603f', '#6b2f22', 7)
    band, fire = hoop(), glow('fire', '#ff6a00', 1.15)
    shed, roof = brick(), slate()
    lathe(
        0, 0, 0,
        [(1.0, 0), (1.08, 0.35), (1.06, 0.8), (0.92, 1.3), (0.66, 1.85), (0.45, 2.35), (0.36, 2.8), (0.35, 3.05), (0.43, 3.08), (0.43, 3.2), (0.33, 3.22)],
        wall,
    )
    lathe(0, 0, 3.22, [(0.31, 0), (0.31, 0.01)], coal())
    for z, r in ((0.5, 1.09), (1.05, 1.02), (1.6, 0.8)):
        lathe(0, 0, z, [(r, 0), (r, 0.06)], band)
    box(0.45, -0.95, 0, 0.55, 0.3, 0.72, band, 0.03, turn=0.44)
    box(0.47, -1.0, 0, 0.4, 0.3, 0.58, fire, 0.03, turn=0.44)
    box(-1.05, 0.35, 0, 1.0, 1.2, 0.75, shed)
    gable(-1.05, 0.35, 0.75, 1.0, 1.2, 0.45, roof, hang=0.08, ends=shed)
    box(-1.1, -0.27, 0.2, 0.3, 0.04, 0.32, glow('lit', '#ff9a20', 1.1), 0)
    clay = mottled('clay', '#b8d0d4', '#f2f4ee', 3, 0.2)
    pot = [(0.1, 0), (0.2, 0.12), (0.22, 0.26), (0.12, 0.42), (0.09, 0.5), (0.14, 0.56)]
    lathe(-0.45, -1.2, 0, pot, clay, 24)
    lathe(-0.9, -0.95, 0, [(r * 0.8, h * 0.8) for r, h in pot], mottled('clay2', '#355f86', '#6f9dc0', 3, 0.2), 24)


def coal_mine():
    body, rim, load = iron(), brass(), coal()
    plank = mottled('plank', '#4a3a2e', '#8f7355', 5, 0.7, stretch=(0.6, 5, 5))
    v = [(-1.0, -0.55, 0), (1.0, -0.55, 0), (1.0, 0.55, 0), (-1.0, 0.55, 0), (-1.3, -0.8, 1.05), (1.3, -0.8, 1.05), (1.3, 0.8, 1.05), (-1.3, 0.8, 1.05)]
    f = [(3, 2, 1, 0), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7), (4, 5, 6, 7)]
    kit.mesh(v, f, plank, 0.02, at=(0, 0, 0.62))
    lean = math.atan2(0.25, 1.05)
    for x in (-0.8, 0, 0.8):
        box(x, -0.56, 0.62, 0.12, 0.07, 1.08, body, 0.01, tilt=(lean, 0))
    for y in (-0.42, 0.42):
        o = box(1.02, y, 0.62, 0.07, 0.12, 1.08, body, 0.01)
        o.rotation_euler[1] = math.atan2(0.3, 1.05)
    for y in (-0.82, 0.82):
        box(0, y, 1.6, 2.74, 0.1, 0.12, rim, 0.02)
    for x in (-1.32, 1.32):
        box(x, 0, 1.6, 0.1, 1.72, 0.12, rim, 0.02)
    box(0, 0, 0.45, 2.3, 0.9, 0.18, body)
    for x in (-0.68, 0.68):
        for y in (-0.6, 0.6):
            lathe(x, y - 0.06, 0.34, [(0.34, 0), (0.34, 0.05), (0.28, 0.06), (0.28, 0.12)], body, 28, tilt=(math.pi / 2, 0, 0))
            lathe(x, y - 0.1, 0.34, [(0.09, 0), (0.09, 0.1)], rim, 16, tilt=(math.pi / 2, 0, 0))
    r = kit.rng(4)
    for _ in range(130):
        x, y = r.uniform(-1.12, 1.12), r.uniform(-0.62, 0.62)
        top = 0.62 * (1 - (x / 1.35) ** 2) * (1 - (y / 0.95) ** 2)
        lump(x, y, 1.62 + top * r.uniform(0.5, 1), r.uniform(0.15, 0.27), load, r)


def ironworks():
    """A blast furnace with its casting floor."""
    stone = bricks('furnace', '#6d5648', '#8d705a', '#3b2d27', 4.5)
    band, lava = hoop(), glow('lava', '#ff6200', 1.2)
    for z in range(3):
        s = 1.95 - z * 0.24
        box(0.15, 0.2, z * 0.62, s, s, 0.64, stone, 0.03)
        box(0.15, 0.2, z * 0.62 + 0.56, s + 0.06, s + 0.06, 0.07, band, 0.01)
    lathe(0.15, 0.2, 1.86, [(0.62, 0), (0.55, 0.75), (0.66, 0.78), (0.66, 0.92), (0.5, 0.93)], stone, 28)
    lathe(0.15, 0.2, 2.77, [(0.48, 0), (0.48, 0.04)], lava, 24)
    box(0.15, -0.8, 0, 0.95, 0.12, 0.95, band, 0.05)
    box(0.15, -0.84, 0, 0.72, 0.12, 0.78, lava, 0.04)
    box(0.15, -1.25, 0, 0.26, 0.85, 0.07, lava, 0.02)
    pig = mottled('pig', '#b84a10', '#ffa04a', 4, 0.35, 0.35, 0.2)
    for x, y, z in ((-1.0, -1.2, 0), (-1.0, -0.86, 0), (-1.0, -1.03, 0.24), (1.12, -1.12, 0), (1.12, -0.78, 0)):
        box(x, y, z, 0.75, 0.3, 0.23, pig, 0.05)
    lathe(-1.15, 0.75, 0, [(0.26, 0), (0.2, 2.6), (0.27, 2.62), (0.27, 2.75), (0.2, 2.76)], brick(), 20)
    lathe(-1.15, 0.75, 2.76, [(0.18, 0), (0.18, 0.01)], coal(), 20)
    box(-0.75, 0.45, 0, 0.9, 1.1, 0.9, brick())
    gable(-0.75, 0.45, 0.9, 0.9, 1.1, 0.4, slate(), hang=0.07, ends=brick())
    kit.lamp((0.15, -1.5, 0.5), 30, '#ff7a20')


BARREL = [(0.36, 0), (0.4, 0.04), (0.47, 0.3), (0.5, 0.6), (0.47, 0.9), (0.4, 1.16), (0.36, 1.2)]


def barrel(x, y, z, lying=None, s=1.0):
    """Standing on its end, or lying with its lid towards the angle `lying`."""
    tilt = None if lying is None else (math.pi / 2, 0, lying)
    put = lambda profile, mat: lathe(x, y, z, [(r * s, h * s) for r, h in profile], mat, 32, tilt=tilt)
    put(BARREL, oak())
    for h, r in ((0.05, 0.415), (0.27, 0.475), (0.86, 0.485), (1.07, 0.435)):
        put([(r, h), (r + 0.012, h + 0.04), (r, h + 0.09)], hoop())
    put([(0.33, 1.19), (0.33, 1.215)], mottled('lid', '#8a5426', '#d89a55', 6, 0.55, stretch=(1, 7, 1)))


def brewery():
    for x in (-0.95, 0.05, 1.05):
        barrel(x, 0.75, 0.5, 0)
    for x in (-0.45, 0.55):
        barrel(x, 0.72, 1.36, 0)
    barrel(-0.95, -1.05, 0)
    barrel(1.2, -0.95, 0, s=0.8)


def beer():
    barrel(0, 0, 0, s=2.2)


def cube_coal():
    box(0, 0, 0, 2, 2, 2, mottled('block', '#39424f', '#7d8b9e', 3, 0.3, 0.2, 0.3), 0.12)


def cube_iron():
    box(0, 0, 0, 2, 2, 2, mottled('orange', '#c4500f', '#ff9a3c', 2.5, 0.3, 0.35, 0.12), 0.12)


def boat():
    """A narrowboat, seen from the bank."""
    hull = mottled('hull', '#1a1412', '#4a352a', 4, 0.5)
    red, cream = mottled('red', '#8c2417', '#c8452e', 3, 0.45), mottled('cream', '#d8b06a', '#f8dfa6', 3, 0.5)
    v = [(-2.0, -0.42, 0), (1.7, -0.42, 0), (2.5, 0, 0.12), (1.7, 0.42, 0), (-2.0, 0.42, 0), (-2.1, -0.55, 0.55), (1.7, -0.55, 0.55), (2.8, 0, 0.8), (1.7, 0.55, 0.55), (-2.1, 0.55, 0.55)]
    f = [(4, 3, 2, 1, 0), (0, 1, 6, 5), (1, 2, 7, 6), (2, 3, 8, 7), (3, 4, 9, 8), (4, 0, 5, 9), (5, 6, 7, 8, 9)]
    kit.mesh(v, f, hull, 0.02)
    box(-1.3, 0, 0.55, 1.3, 0.85, 0.6, red)
    box(-1.3, 0, 1.13, 1.45, 1.0, 0.09, cream)
    for x in (-1.65, -1.2):
        box(x, -0.44, 0.72, 0.24, 0.03, 0.26, glow('lit', '#ff9a20', 1.1), 0)
    lathe(-0.85, 0, 1.2, [(0.1, 0), (0.09, 0.5), (0.13, 0.52), (0.13, 0.6)], iron(), 16)
    r = kit.rng(2)
    for _ in range(50):
        x = r.uniform(-0.45, 1.6)
        lump(x, r.uniform(-0.36, 0.36), 0.55 + r.uniform(0, 0.28), 0.17, coal(), r)


def train():
    body, trim, red = mottled('green', '#143a2c', '#2f6b50', 3, 0.35, 0.3, 0.05), brass(), mottled('red', '#8c2417', '#c8452e', 3, 0.45)
    black = iron()
    box(0, 0, 0.45, 3.6, 0.9, 0.18, red)
    lathe(-0.75, 0, 1.15, [(0.5, 0), (0.5, 2.2), (0.42, 2.32)], body, 32, tilt=(0, math.pi / 2, 0))
    for x in (-0.5, 0.2, 0.9, 1.42):
        lathe(x, 0, 1.15, [(0.515, 0), (0.515, 0.07)], trim, 32, tilt=(0, math.pi / 2, 0))
    box(-1.3, 0, 0.6, 0.95, 1.0, 1.15, body)
    box(-1.3, 0, 1.75, 1.2, 1.2, 0.1, black)
    box(-1.3, -0.51, 1.15, 0.5, 0.03, 0.4, glow('lit', '#ff9a20', 1.1), 0)
    lathe(1.15, 0, 1.55, [(0.16, 0), (0.14, 0.75), (0.26, 0.95), (0.26, 1.05)], black, 24)
    lathe(0.25, 0, 1.55, [(0.2, 0), (0.2, 0.25), (0.1, 0.42)], trim, 24)
    for x, w in ((-1.2, 0.42), (-0.3, 0.52), (0.75, 0.52), (1.45, 0.3)):
        lathe(x, -0.5, w, [(w, 0), (w, 0.06), (w * 0.82, 0.07), (w * 0.82, 0.12)], red, 28, tilt=(math.pi / 2, 0, 0))
        lathe(x, -0.52, w, [(w * 0.2, 0), (w * 0.2, 0.13)], trim, 16, tilt=(math.pi / 2, 0, 0))
    box(0.2, -0.64, 0.48, 1.3, 0.05, 0.08, trim, 0.01)


#  name: (model, centre height, view width, how far the view is turned)
PIECES = {
    'cotton': (cotton, 1.25, 4.6, 0.6),
    'goods': (goods, 1.3, 4.1, 0.6),
    'pottery': (pottery, 1.3, 4.1, 0.25),
    'coal': (coal_mine, 1.05, 3.9, 0.6),
    'iron': (ironworks, 1.3, 4.6, 0.45),
    'brewery': (brewery, 0.95, 3.9, 0.4),
    'beer': (beer, 1.3, 3.3, 0.5),
    'cube-coal': (cube_coal, 0.95, 3.7, 0.7),
    'cube-iron': (cube_iron, 0.95, 3.7, 0.7),
    'boat': (boat, 0.6, 5.0, 0.35),
    'train': (train, 1.1, 4.4, 0.35),
}


def main():
    out, names = sys.argv[1], sys.argv[2:] or list(PIECES)
    for name in names:
        model, height, view, turn = PIECES[name]
        kit.reset(SIZE, SIZE, 96, transparent=True, exposure=0.35)
        kit.sky('#9db4d8', 0.55)
        model()
        up = 0.62
        at = (10 * math.sin(turn) * math.cos(up), -10 * math.cos(turn) * math.cos(up), 10 * math.sin(up) + height)
        kit.camera(at, (0, 0, height), ortho=view)
        kit.area((-5, -6, 8), (0, 0, 1), 3, 900, '#ffe2b0')
        kit.area((7, -1, 3), (0, 0, 1), 3, 260, '#8fb4ff')
        kit.area((1, 7, 6), (0, 0, 1.5), 3, 500, '#ffb066')
        kit.render(os.path.join(out, f'{name}.png'))


if __name__ == '__main__':
    main()
