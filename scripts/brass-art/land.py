"""The country under the map: towns, fields, woods and rivers on a moonlit night.

    python land.py LAYOUT.json OUT.png [SCALE]

LAYOUT.json comes from `layout.ts`; the houses keep clear of everything the
game draws on top.
"""

import json
import math
import os
import re
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
import kit

LAYOUT = json.load(open(sys.argv[1]))
OUT = sys.argv[2]
SCALE = float(sys.argv[3]) if len(sys.argv) > 3 else 1.0
W, H, EDGE = LAYOUT['width'], LAYOUT['height'], 160
TILT = math.radians(42)
UNIT = 100
rng = kit.rng(7)


def ground(x, y):
    """The spot on the ground that is seen at a point of the map."""
    return (x - W / 2) / UNIT, -(y - H / 2) / UNIT / math.cos(TILT)


# ------------------------------------------------------- where nothing may stand

ROADS = []
for d in LAYOUT['routes']:
    main, *branch = d[1:].split('M')
    n = [float(v) for v in re.findall(r'-?[\d.]+', main)]
    for i in range(61):
        t = i / 60
        ROADS.append(tuple((1 - t) ** 2 * n[k] + 2 * t * (1 - t) * n[2 + k] + t * t * n[4 + k] for k in (0, 1)))
    for b in branch:
        n = [float(v) for v in re.findall(r'-?[\d.]+', b)]
        ROADS += [(n[0] + (n[2] - n[0]) * i / 30, n[1] + (n[3] - n[1]) * i / 30) for i in range(31)]
BOXES = [*LAYOUT['towns'], LAYOUT['market']]


def free(x, y, room):
    if any(b['x'] - room < x < b['x'] + b['w'] + room and b['y'] - room < y < b['y'] + b['h'] + 34 + room for b in BOXES):
        return False
    return all((x - a) ** 2 + (y - b) ** 2 > (room + 14) ** 2 for a, b in ROADS)


scene = kit.reset(int((W + 2 * EDGE) * SCALE), int((H + 2 * EDGE) * SCALE), 72, exposure=0.2)
kit.sky('#6f7cc4', 0.75)
kit.sun((-6, 3, 7), 2.7, '#b3c0ff', 0.05)

# ------------------------------------------------------------------- the land


def fields(tree, shader):
    n = tree.nodes
    coord = n.new('ShaderNodeTexCoord')
    warp = n.new('ShaderNodeTexNoise')
    warp.inputs['Scale'].default_value = 0.6
    mix = n.new('ShaderNodeVectorMath')
    mix.operation = 'ADD'
    tree.links.new(coord.outputs['Object'], warp.inputs['Vector'])
    tree.links.new(coord.outputs['Object'], mix.inputs[0])
    tree.links.new(warp.outputs[1], mix.inputs[1])
    plots = n.new('ShaderNodeTexVoronoi')
    plots.inputs['Scale'].default_value = 1.5
    hedges = n.new('ShaderNodeTexVoronoi')
    hedges.feature = 'DISTANCE_TO_EDGE'
    hedges.inputs['Scale'].default_value = 1.5
    strips = n.new('ShaderNodeMapping')
    strips.inputs['Scale'].default_value = (1, 2.1, 1)
    strips.inputs['Rotation'].default_value = (0, 0, 0.5)
    tree.links.new(mix.outputs[0], strips.inputs[0])
    for node in (plots, hedges):
        node.inputs['Randomness'].default_value = 0.8
        tree.links.new(strips.outputs[0], node.inputs['Vector'])
    pick = n.new('ShaderNodeSeparateColor')
    tree.links.new(plots.outputs['Color'], pick.inputs[0])
    shades = n.new('ShaderNodeValToRGB')
    ramp = shades.color_ramp
    ramp.elements[0].color, ramp.elements[1].color = kit.rgb('#3b4152'), kit.rgb('#565a5c')
    for at, c in ((0.25, '#46524e'), (0.5, '#554f58'), (0.75, '#3f4c55')):
        ramp.elements.new(at).color = kit.rgb(c)
    tree.links.new(pick.outputs[0], shades.inputs[0])
    rough = kit._noise(tree, 3.2, 10)
    worn = n.new('ShaderNodeMix')
    worn.data_type, worn.blend_type = 'RGBA', 'MULTIPLY'
    worn.inputs['Factor'].default_value = 0.85
    grey = n.new('ShaderNodeValToRGB')
    grey.color_ramp.elements[0].position, grey.color_ramp.elements[1].position = 0.3, 0.65
    grey.color_ramp.elements[0].color, grey.color_ramp.elements[1].color = (0.25, 0.25, 0.3, 1), (1.3, 1.25, 1.2, 1)
    tree.links.new(rough.outputs[0], grey.inputs[0])
    tree.links.new(shades.outputs[0], worn.inputs[6])
    tree.links.new(grey.outputs[0], worn.inputs[7])
    line = n.new('ShaderNodeValToRGB')
    line.color_ramp.elements[0].position, line.color_ramp.elements[1].position = 0.012, 0.035
    line.color_ramp.elements[0].color, line.color_ramp.elements[1].color = (0.55, 0.58, 0.6, 1), (1, 1, 1, 1)
    tree.links.new(hedges.outputs[0], line.inputs[0])
    last = n.new('ShaderNodeMix')
    last.data_type, last.blend_type = 'RGBA', 'MULTIPLY'
    last.inputs['Factor'].default_value = 1
    tree.links.new(worn.outputs[2], last.inputs[6])
    tree.links.new(line.outputs[0], last.inputs[7])
    tree.links.new(last.outputs[2], shader.inputs['Base Color'])
    shader.inputs['Roughness'].default_value = 0.95
    kit._bump(tree, shader, rough.outputs[0], 0.7, 0.25)


