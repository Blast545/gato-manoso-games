"""Shared pieces for the Brass artwork: materials, shapes, light and output.

All art is modelled here and rendered with Blender's Cycles, see README.md.
"""

import math
import random

import bpy

import mathutils


def reset(width, height, samples=64, transparent=False, exposure=0.0):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    s.render.engine = 'CYCLES'
    s.cycles.device = 'CPU'
    s.cycles.samples = samples
    s.cycles.use_denoising = True
    s.cycles.max_bounces = 5
    s.render.resolution_x = width
    s.render.resolution_y = height
    s.render.resolution_percentage = 100
    s.render.film_transparent = transparent
    s.render.image_settings.file_format = 'PNG'
    s.render.image_settings.color_mode = 'RGBA' if transparent else 'RGB'
    s.view_settings.view_transform = 'AgX'
    s.view_settings.look = 'AgX - Medium High Contrast'
    s.view_settings.exposure = exposure
    world = bpy.data.worlds.new('world')
    s.world = world
    return s


def rgb(text):
    """Blender wants linear light."""
    out = []
    for i in (1, 3, 5):
        c = int(text[i : i + 2], 16) / 255
        out.append(c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4)
    return (*out, 1)


def sky(color, strength):
    """An even glow from everywhere."""
    world = bpy.context.scene.world
    world.use_nodes = True
    tree = world.node_tree
    tree.nodes.clear()
    out = tree.nodes.new('ShaderNodeOutputWorld')
    bg = tree.nodes.new('ShaderNodeBackground')
    bg.inputs['Color'].default_value = rgb(color)
    bg.inputs['Strength'].default_value = strength
    tree.links.new(bg.outputs[0], out.inputs[0])


# --------------------------------------------------------------- materials

_made = {}


def material(name, build):
    m = bpy.data.materials.get(name)
    if m:
        return m
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    tree = m.node_tree
    build(tree, tree.nodes['Principled BSDF'])
    return m


def _noise(tree, scale, detail=6, stretch=(1, 1, 1)):
    coord = tree.nodes.new('ShaderNodeTexCoord')
    mapping = tree.nodes.new('ShaderNodeMapping')
    mapping.inputs['Scale'].default_value = stretch
    noise = tree.nodes.new('ShaderNodeTexNoise')
    noise.inputs['Scale'].default_value = scale
    noise.inputs['Detail'].default_value = detail
    tree.links.new(coord.outputs['Object'], mapping.inputs[0])
    tree.links.new(mapping.outputs[0], noise.inputs['Vector'])
    return noise


def _bump(tree, shader, source, strength, distance=0.05):
    bump = tree.nodes.new('ShaderNodeBump')
    bump.inputs['Strength'].default_value = strength
    bump.inputs['Distance'].default_value = distance
    tree.links.new(source, bump.inputs['Height'])
    tree.links.new(bump.outputs[0], shader.inputs['Normal'])


def mottled(name, dark, light, scale=4, rough=0.75, metal=0.0, bump=0.35, stretch=(1, 1, 1)):
    """Two shades worn into each other: wood, stone, slate, iron."""

    def build(tree, shader):
        noise = _noise(tree, scale, stretch=stretch)
        ramp = tree.nodes.new('ShaderNodeValToRGB')
        ramp.color_ramp.elements[0].position = 0.32
        ramp.color_ramp.elements[1].position = 0.7
        ramp.color_ramp.elements[0].color = rgb(dark)
        ramp.color_ramp.elements[1].color = rgb(light)
        tree.links.new(noise.outputs[0], ramp.inputs[0])
        tree.links.new(ramp.outputs[0], shader.inputs['Base Color'])
        shader.inputs['Roughness'].default_value = rough
        shader.inputs['Metallic'].default_value = metal
        _bump(tree, shader, noise.outputs[0], bump)

    return material(name, build)


def bricks(name, a, b, mortar, scale=5.0):
    """Courses of brick on upright walls of any direction."""

    def build(tree, shader):
        geometry = tree.nodes.new('ShaderNodeTexCoord')
        split = tree.nodes.new('ShaderNodeSeparateXYZ')
        add = tree.nodes.new('ShaderNodeMath')
        join = tree.nodes.new('ShaderNodeCombineXYZ')
        brick = tree.nodes.new('ShaderNodeTexBrick')
        brick.inputs['Color1'].default_value = rgb(a)
        brick.inputs['Color2'].default_value = rgb(b)
        brick.inputs['Mortar'].default_value = rgb(mortar)
        brick.inputs['Scale'].default_value = scale
        brick.inputs['Mortar Size'].default_value = 0.022
        tree.links.new(geometry.outputs['Object'], split.inputs[0])
        tree.links.new(split.outputs[0], add.inputs[0])
        tree.links.new(split.outputs[1], add.inputs[1])
        tree.links.new(add.outputs[0], join.inputs[0])
        tree.links.new(split.outputs[2], join.inputs[1])
        tree.links.new(join.outputs[0], brick.inputs['Vector'])
        tree.links.new(brick.outputs[0], shader.inputs['Base Color'])
        shader.inputs['Roughness'].default_value = 0.85

    return material(name, build)


def glow(name, color, strength):
    def build(tree, shader):
        shader.inputs['Base Color'].default_value = rgb(color)
        shader.inputs['Emission Color'].default_value = rgb(color)
        shader.inputs['Emission Strength'].default_value = strength

    return material(name, build)


# ------------------------------------------------------------------ shapes


