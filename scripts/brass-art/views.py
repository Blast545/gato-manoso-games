"""Scenes at dusk: the start screen and one for the cards of each region.

    python views.py OUT_DIR [NAME ...]
"""

import json
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Vector

import kit
import pieces
from kit import bricks, box, gable, glow, group, lathe, mottled

rng = kit.rng(1)
SMOKE = []


def evening(low, high, strength=1.0):
    """A sky that burns at the horizon and is dark above."""
    world = bpy.context.scene.world
    world.use_nodes = True
    tree = world.node_tree
    tree.nodes.clear()
    n = tree.nodes
    out, bg = n.new('ShaderNodeOutputWorld'), n.new('ShaderNodeBackground')
    coord, split, ramp = n.new('ShaderNodeTexCoord'), n.new('ShaderNodeSeparateXYZ'), n.new('ShaderNodeValToRGB')
    noise = n.new('ShaderNodeTexNoise')
    stretch = n.new('ShaderNodeMapping')
    stretch.inputs['Scale'].default_value = (2.2, 2.2, 11)
    noise.inputs['Detail'].default_value = 8
    add = n.new('ShaderNodeMath')
    add.operation = 'MULTIPLY_ADD'
    add.inputs[1].default_value = 0.22
    tree.links.new(coord.outputs['Generated'], split.inputs[0])
    tree.links.new(coord.outputs['Generated'], stretch.inputs[0])
    tree.links.new(stretch.outputs[0], noise.inputs['Vector'])
    tree.links.new(noise.outputs[0], add.inputs[0])
    tree.links.new(split.outputs[2], add.inputs[2])
    tree.links.new(add.outputs[0], ramp.inputs[0])
    e = ramp.color_ramp.elements
    e[0].position, e[0].color = 0.06, kit.rgb(low)
    e[1].position, e[1].color = 0.6, kit.rgb(high)
    ramp.color_ramp.elements.new(0.2).color = kit.rgb('#b0604a')
    ramp.color_ramp.elements.new(0.34).color = kit.rgb('#54466e')
    tree.links.new(ramp.outputs[0], bg.inputs[0])
    bg.inputs[1].default_value = strength
    tree.links.new(bg.outputs[0], out.inputs[0])


def haze(y, color, amount, top=14.0):
    """A sheet of mist, thickest at the ground."""

    def build(tree, shader):
        n = tree.nodes
        coord, split, ramp = n.new('ShaderNodeTexCoord'), n.new('ShaderNodeSeparateXYZ'), n.new('ShaderNodeValToRGB')
        clear, light, mix = n.new('ShaderNodeBsdfTransparent'), n.new('ShaderNodeEmission'), n.new('ShaderNodeMixShader')
        light.inputs[0].default_value = kit.rgb(color)
        ramp.color_ramp.elements[0].color = (amount, amount, amount, 1)
        ramp.color_ramp.elements[1].color = (0, 0, 0, 1)
        tree.links.new(coord.outputs['Generated'], split.inputs[0])
        tree.links.new(split.outputs[2], ramp.inputs[0])
        tree.links.new(ramp.outputs[0], mix.inputs[0])
        tree.links.new(clear.outputs[0], mix.inputs[1])
        tree.links.new(light.outputs[0], mix.inputs[2])
        tree.links.new(mix.outputs[0], n['Material Output'].inputs[0])

    v = [(-60, y, 0), (60, y, 0), (60, y, top), (-60, y, top)]
    o = kit.mesh(v, [(0, 1, 2, 3)], kit.material(f'haze{y}', build))
    o.visible_shadow = o.visible_diffuse = False


def stack(x, y, h, r=0.3):
    wall = bricks('stack', '#7a3a2c', '#95503a', '#4a2c26', 4)
    lathe(x, y, 0, [(r * 1.35, 0), (r * 1.3, 0.5), (r * 0.8, h - 0.5), (r * 1.15, h - 0.45), (r * 1.15, h - 0.1), (r * 0.85, h)], wall, 24)
    SMOKE.append((x, y, h + 0.1, r))