import mathutils


def height(x, y):
    p = mathutils.Vector((x * 0.42, y * 0.42, 3.1))
    return max(0, mathutils.noise.fractal(p, 1.0, 2.0, 5)) * 0.62


def land():
    nx, ny = 220, 220
    x0, x1, y0, y1 = -11, 11, -11.5, 11.5
    v = []
    for j in range(ny + 1):
        for i in range(nx + 1):
            x, y = x0 + (x1 - x0) * i / nx, y0 + (y1 - y0) * j / ny
            v.append((x, y, height(x, y) - 0.1))
    f = [(j * (nx + 1) + i, j * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i) for j in range(ny) for i in range(nx)]
    kit.mesh(v, f, kit.material('land', fields), smooth=True)


land()


def seen_at(x, y):
    """Like `ground`, but standing on the hills there."""
    gx, gy = ground(x, y)
    for _ in range(4):
        z = height(gx, gy) - 0.1
        gy = ground(x, y)[1] - z * math.tan(TILT)
    return gx, gy, z


def river(points, width):
    """A smooth ribbon of water through points of the map."""
    path = []
    for k in range(len(points) - 1):
        p = [points[max(0, min(len(points) - 1, k + o))] for o in (-1, 0, 1, 2)]
        for i in range(14):
            t = i / 14
            path.append(tuple(0.5 * (2 * p[1][a] + (p[2][a] - p[0][a]) * t + (2 * p[0][a] - 5 * p[1][a] + 4 * p[2][a] - p[3][a]) * t**2 + (3 * p[1][a] - p[0][a] - 3 * p[2][a] + p[3][a]) * t**3) for a in (0, 1)))
    v, f = [], []
    for i, (x, y) in enumerate(path):
        a, b = path[max(0, i - 1)], path[min(len(path) - 1, i + 1)]
        dx, dy = b[0] - a[0], b[1] - a[1]
        n = math.hypot(dx, dy) or 1
        wide = width * (0.75 + 0.25 * math.sin(i * 0.7)) / 2
        for s in (-1, 1):
            gx, gy, z = seen_at(x - dy / n * wide * s, y + dx / n * wide * s)
            v.append((gx, gy, z + 0.035))
        if i:
            k = 2 * i
            f.append((k - 2, k - 1, k + 1, k))
    kit.mesh(v, f, water, smooth=True)


def _water(tree, shader):
    shader.inputs['Base Color'].default_value = kit.rgb('#46587c')
    shader.inputs['Roughness'].default_value = 0.16
    shader.inputs['Metallic'].default_value = 0.5
    shader.inputs['Emission Color'].default_value = kit.rgb('#475c86')
    shader.inputs['Emission Strength'].default_value = 0.07
    kit._bump(tree, shader, kit._noise(tree, 14, 3).outputs[0], 0.15)