def _finish(obj, mat, bevel):
    if mat:
        obj.data.materials.append(mat)
    if bevel:
        mod = obj.modifiers.new('bevel', 'BEVEL')
        mod.width = bevel
        mod.segments = 2
        mod.limit_method = 'ANGLE'
    return obj


def mesh(verts, faces, mat, bevel=0.0, smooth=False, at=(0, 0, 0), turn=0.0):
    data = bpy.data.meshes.new('m')
    data.from_pydata(verts, [], faces)
    data.update()
    obj = bpy.data.objects.new('o', data)
    bpy.context.collection.objects.link(obj)
    obj.location = at
    obj.rotation_euler[2] = turn
    if smooth:
        for p in data.polygons:
            p.use_smooth = True
    return _finish(obj, mat, bevel)


def box(x, y, z, w, d, h, mat, bevel=0.02, turn=0.0, tilt=(0, 0)):
    """A block standing on `z`, centred on x and y."""
    v = [(sx * w / 2, sy * d / 2, sz * h) for sz in (0, 1) for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    f = [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]
    obj = mesh(v, f, mat, bevel, at=(x, y, z), turn=turn)
    obj.rotation_euler[0], obj.rotation_euler[1] = tilt
    return obj


def gable(x, y, z, w, d, h, mat, turn=0.0, hang=0.05, ends=None):
    """A pitched roof whose ridge runs along x; `ends` is the wall under it."""
    w, d = w / 2 + hang, d / 2 + hang
    v = [(-w, -d, 0), (w, -d, 0), (w, d, 0), (-w, d, 0), (-w, 0, h), (w, 0, h)]
    obj = mesh(v, [(3, 2, 1, 0), (0, 1, 5, 4), (2, 3, 4, 5), (0, 4, 3), (1, 2, 5)], mat, at=(x, y, z), turn=turn)
    if ends:
        obj.data.materials.append(ends)
        obj.data.polygons[3].material_index = obj.data.polygons[4].material_index = 1
    return obj


def lathe(x, y, z, profile, mat, sides=40, smooth=True, tilt=None):
    """A round body from (radius, height) pairs."""
    v, f = [], []
    for r, h in profile:
        v += [(r * math.cos(2 * math.pi * i / sides), r * math.sin(2 * math.pi * i / sides), h) for i in range(sides)]
    for k in range(len(profile) - 1):
        for i in range(sides):
            j = (i + 1) % sides
            f.append((k * sides + i, k * sides + j, (k + 1) * sides + j, (k + 1) * sides + i))
    f.append(tuple(reversed(range(sides))))
    f.append(tuple(range((len(profile) - 1) * sides, len(profile) * sides)))
    obj = mesh(v, f, mat, smooth=False, at=(x, y, z))
    if smooth:
        for p in obj.data.polygons:
            p.use_smooth = len(p.vertices) == 4
    if tilt:
        obj.rotation_euler = tilt
    return obj


def lump(x, y, z, r, mat, rng, squash=0.8):
    """A rough stone."""
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=r, location=(x, y, z))
    obj = bpy.context.object
    for v in obj.data.vertices:
        v.co *= rng.uniform(0.78, 1.12)
        v.co.z *= squash
    obj.rotation_euler = (rng.random() * 6, rng.random() * 6, rng.random() * 6)
    obj.data.materials.append(mat)
    return obj


def group(build, x, y, z=0, turn=0.0, size=1.0):
    """Run a model's code, then move everything it made to one place."""
    before = set(bpy.data.objects)
    build()
    bpy.context.view_layer.update()
    frame = (
        mathutils.Matrix.Translation((x, y, z))
        @ mathutils.Matrix.Rotation(turn, 4, 'Z')
        @ mathutils.Matrix.Scale(size, 4)
    )
    for o in set(bpy.data.objects) - before:
        o.matrix_world = frame @ o.matrix_world
        if o.type == 'LIGHT':
            o.data.energy *= size**2


# ----------------------------------------------------------- light and view


def aim(obj, target):
    d = mathutils.Vector(target) - obj.location
    obj.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()


def area(at, target, size, power, color):
    light = bpy.data.lights.new('area', 'AREA')
    light.size = size
    light.energy = power
    light.color = rgb(color)[:3]
    obj = bpy.data.objects.new('area', light)
    bpy.context.collection.objects.link(obj)
    obj.location = at
    aim(obj, target)


def lamp(at, power, color, radius=0.1):
    light = bpy.data.lights.new('lamp', 'POINT')
    light.energy = power
    light.color = rgb(color)[:3]
    light.shadow_soft_size = radius
    obj = bpy.data.objects.new('lamp', light)
    bpy.context.collection.objects.link(obj)
    obj.location = at


def sun(direction, strength, color, angle=0.1):
    light = bpy.data.lights.new('sun', 'SUN')
    light.energy = strength
    light.color = rgb(color)[:3]
    light.angle = angle
    obj = bpy.data.objects.new('sun', light)
    bpy.context.collection.objects.link(obj)
    obj.location = direction
    aim(obj, (0, 0, 0))


def camera(at, target, ortho=None, lens=50):
    cam = bpy.data.cameras.new('cam')
    obj = bpy.data.objects.new('cam', cam)
    bpy.context.collection.objects.link(obj)
    obj.location = at
    aim(obj, target)
    cam.clip_end = 1000
    if ortho:
        cam.type = 'ORTHO'
        cam.ortho_scale = ortho
    else:
        cam.lens = lens
    bpy.context.scene.camera = obj
    return obj


def render(path):
    bpy.context.scene.render.filepath = path
    bpy.ops.render.render(write_still=True)


def rng(seed):
    return random.Random(seed)