def windows(x, y, z, cols, rows, w, h, share=0.7):
    lit = [glow('win1', '#ff9a2a', 2.2), glow('win2', '#ffb347', 3), glow('win3', '#ff7f1a', 1.6)]
    dark = mottled('pane', '#1a1c26', '#30364a', 4, 0.2)
    for i in range(cols):
        for k in range(rows):
            px, pz = x + (i - (cols - 1) / 2) * w, z + k * h
            mat = rng.choice(lit) if rng.random() < share else dark
            box(px, y, pz, w * 0.5, 0.05, h * 0.62, mat, 0)
            box(px, y - 0.03, pz - 0.07, w * 0.66, 0.08, 0.07, mottled('sill', '#6f6257', '#a89683', 4), 0)
            box(px, y - 0.03, pz, 0.03, 0.03, h * 0.62, mottled('bar', '#2a2224', '#3a3032', 4), 0)
            box(px, y - 0.03, pz + h * 0.31, w * 0.5, 0.03, 0.03, mottled('bar', '#2a2224', '#3a3032', 4), 0)


def mill(x, y, w, floors, saw=False, share=0.7):
    wall = rng.choice((bricks('m1', '#8f4030', '#a9573f', '#5b3a30', 4), bricks('m2', '#7b4636', '#936049', '#4d3830', 4)))
    roof = mottled('mroof', '#2f3a48', '#66788a', 3, 0.5)
    h = 0.5 + floors * 0.9
    box(x, y, 0, w, 3, h, wall, 0.02)
    box(x, y, h, w + 0.16, 3.16, 0.14, mottled('sill', '#6f6257', '#a89683', 4), 0.02)
    if saw:
        n = max(2, round(w / 1.4))
        for i in range(n):
            x0 = x - w / 2 + i * w / n
            v = [(x0, y - 1.5, h + 0.14), (x0 + w / n, y - 1.5, h + 0.14), (x0, y - 1.5, h + 0.95), (x0, y + 1.5, h + 0.14), (x0 + w / n, y + 1.5, h + 0.14), (x0, y + 1.5, h + 0.95)]
            o = kit.mesh(v, [(0, 1, 2), (1, 4, 5, 2), (3, 5, 4), (0, 2, 5, 3)], roof)
            o.data.materials.append(wall)
            o.data.polygons[0].material_index = 1
    else:
        gable(x, y, h + 0.14, w, 3, 1.15, roof, hang=0.12, ends=wall)
    windows(x, y - 1.52, 0.55, max(2, round(w / 0.62)), floors, 0.62 * (w / 0.62) / max(2, round(w / 0.62)), 0.9, share)


def terrace(x, y, n, turn=0.0):
    """A row of small houses."""

    def row():
        wall = bricks('t1', '#80463a', '#9c6048', '#553b34', 5)
        roof = mottled('troof', '#3a3540', '#6f6272', 3, 0.6)
        box(0, 0, 0, n * 1.1, 1.3, 1.45, wall, 0.01)
        gable(0, 0, 1.45, n * 1.1, 1.3, 0.75, roof, hang=0.08, ends=wall)
        windows(0, -0.67, 0.25, n * 2, 2, 0.55, 0.66, 0.55)
        for i in range(n):
            box((i - (n - 1) / 2) * 1.1 + 0.4, 0, 1.9, 0.22, 0.3, 0.75, wall, 0.02)

    group(row, x, y, 0, turn)


def water(y0, y1):
    def build(tree, shader):
        shader.inputs['Base Color'].default_value = kit.rgb('#1f2a3a')
        shader.inputs['Roughness'].default_value = 0.09
        shader.inputs['Metallic'].default_value = 0.65
        kit._bump(tree, shader, kit._noise(tree, 1.1, 4, (0.5, 2.6, 1)).outputs[0], 0.16, 0.12)

    kit.mesh([(-60, y0, -0.45), (60, y0, -0.45), (60, y1, -0.45), (-60, y1, -0.45)], [(0, 1, 2, 3)], kit.material('water', build))


def quay(y, depth=60):
    stone = mottled('quay', '#4a4446', '#857a74', 2.5, 0.85)
    box(0, y + depth / 2, -1, 120, depth, 0.98, mottled('yard', '#38343a', '#5f5553', 1.4, 0.8, bump=0.6), 0)
    for i in range(-22, 23):
        box(i * 1.3, y, -1, 1.27, 0.5, 1.08, stone, 0.04)