water = kit.material('water', _water)
river([(-200, 470), (20, 640), (150, 690), (190, 800), (250, 930), (340, 975), (500, 1000), (600, 1140), (640, 1330)], 17)
river([(560, -180), (610, 40), (650, 180), (700, 330), (860, 330), (950, 290), (1090, 300), (1170, 330), (1320, 330), (1400, 270), (1500, 300), (1660, 230), (1850, 200)], 15)
river([(1850, 700), (1620, 740), (1560, 900), (1210, 900), (1180, 960), (1130, 1100), (900, 1130), (820, 1300)], 13)
river([(1090, 300), (1080, 440), (1240, 440), (1330, 500), (1560, 640), (1850, 640)], 9)

# --------------------------------------------------- houses, works and lamps

lit = [kit.glow(f'lit{i}', c, s) for i, (c, s) in enumerate((('#ffa035', 2.2), ('#ff8a28', 1.5), ('#ffb650', 2.8)))]
walls = [kit.mottled('w1', '#4a332c', '#7a5444', 9), kit.mottled('w2', '#54423a', '#8c7060', 9), kit.mottled('w3', '#3f3436', '#6a585a', 9)]
roofs = [kit.mottled('r1', '#30384a', '#5b6880', 9), kit.mottled('r2', '#3d3540', '#6b5c69', 9), kit.mottled('r3', '#4a3432', '#7c5650', 9)]
soot = kit.mottled('soot', '#2e2426', '#5a4644', 9)


def joined(name, build):
    """Build a model once, to be stood in many places."""
    before = set(bpy.data.objects)
    build()
    parts = [o for o in bpy.data.objects if o not in before]
    bpy.context.view_layer.update()
    for o in bpy.context.selected_objects:
        o.select_set(False)
    for o in parts:
        o.select_set(True)
    bpy.context.view_layer.objects.active = parts[0]
    bpy.ops.object.join()
    o = bpy.context.object
    o.data.transform(o.matrix_world)
    o.matrix_world = mathutils.Matrix.Identity(4)
    data = o.data
    bpy.data.objects.remove(o)
    return data


def house(w, d, h, seed):
    r = kit.rng(seed)

    def build():
        wall, roof = r.choice(walls), r.choice(roofs)
        kit.box(0, 0, 0, w, d, h, wall, 0)
        kit.gable(0, 0, h, w, d, d * 0.5, roof, hang=0.012, ends=wall)
        n = max(2, round(w / 0.07))
        for row in range(max(1, round(h / 0.11))):
            for i in range(n):
                if r.random() < 0.42:
                    kit.box((i + 0.5) / n * w - w / 2, -d / 2, 0.03 + row * 0.11, 0.028, 0.008, 0.05, r.choice(lit), 0)
        for i in range(2):
            if r.random() < 0.7:
                kit.box(w / 2, (i - 0.5) * d * 0.45, 0.04, 0.008, 0.028, 0.05, r.choice(lit), 0)
        kit.box(w * r.uniform(-0.35, 0.35), 0.02, h + d * 0.3, 0.035, 0.035, d * 0.4, soot, 0)

    return joined('house', build)


def works(seed):
    r = kit.rng(seed)

    def build():
        w, d, h = r.uniform(0.38, 0.52), 0.22, r.uniform(0.24, 0.34)
        wall = r.choice(walls)
        kit.box(0, 0, 0, w, d, h, wall, 0)
        for i in range(3):
            kit.gable((i - 1) * w / 3, 0, h, d, w / 3, 0.09, r.choice(roofs), turn=math.pi / 2, hang=0, ends=wall)
        for row in range(2):
            for i in range(6):
                if r.random() < 0.85:
                    kit.box((i + 0.5) / 6 * w - w / 2, -d / 2, 0.04 + row * 0.12, 0.035, 0.008, 0.07, r.choice(lit), 0)
        for k in range(r.choice((1, 2))):
            kit.lathe(w * (0.3 - 0.6 * k), d * 0.7, 0, [(0.05, 0), (0.032, 0.78 - k * 0.12), (0.045, 0.79 - k * 0.12), (0.045, 0.83 - k * 0.12)], soot, 10)

    return joined('works', build)


HOUSES = [house(rng.uniform(0.17, 0.32), rng.uniform(0.13, 0.17), rng.choice((0.12, 0.16, 0.22)), k) for k in range(14)]
WORKS = [works(k) for k in range(6)]