def lantern(x, y):
    iron = pieces.iron()
    lathe(x, y, 0, [(0.1, 0), (0.05, 0.3), (0.04, 2.2), (0.07, 2.22)], iron, 12)
    box(x, y, 2.24, 0.26, 0.26, 0.36, glow('gas', '#ffb245', 5), 0.02)
    lathe(x, y, 2.6, [(0.24, 0), (0.03, 0.22)], iron, 4, smooth=False)
    kit.lamp((x, y - 0.35, 2.4), 90, '#ff9a3c', 0.12)


def headframe(x, y):
    """The winding gear over a coal pit."""
    beam = mottled('beam', '#3a2c26', '#6f5645', 5, 0.7)

    def build():
        for sx in (-1, 1):
            for sy in (-1, 1):
                o = box(sx * 0.95, sy * 0.7, 0, 0.17, 0.17, 4.5, beam, 0.01)
                o.rotation_euler = (sy * 0.09, -sx * 0.13, 0)
        for z, s in ((1.4, 1.7), (2.8, 1.3), (4.35, 1.1)):
            for sy in (-0.55, 0.55):
                box(0, sy, z, s, 0.12, 0.14, beam, 0.01)
        for sx in (-0.35, 0.35):
            for k in range(6):
                spoke = box(sx, 0, 5.0, 0.05, 1.3, 0.05, beam, 0)
                spoke.rotation_euler[0] = k * math.pi / 6
            bpy.ops.mesh.primitive_torus_add(major_radius=0.68, minor_radius=0.06, location=(sx, 0, 5.0), rotation=(0, math.pi / 2, 0))
            bpy.context.object.data.materials.append(pieces.iron())
        leg = box(0, 2.0, 0, 0.2, 0.2, 5.2, beam, 0.01)
        leg.rotation_euler[0] = 0.42

    group(build, x, y, 0, -0.75)


# ------------------------------------------------------------------ the scenes


def background(far=26):
    for i in range(13):
        x = (i - 6) * 5.2 + rng.uniform(-1, 1)
        mill(x, far + rng.uniform(-3, 3), rng.uniform(3.2, 5), rng.choice((2, 3, 4)), rng.random() < 0.5, 0.45)
        stack(x + rng.uniform(-1.5, 1.5), far + 3.5, rng.uniform(7, 11), 0.36)
    haze(far - 5, '#c07a5c', 0.55, 13)
    haze(far - 12, '#8a6478', 0.32, 9)


def view_start():
    evening('#ffb25e', '#141b3a', 0.85)
    quay(0)
    water(-26, 0)
    background()
    mill(-12.5, 4.5, 7.5, 4)
    stack(-15, 7.5, 12, 0.48)
    stack(-8.0, 7.0, 9.5, 0.4)
    mill(12.6, 4.8, 7, 3, True)
    stack(10.2, 7.8, 12.5, 0.48)
    stack(16, 7.5, 9.5, 0.4)
    group(pieces.pottery, -5.9, 4.6, 0, -0.1, 1.9)
    SMOKE.append((-5.9, 4.6, 6.2, 0.6))
    group(pieces.pottery, 6.3, 6.4, 0, 0.3, 2.0)
    SMOKE.append((6.3, 6.4, 6.6, 0.6))
    group(pieces.ironworks, 7.2, 2.2, 0, -0.15, 0.95)
    terrace(0, 11, 8)
    terrace(-1.5, 7, 4, 0.05)
    for x in (-9.5, -3.2, 3.2, 9.6):
        lantern(x, 0.75)
    group(pieces.goods, -3.9, 1.7, 0, 0.3, 0.5)
    group(pieces.goods, 11.8, 1.6, 0, -0.4, 0.5)
    group(pieces.brewery, 4.2, 1.7, 0, 0.1, 0.5)
    group(pieces.coal_mine, -11.6, 1.7, 0, 0.1, 0.72)
    group(pieces.boat, -6.8, -1.9, -0.6, 0.06, 1.05)
    group(pieces.boat, 8.6, -3.0, -0.6, math.pi - 0.05, 1.15)
    kit.sun((-6, -8, 7), 0.9, '#8ea2ff', 0.2)
    return kit.camera((0, -17, 3.3), (0, 4, 4.3), lens=31)