def church():
    kit.box(0, 0, 0, 0.3, 0.15, 0.2, walls[1], 0)
    kit.gable(0, 0, 0.2, 0.3, 0.15, 0.12, roofs[0], ends=walls[1], hang=0.01)
    kit.box(-0.2, 0, 0, 0.12, 0.13, 0.38, walls[1], 0)
    kit.lathe(-0.2, 0, 0.38, [(0.085, 0), (0.002, 0.3)], roofs[0], 4, smooth=False)
    for i in range(3):
        kit.box(-0.06 + i * 0.09, -0.075, 0.05, 0.03, 0.008, 0.1, lit[2], 0)


CHURCH = joined('church', church)


def stand(data, x, y, turn, size=1.0):
    o = bpy.data.objects.new('s', data)
    bpy.context.collection.objects.link(o)
    o.location = seen_at(x, y)
    o.rotation_euler[2] = turn
    o.scale = (size, size, size)


placed = []


def settle(x, y, room):
    if not free(x, y, room) or any((x - a) ** 2 + (y - b) ** 2 < (room + r) ** 2 for a, b, r in placed):
        return False
    placed.append((x, y, room))
    return True


SMOKE = []
for t in LAYOUT['towns']:
    cx, cy = t['x'] + t['w'] / 2, t['y'] + t['h'] / 2
    big = {'birmingham': 2.0, 'coventry': 1.3, 'wolverhampton': 1.3, 'stoke': 1.3, 'derby': 1.2}.get(t['id'], 1.0)
    count = 5 if t['farm'] else int((5 if t['merchant'] else 11) * big)
    reach = 30 if t['farm'] else 24 + 16 * big

    def spot(spread):
        a, r = rng.uniform(0, 2 * math.pi), abs(rng.gauss(0.25, 0.5)) * spread
        ex, ey = t['w'] / 2 + 10 + r, t['h'] / 2 + 14 + r * 0.8
        # A square-ish ring around the plate.
        c, s = math.cos(a), math.sin(a)
        k = 1 / max(abs(c), abs(s))
        return cx + c * k * ex, cy + 12 + s * k * ey

    def fill(models, n, room, tries=60):
        for _ in range(n):
            for _ in range(tries):
                x, y = spot(reach)
                if settle(x, y, room):
                    stand(rng.choice(models), x, y, rng.choice((0, 0, 0.35, -0.35, 1.2)) + rng.uniform(-0.15, 0.15), rng.uniform(0.72, 0.95))
                    if models is WORKS:
                        SMOKE.append((x, y))
                    break

    if not t['farm']:
        fill([CHURCH], 1, 15)
        fill(WORKS, round((1 if t['merchant'] else 2) * big), 21)
    fill(HOUSES, count, 9.5)
    for _ in range(2 if t['farm'] else round(3 * big)):
        x, y = spot(reach * 0.7)
        gx, gy, z = seen_at(x, y)
        kit.lamp((gx, gy, z + 0.5), 5.5, '#ff9440', 0.15)

# ------------------------------------------------------------------- the woods

leaf = [kit.mottled('l1', '#2a3f40', '#54706a', 14), kit.mottled('l2', '#333f4c', '#616f7a', 14)]


def tree(k):
    r = kit.rng(k)

    def build():
        for _ in range(4):
            kit.lump(r.uniform(-0.05, 0.05), r.uniform(-0.05, 0.05), 0.09 + r.uniform(0, 0.08), r.uniform(0.05, 0.085), leaf[k % 2], r, 1)

    return joined('tree', build)


def pine():
    for i in range(3):
        kit.lathe(0, 0, 0.03 + i * 0.07, [(0.085 - i * 0.02, 0), (0.002, 0.13)], leaf[0], 7, smooth=False)


TREES = [tree(k) for k in range(5)] + [joined('pine', pine)]
for group in range(300):
    gx, gy = rng.uniform(-150, W + 150), rng.uniform(-150, H + 150)
    spread = rng.uniform(16, 58)
    kinds = TREES[5:] if rng.random() < 0.3 else TREES[:5]
    for _ in range(rng.randint(4, 22)):
        x, y = gx + rng.gauss(0, spread), gy + rng.gauss(0, spread * 0.55)
        if settle(x, y, 4.5):
            stand(rng.choice(kinds), x, y, rng.random() * 6, rng.uniform(0.7, 1.25))

json.dump(SMOKE, open(OUT + '.smoke.json', 'w'))
far = 30
kit.camera((0, -far * math.sin(TILT), far * math.cos(TILT)), (0, 0, 0), ortho=(W + 2 * EDGE) / UNIT)
kit.render(OUT)