def region(low='#ffb25e'):
    evening(low, '#1b2248', 0.95)
    kit.sun((-6, -8, 7), 1.6, '#a9b6ff', 0.2)
    kit.area((-7, -9, 6), (0, 2, 2), 4, 700, '#ffb877')


def view_derwent():
    region()
    quay(0)
    water(-20, 0)
    background(20)
    mill(-1.8, 3, 6.5, 4)
    stack(2.6, 4.2, 9, 0.42)
    mill(5.6, 4.5, 4, 2, True)
    lantern(3.2, 0.7)
    return kit.camera((3.5, -12, 2.6), (0.3, 2, 3.1), lens=36)


def view_potteries():
    region()
    quay(-14)
    background(20)
    for x, y, s in ((-3.1, 4.5, 1.6), (0.7, 2.6, 1.75), (4.4, 6, 1.9), (-6.6, 8, 1.8)):
        group(pieces.pottery, x, y, 0, 0.1, s)
        SMOKE.append((x, y, 3.25 * s, 0.45))
    lantern(-1.7, -0.6)
    return kit.camera((1.5, -11, 2.4), (0, 3, 3.0), lens=37)


def view_coalfield():
    region()
    quay(-14)
    background(20)
    headframe(-2.3, 4)
    terrace(4.6, 7, 4)
    group(pieces.coal_mine, 1.9, 0.2, 0, -0.25, 1.15)
    group(pieces.coal_mine, 5.4, 2.4, 0, -0.25, 1.15)
    stack(6.5, 9, 8.5, 0.4)
    lantern(-0.2, 1.2)
    return kit.camera((1.0, -10.5, 2.6), (0.5, 2, 2.7), lens=36)


def view_ironcountry():
    region('#ff9238')
    quay(-14)
    background(20)
    group(pieces.ironworks, -1.2, 2.2, 0, -0.1, 1.65)
    SMOKE.append((-1.0, 2.5, 4.8, 0.7))
    group(pieces.ironworks, 5.0, 6.5, 0, -0.2, 1.65)
    SMOKE.append((5.3, 6.8, 4.8, 0.7))
    return kit.camera((1.4, -9.5, 2.6), (0.6, 2, 2.6), lens=36)


def view_city():
    region()
    quay(0)
    water(-20, 0)
    background(20)
    mill(-5.6, 4, 5, 3, True)
    mill(4.6, 4, 5.2, 4)
    stack(-2.6, 5.5, 9.5, 0.42)
    stack(1.2, 6, 10.5, 0.42)
    stack(7.6, 6, 8.5, 0.42)
    terrace(-0.5, 5, 3)
    lantern(-1.4, 0.7)
    group(pieces.goods, 0.7, 1.2, 0, 0.3, 0.6)
    group(pieces.boat, 0.4, -2.3, -0.6, 0.1, 0.9)
    return kit.camera((-0.8, -11.5, 2.9), (0, 2, 3.0), lens=34)


VIEWS = {
    'start': (view_start, 1920, 1200),
    'derwent': (view_derwent, 360, 240),
    'potteries': (view_potteries, 360, 240),
    'coalfield': (view_coalfield, 360, 240),
    'ironcountry': (view_ironcountry, 360, 240),
    'city': (view_city, 360, 240),
}


def main():
    out, names = sys.argv[1], sys.argv[2:] or list(VIEWS)
    shrink = float(os.environ.get('SCALE', '1'))
    for name in names:
        build, w, h = VIEWS[name]
        rng.seed(5)
        SMOKE.clear()
        scene = kit.reset(int(w * shrink), int(h * shrink), 80, exposure=0.1)
        cam = build()
        bpy.context.view_layer.update()
        # Where the smoke starts in the picture, how large, and how far away.
        spots = []
        for x, y, z, r in SMOKE:
            a = world_to_camera_view(scene, cam, Vector((x, y, z)))
            b = world_to_camera_view(scene, cam, Vector((x + r, y, z)))
            spots.append((a.x, 1 - a.y, abs(b.x - a.x), a.z))
        json.dump(spots, open(os.path.join(out, f'view-{name}.smoke.json'), 'w'))
        kit.render(os.path.join(out, f'view-{name}.png'))


if __name__ == '__main__':
    main()
