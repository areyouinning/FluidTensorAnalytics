"""Kiddo's Games art, made of clay in Blender.

One script builds every character and prop out of lumpy clay (clay_lib's material: color drift,
thumb lumps, smudged fingerprints) and writes:

  kg-art/top.png + top.json      sprites seen from above at a slant (Berry Dash, Firefly Maze)
  kg-art/front.png + front.json  sprites seen from the front (Splash Shot, Party Mountain)
  kg-art/models.bin + models.json  clay meshes for the 3D games: indexed, colors with baked
                                   ambient occlusion, already in the games' axes (y up, +z forward)

Each sheet is ONE render: an orthographic camera, and every item placed on a grid in the camera's
own image plane, so all sprites share one light and one viewing angle.

  blender -b --python scripts/kiddo_art/build_art.py -- [sprites] [models] [--preview]
"""
import json
import math
import os
import random
import struct
import sys

import bmesh
import bpy
from mathutils import Matrix, Vector, noise
from mathutils.bvhtree import BVHTree

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import clay_lib  # noqa: E402

ROOT = os.path.dirname(os.path.dirname(HERE))
OUT = os.path.join(ROOT, "kg-art")
ARGS = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
PREVIEW = "--preview" in ARGS
WANT = [a for a in ARGS if not a.startswith("--")] or ["sprites", "models"]
os.makedirs(OUT, exist_ok=True)

# ---------------------------------------------------------------- palette (clay colors, linear-ish)
INK = (0.03, 0.035, 0.05)
WHITE = (0.92, 0.92, 0.9)
CREAM = (0.95, 0.8, 0.58)
PINK = (1.0, 0.45, 0.55)


def srgb(h):
    """'#RRGGBB' -> linear rgb, so the brand hexes come out right after rendering."""
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c)


GOLD, ORANGE, BLUE, GREEN, PURPLE, RED = srgb("#FFC21A"), srgb("#FF7A1A"), srgb("#2F7BFF"), srgb("#22B45E"), srgb("#8B5CF6"), srgb("#F0442E")
HOTPINK, SKY, BROWN, DIRT, LEAF = srgb("#FF4F9A"), srgb("#8CCBFF"), srgb("#8A5530"), srgb("#A86E40"), srgb("#3DBE5A")

# ---------------------------------------------------------------- scene and materials
_mats = {}
SEG = (40, 20)


def reset():
    global _wobble_tex
    bpy.ops.wm.read_factory_settings(use_empty=True)
    _mats.clear()
    _wobble_tex = None


def mat(rgb, rough=0.62, emit=0.0, prints=True):
    key = (tuple(round(c, 3) for c in rgb), rough, emit, prints)
    if key in _mats:
        return _mats[key]
    m = clay_lib.clay_material("clay_%d" % len(_mats), rgb, prints=prints)
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Roughness"].default_value = rough
    if emit:
        b.inputs["Emission Color"].default_value = (*rgb, 1)
        b.inputs["Emission Strength"].default_value = emit
    _mats[key] = m
    return m


def tag(o, rgb, emit=0.0):
    o["rgb"] = list(rgb)
    o["emit"] = emit
    return o


_wobble_tex = None


def wobble(o, amount):
    global _wobble_tex
    if not amount:
        return
    if _wobble_tex is None:
        _wobble_tex = bpy.data.textures.new("wobble", type="CLOUDS")
        _wobble_tex.noise_scale = 0.35
    d = o.modifiers.new("wobble", "DISPLACE")
    d.texture = _wobble_tex
    d.texture_coords = "LOCAL"
    d.strength = amount


def ball(loc, r, rgb, scale=(1, 1, 1), wob=0.1, rough=0.62, emit=0.0, rot=(0, 0, 0)):
    k = max(0.4, min(1.0, r * max(scale) / 0.35))   # small parts need fewer facets
    segs, rings = max(10, int(SEG[0] * k)), max(6, int(SEG[1] * k))
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r, location=loc, rotation=rot, segments=segs, ring_count=rings)
    o = bpy.context.active_object
    o.scale = scale
    wobble(o, r * wob)
    bpy.ops.object.shade_smooth()
    o.data.materials.append(mat(rgb, rough, emit))
    return tag(o, rgb, emit)


def rod(a, b, r, rgb, rough=0.62):
    o = clay_lib.rod("rod", a, b, r, mat(rgb, rough))
    return tag(o, rgb)


def cone(loc, r1, r2, depth, rgb, direction=(0, 0, 1), rough=0.62):
    """A clay cone whose base sits at loc and points along direction."""
    d = Vector(direction).normalized()
    c = Vector(loc) + d * depth / 2
    bpy.ops.mesh.primitive_cone_add(radius1=r1, radius2=r2, depth=depth, vertices=20, location=c)
    o = bpy.context.active_object
    o.rotation_euler = d.to_track_quat("Z", "Y").to_euler()
    bev = o.modifiers.new("round", "BEVEL")
    bev.width = min(r1, depth) * 0.3
    bev.segments = 3
    bpy.ops.object.shade_smooth()
    o.data.materials.append(mat(rgb, rough))
    return tag(o, rgb)


def box(loc, size, rgb, bevel=0.08, rough=0.62, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc, rotation=rot)
    o = bpy.context.active_object
    o.scale = size
    bpy.ops.object.transform_apply(scale=True)
    b = o.modifiers.new("round", "BEVEL")
    b.width = bevel
    b.segments = 4
    wobble(o, 0.012)
    bpy.ops.object.shade_smooth()
    o.data.materials.append(mat(rgb, rough))
    return tag(o, rgb)


def cyl(loc, r, depth, rgb, rot=(0, 0, 0), bevel=0.04, rough=0.62, verts=32):
    bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=depth, vertices=verts, location=loc, rotation=rot)
    o = bpy.context.active_object
    b = o.modifiers.new("round", "BEVEL")
    b.width = bevel
    b.segments = 3
    wobble(o, 0.01)
    bpy.ops.object.shade_smooth()
    o.data.materials.append(mat(rgb, rough))
    return tag(o, rgb)


def snake(points, r, rgb):
    """A rolled clay snake along a path: smiles, swirls, ropes."""
    cu = bpy.data.curves.new("snake", "CURVE")
    cu.dimensions = "3D"
    cu.bevel_depth = r
    cu.bevel_resolution = 4
    cu.use_fill_caps = True
    sp = cu.splines.new("NURBS")
    sp.points.add(len(points) - 1)
    for p, q in zip(sp.points, points):
        p.co = (*q, 1)
    sp.use_endpoint_u = True
    sp.order_u = 3
    o = bpy.data.objects.new("snake", cu)
    bpy.context.collection.objects.link(o)
    o.data.materials.append(mat(rgb))
    return tag(o, rgb)


def arc(center, radius, a0, a1, r, rgb, n=7, plane="xz", lift=0.0):
    cx, cy, cz = center
    pts = []
    for i in range(n):
        a = a0 + (a1 - a0) * i / (n - 1)
        if plane == "xz":
            pts.append((cx + math.cos(a) * radius, cy - lift * math.sin(math.pi * i / (n - 1)), cz + math.sin(a) * radius))
        else:
            pts.append((cx + math.cos(a) * radius, cy + math.sin(a) * radius, cz))
    return snake(pts, r, rgb)


def glyph(ch, size=1.0, rgb=WHITE, depth=0.16):
    """A clay letter or digit from Blender's built-in font, extruded and rounded, base at z=0."""
    cu = bpy.data.curves.new("glyph", "FONT")
    cu.body = ch
    cu.size = size
    cu.extrude = depth / 2
    cu.bevel_depth = 0.035 * size
    cu.bevel_resolution = 3
    cu.align_x = "CENTER"
    o = bpy.data.objects.new("glyph_" + ch, cu)
    bpy.context.collection.objects.link(o)
    o.rotation_euler = (math.radians(90), 0, 0)   # stand it up, facing -Y
    o.data.materials.append(mat(rgb))
    return tag(o, rgb)


def star_mesh(R=0.5, depth=0.25, rgb=GOLD):
    bm = bmesh.new()
    pts = []
    for i in range(10):
        a = math.pi / 2 + i * math.pi / 5
        r = R if i % 2 == 0 else R * 0.48
        pts.append(bm.verts.new((math.cos(a) * r, 0, math.sin(a) * r)))
    f = bm.faces.new(pts)
    ext = bmesh.ops.extrude_face_region(bm, geom=[f])
    for v in [g for g in ext["geom"] if isinstance(g, bmesh.types.BMVert)]:
        v.co.y += depth
    for v in bm.verts:
        v.co.y -= depth / 2
    me = bpy.data.meshes.new("star")
    bm.to_mesh(me)
    o = bpy.data.objects.new("star", me)
    bpy.context.collection.objects.link(o)
    bev = o.modifiers.new("round", "BEVEL")
    bev.width = depth * 0.45
    bev.segments = 3
    sub = o.modifiers.new("soft", "SUBSURF")
    sub.levels = 1
    sub.render_levels = 1
    bpy.context.view_layer.objects.active = o
    o.select_set(True)
    bpy.ops.object.shade_smooth()
    o.data.materials.append(mat(rgb, 0.45))
    return tag(o, rgb)


def eye(loc, r, look=(0, -1, 0), white=WHITE):
    """White ball, black pupil toward look, a glint."""
    L = Vector(look).normalized()
    out = [ball(loc, r, white, wob=0.02, rough=0.35)]
    p = Vector(loc) + L * r * 0.72
    out.append(ball(p, r * 0.52, INK, wob=0, rough=0.2))
    out.append(ball(p + L * r * 0.38 + Vector((r * 0.18, 0, r * 0.22)), r * 0.13, (1, 1, 1), wob=0, rough=0.1))
    return out


def group(objs, name):
    e = bpy.data.objects.new(name, None)
    bpy.context.collection.objects.link(e)
    for o in objs:
        o.parent = e
    return e


# ================================================================ characters and props
def hedgehog(frame=0):
    o = [ball((0, 0.05, 0.42), 0.45, BROWN, (1, 1.15, 0.85))]
    rnd = random.Random(3)
    n = 70
    for i in range(n):  # spines on a fibonacci sphere, back and top only
        y = 1 - 2 * (i + 0.5) / n
        rr = math.sqrt(1 - y * y)
        a = i * 2.39996
        dvec = Vector((math.cos(a) * rr, y, math.sin(a) * rr))
        if dvec.z < 0.05 or dvec.y < -0.35:
            continue
        base = Vector((0, 0.05, 0.42)) + Vector((dvec.x * 0.42, dvec.y * 0.5, dvec.z * 0.36))
        o.append(cone(base, 0.075, 0.0, 0.26 + rnd.random() * 0.06, srgb("#5A3418"), dvec + Vector((0, 0.35, 0.1))))
    o.append(ball((0, -0.38, 0.36), 0.25, CREAM, (1, 1.15, 0.9)))
    o.append(ball((0, -0.66, 0.36), 0.075, INK, wob=0, rough=0.25))
    o += eye((-0.12, -0.5, 0.5), 0.07) + eye((0.12, -0.5, 0.5), 0.07)
    o += [ball((-0.19, -0.55, 0.32), 0.05, PINK, wob=0), ball((0.19, -0.55, 0.32), 0.05, PINK, wob=0)]
    o += [ball((-0.2, -0.22, 0.72), 0.08, CREAM), ball((0.2, -0.22, 0.72), 0.08, CREAM)]
    s = 0.07 if frame else -0.07
    for x, y in ((-0.24, -0.25 + s), (0.24, -0.25 - s), (-0.24, 0.28 - s), (0.24, 0.28 + s)):
        o.append(ball((x, y, 0.07), 0.09, srgb("#4A2A12"), (1, 1.3, 0.7)))
    return o


def beetle(rgb, dizzy=False, frame=0):
    shell = srgb("#A9C4F5") if dizzy else rgb
    o = [ball((0, 0.08, 0.34), 0.42, shell, (0.92, 1.05, 0.7), rough=0.3)]
    o.append(snake([(0, -0.3, 0.6), (0, 0.1, 0.66), (0, 0.5, 0.42)], 0.018, INK))
    for x, y in ((-0.18, -0.05), (0.2, 0.18), (-0.14, 0.32), (0.13, -0.12)):
        o.append(ball((x, y, 0.6 - abs(y) * 0.2), 0.055, INK, wob=0))
    o.append(ball((0, -0.4, 0.3), 0.22, srgb("#1E2233"), (1, 0.9, 0.85)))
    if dizzy:
        o += eye((-0.1, -0.56, 0.44), 0.1, (0.6, -1, 0.6)) + eye((0.1, -0.56, 0.44), 0.1, (-0.6, -1, -0.4))
    else:
        o += eye((-0.1, -0.56, 0.44), 0.1) + eye((0.1, -0.56, 0.44), 0.1)
    for side in (-1, 1):
        for k, yy in enumerate((-0.18, 0.08, 0.32)):
            w = 0.07 * (1 if (k + frame) % 2 else -1)
            o.append(rod((side * 0.3, yy, 0.2), (side * 0.52, yy + w, 0.04), 0.035, INK))
        o.append(rod((side * 0.06, -0.55, 0.45), (side * 0.18, -0.78, 0.66), 0.022, INK))
        o.append(ball((side * 0.18, -0.78, 0.66), 0.045, INK, wob=0))
    return o


def berry(rgb):
    return [ball((0, 0, 0.2), 0.2, rgb, rough=0.35, wob=0.05), ball((0.06, 0.02, 0.4), 0.08, LEAF, (1.6, 0.8, 0.35)),
            ball((-0.07, -0.13, 0.27), 0.035, (1, 1, 1), wob=0, rough=0.1)]


def acorn():
    nut = srgb("#E0A030")
    return [ball((0, 0, 0.26), 0.22, nut, (1, 1, 1.2), rough=0.35), ball((0, 0, 0.46), 0.24, srgb("#7A4A12"), (1, 1, 0.5)),
            rod((0, 0, 0.55), (0.05, 0, 0.68), 0.03, srgb("#5A3418")), ball((-0.08, -0.18, 0.3), 0.04, (1, 1, 0.8), wob=0)]


def flower(loc, petal_rgb, s=1.0):
    x, y, z = loc
    o = [ball((x, y, z), 0.05 * s, ORANGE, wob=0)]
    for k in range(5):
        a = k / 5 * math.tau
        o.append(ball((x + math.cos(a) * 0.07 * s, y + math.sin(a) * 0.07 * s, z), 0.05 * s, petal_rgb, (1, 1, 0.5), wob=0))
    return o


def hedge(seed, base=LEAF, night=False):
    rnd = random.Random(seed)
    o = []
    for k in range(8):
        x, y = rnd.uniform(-0.3, 0.3), rnd.uniform(-0.3, 0.3)
        r = rnd.uniform(0.24, 0.34)
        tone = tuple(c * rnd.uniform(0.78, 1.08) for c in base)
        o.append(ball((x, y, 0.28 + rnd.uniform(0, 0.18)), r, tone, wob=0.2))
    if not night and seed % 2 == 0:
        o += flower((rnd.uniform(-0.2, 0.2), rnd.uniform(-0.25, 0.0), 0.62), rnd.choice([GOLD, HOTPINK, WHITE]))
    if night:
        for k in range(3):
            o.append(ball((rnd.uniform(-0.3, 0.3), rnd.uniform(-0.35, -0.1), rnd.uniform(0.2, 0.6)), 0.035, srgb("#BFF5FF"), wob=0, emit=4))
    return o


def tile(rgb, seed, pebbles=0):
    rnd = random.Random(seed)
    o = [box((0, 0, -0.05), (1.0, 1.0, 0.12), rgb, bevel=0.05)]
    for k in range(pebbles):
        o.append(ball((rnd.uniform(-0.4, 0.4), rnd.uniform(-0.4, 0.4), 0.02), rnd.uniform(0.03, 0.06), tuple(c * 0.8 for c in rgb), (1, 1, 0.5)))
    return o


def firefly(frame=0):
    glow = srgb("#FFE14D")
    o = [ball((0, 0.2, 0.42), 0.22, glow, (1, 1.2, 1), emit=6), ball((0, -0.06, 0.48), 0.15, srgb("#3B3060")),
         ball((0, -0.28, 0.55), 0.17, srgb("#3B3060"))]
    o += eye((-0.08, -0.42, 0.6), 0.07) + eye((0.08, -0.42, 0.6), 0.07)
    a = 0.6 if frame else 0.15
    for side in (-1, 1):
        o.append(ball((side * 0.22, 0.0, 0.66 + a * 0.15), 0.2, srgb("#DDEFFF"), (1.1, 0.6, 0.18), rough=0.15, rot=(0, side * a, 0)))
        o.append(rod((side * 0.05, -0.38, 0.68), (side * 0.12, -0.52, 0.85), 0.018, INK))
    return o


def jar():
    o = [cyl((0, 0, 0.36), 0.3, 0.62, srgb("#BFE3FF"), rough=0.12, bevel=0.1), cyl((0, 0, 0.72), 0.32, 0.1, srgb("#B07A3A"))]
    for k in range(6):
        a = k * 1.1
        o.append(ball((math.cos(a) * 0.18, -0.25, 0.2 + k * 0.07), 0.06, srgb("#FFE14D"), emit=8, wob=0))
    return o


def drop():
    c = srgb("#8CDCFF")
    return [ball((0, 0, 0.25), 0.2, c, emit=1.5, rough=0.2, wob=0.02), cone((0, 0, 0.33), 0.17, 0.0, 0.3, c)]


# ---- front-view characters
def balloon_critter(kind):
    col = [HOTPINK, BLUE, GOLD, GREEN][kind]
    o = [ball((0, 0, 0.6), 0.5, col, (1, 0.9, 1.02), rough=0.32, wob=0.05), cone((0, 0, 0.12), 0.0, 0.08, 0.06, col, (0, 0, -1))]
    if kind == 0:
        o += [cone((s * 0.28, 0, 0.98), 0.14, 0.0, 0.26, col, (s * 0.4, 0, 1)) for s in (-1, 1)]
    if kind == 1:
        o += [ball((s * 0.18, 0.05, 1.28), 0.12, col, (0.8, 0.6, 2.6)) for s in (-1, 1)]
    if kind == 2:
        o += [ball((s * 0.36, 0.05, 1.0), 0.14, col, (1, 0.6, 1)) for s in (-1, 1)]
    if kind == 3:
        o += [ball((s * 0.2, -0.05, 1.04), 0.14, col) for s in (-1, 1)]
    ez = 1.06 if kind == 3 else 0.68
    o += eye((-0.17, -0.42, ez), 0.1) + eye((0.17, -0.42, ez), 0.1)
    o.append(arc((0, -0.48, 0.5), 0.12, math.radians(200), math.radians(340), 0.022, INK))
    o += [ball((s * 0.3, -0.38, 0.5), 0.06, PINK, (1, 0.5, 0.8), wob=0) for s in (-1, 1)]
    return o


def frog():
    g = srgb("#2FA35B")
    o = [ball((0, 0, 0.35), 0.55, g, (1.15, 0.9, 0.62)), ball((0, -0.3, 0.3), 0.36, srgb("#9BE36B"), (1.1, 0.6, 0.6))]
    for s in (-1, 1):
        o.append(ball((s * 0.3, -0.05, 0.68), 0.2, g))
        o += eye((s * 0.3, -0.18, 0.74), 0.13)
        o.append(ball((s * 0.55, -0.25, 0.08), 0.16, g, (1.3, 1, 0.45)))
    o.append(arc((0, -0.48, 0.5), 0.22, math.radians(205), math.radians(335), 0.03, INK))
    return o


def water_balloon():
    c = srgb("#4FB4FF")
    return [ball((0, 0, 0.3), 0.3, c, (1, 1, 1.05), rough=0.2, wob=0.04), cone((0, 0, 0.6), 0.06, 0.0, 0.1, c),
            ball((-0.1, -0.22, 0.42), 0.06, (1, 1, 1), wob=0, rough=0.05)]


def critter(kind, sit=False):
    """Party Mountain's four: lion (Paul), fox, bunny, bear. Head-heavy, chunky, about 1.2 tall."""
    body = [GOLD, ORANGE, srgb("#F2F2F2"), BROWN][kind]
    belly = [CREAM, (0.95, 0.95, 0.92), srgb("#FFD6E0"), CREAM][kind]
    o = []
    if kind == 0:
        for k in range(14):
            a = k / 14 * math.tau
            o.append(ball((math.cos(a) * 0.36, 0.06, 0.82 + math.sin(a) * 0.36), 0.17, srgb("#E0700A")))
    o.append(ball((0, 0, 0.36), 0.32, body, (1, 0.9, 1.05)))
    o.append(ball((0, -0.2, 0.34), 0.2, belly, (1, 0.6, 1.1)))
    o.append(ball((0, -0.02, 0.82), 0.33, body))
    if kind == 1:
        o += [cone((s * 0.2, 0, 1.06), 0.12, 0.0, 0.28, body, (s * 0.3, 0, 1)) for s in (-1, 1)]
        o.append(ball((0, -0.3, 0.74), 0.15, belly, (1, 0.8, 0.7)))
        o.append(ball((0.42, 0.25, 0.3), 0.14, body, (1, 2.2, 1), rot=(0.5, 0, 0)))
    if kind == 2:
        o += [ball((s * 0.14, 0.02, 1.32), 0.1, body, (0.85, 0.6, 2.8)) for s in (-1, 1)]
        o += [ball((s * 0.14, -0.05, 1.32), 0.05, PINK, (0.8, 0.5, 2.4), wob=0) for s in (-1, 1)]
    if kind in (0, 3):
        o += [ball((s * 0.27, 0.02, 1.08), 0.11, body) for s in (-1, 1)]
    o += eye((-0.12, -0.27, 0.9), 0.08) + eye((0.12, -0.27, 0.9), 0.08)
    o.append(ball((0, -0.36, 0.78), 0.05, INK, wob=0, rough=0.2))
    o.append(arc((0, -0.34, 0.72), 0.07, math.radians(200), math.radians(340), 0.016, INK, n=5))
    o += [ball((s * 0.24, -0.08, 0.06), 0.11, body, (1, 1.4, 0.6)) for s in (-1, 1)]
    o += [ball((s * 0.32, -0.12, 0.42), 0.09, body, (1, 1, 1.4)) for s in (-1, 1)]
    return o


def fruit(kind):
    if kind == 0:
        return [ball((0, 0, 0.3), 0.3, RED, (1, 1, 0.92), rough=0.3), rod((0, 0, 0.55), (0.03, 0, 0.7), 0.025, BROWN), ball((0.1, 0, 0.65), 0.08, LEAF, (1.6, 0.6, 0.4))]
    if kind == 1:
        return [ball((0, 0, 0.3), 0.3, ORANGE, rough=0.55), ball((0, 0, 0.6), 0.04, LEAF, wob=0)]
    if kind == 2:
        o = []
        for row, n in enumerate((3, 3, 2, 1)):
            for k in range(n):
                o.append(ball(((k - (n - 1) / 2) * 0.17, 0, 0.62 - row * 0.15), 0.1, PURPLE, rough=0.3, wob=0.03))
        return o + [rod((0, 0, 0.7), (0, 0, 0.82), 0.025, BROWN)]
    return [ball((0, 0, 0.22), 0.25, srgb("#9BD94A"), rough=0.4), ball((0, 0, 0.45), 0.16, srgb("#9BD94A")), rod((0, 0, 0.58), (0.03, 0, 0.7), 0.025, BROWN)]


def party_balloon(rgb):
    return [ball((0, 0, 0.5), 0.42, rgb, (1, 1, 1.15), rough=0.25, wob=0.03), cone((0, 0, 0.0), 0.0, 0.07, 0.08, rgb),
            ball((-0.14, -0.33, 0.66), 0.07, (1, 1, 1), wob=0, rough=0.05)]


# ================================================================ sprite sheets
def setup_render(scene, samples):
    scene.render.engine = "CYCLES"
    try:
        prefs = bpy.context.preferences.addons["cycles"].preferences
        for kind in ("OPTIX", "CUDA"):
            try:
                prefs.compute_device_type = kind
                prefs.get_devices()
                if any(d.type == kind for d in prefs.devices):
                    for d in prefs.devices:
                        d.use = d.type == kind
                    scene.cycles.device = "GPU"
                    print("[art] rendering on", kind)
                    break
            except TypeError:
                continue
    except Exception as e:  # CPU is fine, just slower
        print("[art] GPU setup failed, CPU:", e)
    scene.cycles.samples = samples
    scene.cycles.use_denoising = True
    scene.render.film_transparent = True
    scene.view_settings.view_transform = "Standard"
    scene.view_settings.look = "None"
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGBA"


def lights(tilt_deg):
    bpy.ops.object.light_add(type="AREA", location=(-14, -16, 22))
    k = bpy.context.active_object
    k.data.energy = 9000
    k.data.size = 14
    k.rotation_euler = Vector((14, 16, -22)).to_track_quat("-Z", "Y").to_euler()
    bpy.ops.object.light_add(type="AREA", location=(18, -10, 8))
    f = bpy.context.active_object
    f.data.energy = 3500
    f.data.size = 18
    f.rotation_euler = Vector((-18, 10, -8)).to_track_quat("-Z", "Y").to_euler()
    bpy.ops.object.light_add(type="AREA", location=(0, 18, 14))
    r = bpy.context.active_object
    r.data.energy = 2500
    r.data.size = 10
    r.rotation_euler = Vector((0, -18, -14)).to_track_quat("-Z", "Y").to_euler()
    w = bpy.data.worlds.new("w")
    w.use_nodes = True
    w.node_tree.nodes["Background"].inputs["Color"].default_value = (0.55, 0.6, 0.7, 1)
    w.node_tree.nodes["Background"].inputs["Strength"].default_value = 0.6
    bpy.context.scene.world = w


def sheet(name, items, tilt_deg, cols, px, cell):
    """items: [(key, builder, lift, spin)] lift = how far below centre the ground point sits (cells)."""
    reset()
    scene = bpy.context.scene
    rows = math.ceil(len(items) / cols)
    th = math.radians(tilt_deg)
    right = Vector((1, 0, 0))
    up = Vector((0, math.cos(th), math.sin(th)))
    view = Vector((0, math.sin(th), -math.cos(th)))
    meta = {"px": px, "cols": cols, "rows": rows, "unit": px / cell, "tilt": tilt_deg, "cells": {}}
    for i, (key, build, lift, spin) in enumerate(items):
        c, r = i % cols, i // cols
        p = right * (c + 0.5 - cols / 2) * cell - up * (r + 0.5 - rows / 2) * cell - up * lift * cell
        g = group(build(), key)
        g.location = p
        g.rotation_euler = (0, 0, math.radians(spin))
        meta["cells"][key] = [c * px, r * px, px, px, px / 2, round(px * (0.5 + lift))]
    lights(tilt_deg)
    bpy.ops.object.camera_add(location=-view * 40)
    cam = bpy.context.active_object
    cam.rotation_euler = (th, 0, 0)
    cam.data.type = "ORTHO"
    cam.data.ortho_scale = cols * cell
    cam.data.clip_end = 200
    scene.camera = cam
    scene.render.resolution_x = cols * px
    scene.render.resolution_y = rows * px
    setup_render(scene, 24 if PREVIEW else 160)
    scene.render.filepath = os.path.join(OUT, name + ".png")
    bpy.ops.render.render(write_still=True)
    json.dump(meta, open(os.path.join(OUT, name + ".json"), "w"), indent=0)
    print("[art]", name, len(items), "sprites ->", scene.render.filepath)


def sprites():
    BUG = [HOTPINK, PURPLE, ORANGE, BLUE]
    top = []
    for d, spin in (("R", 90), ("D", 0), ("L", 270), ("U", 180)):
        for f in (0, 1):
            top.append(("pip_%s%d" % (d, f), lambda f=f: hedgehog(f), 0.18, spin))
    for i, c in enumerate(BUG):
        for f in (0, 1):
            top.append(("bug%d_%d" % (i, f), lambda c=c, f=f: beetle(c, False, f), 0.15, 0))
    for f in (0, 1):
        top.append(("bugdizzy_%d" % f, lambda f=f: beetle(BLUE, True, f), 0.15, 0))
    for i, c in enumerate((srgb("#E8344E"), srgb("#4D5BFF"), srgb("#B03AE0"))):
        top.append(("berry%d" % i, lambda c=c: berry(c), 0.1, 0))
    top.append(("acorn", acorn, 0.12, 20))
    for s in range(3):
        top.append(("hedge%d" % s, lambda s=s: hedge(s), 0.12, 0))
    for s in range(2):
        top.append(("grass%d" % s, lambda s=s: tile(srgb("#A6DD5A"), s, 5), 0.0, 0))
    for s in range(2):
        top.append(("moss%d" % s, lambda s=s: hedge(10 + s, srgb("#2E8F5A"), True), 0.12, 0))
    top.append(("night", lambda: tile(srgb("#1F4D3A"), 7, 4), 0.0, 0))
    for f in (0, 1):
        top.append(("firefly_%d" % f, lambda f=f: firefly(f), 0.2, 0))
    top.append(("jar", jar, 0.2, 0))
    top.append(("drop", drop, 0.12, 0))
    sheet("top", top, 50, 8, 160, 1.6)

    front = []
    for k in range(4):
        front.append(("critter%d" % k, lambda k=k: balloon_critter(k), 0.22, 0))
    front.append(("frog", frog, 0.15, 0))
    front.append(("waterballoon", water_balloon, 0.1, 0))
    for k in range(4):
        front.append(("pal%d" % k, lambda k=k: critter(k), 0.25, -15))
    for k in range(4):
        front.append(("fruit%d" % k, lambda k=k: fruit(k), 0.12, 0))
    for k, c in enumerate((HOTPINK, BLUE, GOLD, GREEN)):
        front.append(("balloon%d" % k, lambda c=c: party_balloon(c), 0.22, 0))
    front.append(("star", lambda: [star_mesh(0.5, 0.26)], 0.0, 0))
    sheet("front", front, 82, 8, 192, 1.7)


# ================================================================ 3D models
def pom():
    body = srgb("#FF8C33")
    o = [ball((0, 0, 0.5), 0.5, body), ball((0, -0.25, 0.44), 0.33, srgb("#FFE6BF"), (1, 0.6, 1))]
    o += [cone((s * 0.25, 0, 0.88), 0.17, 0.0, 0.42, body, (s * 0.45, 0, 1)) for s in (-1, 1)]
    o += [cone((s * 0.26, -0.03, 0.9), 0.08, 0.0, 0.26, PINK, (s * 0.45, -0.1, 1)) for s in (-1, 1)]
    o += eye((-0.15, -0.42, 0.62), 0.1) + eye((0.15, -0.42, 0.62), 0.1)
    o.append(ball((0, -0.5, 0.5), 0.05, INK, wob=0))
    o.append(arc((0, -0.47, 0.44), 0.07, math.radians(200), math.radians(340), 0.016, INK, n=5))
    o += [ball((s * 0.2, -0.05, 0.07), 0.14, srgb("#E06A1A"), (1, 1.35, 0.6)) for s in (-1, 1)]
    o.append(ball((0, 0.5, 0.42), 0.14, srgb("#FFE6BF")))
    return o


def island():
    o = [cyl((0, 0, -0.12), 1.0, 0.24, srgb("#5BD16A"), bevel=0.1, verts=48)]
    bpy.ops.mesh.primitive_cone_add(radius1=0.98, radius2=0.08, depth=1.6, vertices=40, location=(0, 0, -1.04), rotation=(math.pi, 0, 0))
    c = bpy.context.active_object
    wobble(c, 0.12)
    bpy.ops.object.shade_smooth()
    c.data.materials.append(mat(DIRT))
    o.append(tag(c, DIRT))
    rnd = random.Random(5)
    for k in range(7):
        a = rnd.random() * math.tau
        o.append(ball((math.cos(a) * 0.62, math.sin(a) * 0.62, -0.5 - rnd.random() * 0.4), 0.13, srgb("#9C8F86")))
    for k in range(5):
        a = k * 1.3 + 0.4
        o += flower((math.cos(a) * 0.6, math.sin(a) * 0.6, 0.02), [GOLD, HOTPINK, WHITE][k % 3], 0.8)
    for k in range(9):
        a = k * 0.7
        o.append(ball((math.cos(a) * 0.94, math.sin(a) * 0.94, -0.1), 0.11, srgb("#4CC25E")))
    return o


def puff():
    c = srgb("#8C7BC9")
    o = [ball((0, 0, 0), 0.5, c, wob=0.15)]
    for k in range(10):
        a = k / 10 * math.tau
        o.append(cone((math.cos(a) * 0.44, math.sin(a) * 0.44, 0), 0.12, 0.0, 0.3, srgb("#6A58A8"), (math.cos(a), math.sin(a), 0.2)))
    o += eye((-0.17, -0.44, 0.1), 0.1) + eye((0.17, -0.44, 0.1), 0.1)
    o += [rod((s * 0.28, -0.46, 0.3), (s * 0.06, -0.5, 0.22), 0.03, INK) for s in (-1, 1)]
    return o


def kart(kind):
    body = [GOLD, ORANGE, PURPLE, GREEN][kind]
    o = [box((0, 0, 0.55), (1.6, 2.5, 0.5), body, 0.2), box((0, 1.2, 0.8), (1.4, 0.5, 0.4), srgb("#2A2A36"), 0.12),
         box((0, -1.25, 0.6), (1.1, 0.55, 0.32), body, 0.12)]
    for x, y in ((-0.95, 0.85), (0.95, 0.85), (-0.95, -0.9), (0.95, -0.9)):
        o.append(cyl((x, y, 0.42), 0.42, 0.38, srgb("#22232C"), rot=(0, math.pi / 2, 0), bevel=0.1))
        o.append(cyl((x * 1.12, y, 0.42), 0.18, 0.06, srgb("#D8D8E0"), rot=(0, math.pi / 2, 0)))
    o.append(rod((0, -0.35, 0.8), (0, -0.55, 1.1), 0.04, INK))
    o.append(cyl((0, -0.58, 1.13), 0.2, 0.05, INK, rot=(math.radians(60), 0, 0)))
    pal = critter(kind)
    for p in pal:
        p.location = Vector(p.location) * 0.9 + Vector((0, 0.15, 0.55))
        p.scale = Vector(p.scale) * 0.9
    return o + pal


def tree():
    o = [rod((0, 0, 0), (0, 0, 2.6), 0.28, srgb("#8A5A2B"))]
    for x, y, z, r in ((0, 0, 3.4, 1.5), (0.8, 0.3, 2.9, 1.0), (-0.7, -0.4, 3.0, 1.0), (0.1, -0.2, 4.4, 0.9)):
        o.append(ball((x, y, z), r, tuple(c * (0.85 + 0.2 * (z > 3.5)) for c in LEAF), wob=0.18))
    return o


def lolly():
    o = [rod((0, 0, 0), (0, 0, 3.4), 0.12, WHITE)]
    o.append(cyl((0, 0, 4.4), 1.2, 0.35, HOTPINK, rot=(math.pi / 2, 0, 0), bevel=0.15))
    pts = [(math.cos(a) * a / 14, -0.2, 4.4 + math.sin(a) * a / 14) for a in [i * 0.35 for i in range(46)]]
    o.append(snake(pts, 0.07, WHITE))
    return o


def rocket():
    o = [ball((0, 0, 1.1), 0.55, WHITE, (1, 1, 1.9), wob=0.04), cone((0, 0, 1.95), 0.36, 0.0, 0.6, RED)]
    for k in range(3):
        a = k / 3 * math.tau + math.pi / 2
        o.append(box((math.cos(a) * 0.5, math.sin(a) * 0.5, 0.45), (0.12, 0.5, 0.6), RED, 0.05, rot=(0, 0, a)))
    o.append(cyl((0, -0.5, 1.3), 0.22, 0.12, srgb("#3A7BD5"), rot=(math.pi / 2, 0, 0), bevel=0.04))
    o.append(cyl((0, -0.47, 1.3), 0.27, 0.06, GOLD, rot=(math.pi / 2, 0, 0)))
    o.append(cyl((0, 0, 0.12), 0.32, 0.2, srgb("#55566A")))
    return o


def flame():
    return [ball((0, 0, -0.35), 0.28, ORANGE, (1, 1, 1.8), emit=4, wob=0.2), ball((0, 0, -0.25), 0.17, GOLD, (1, 1, 1.6), emit=6, wob=0.1)]


def ring():
    bpy.ops.mesh.primitive_torus_add(major_radius=1.0, minor_radius=0.13, major_segments=64, minor_segments=16, rotation=(math.pi / 2, 0, 0))
    t = bpy.context.active_object
    wobble(t, 0.02)
    bpy.ops.object.shade_smooth()
    t.data.materials.append(mat(WHITE))
    return [tag(t, WHITE)]


def block(shape):
    if shape == "square":
        return [box((0, 0, 0.5), (1, 1, 1), WHITE, 0.12)]
    if shape == "circle":
        return [cyl((0, 0, 0.5), 0.55, 1.0, WHITE, bevel=0.1, verts=40)]
    bpy.ops.mesh.primitive_cylinder_add(radius=0.66, depth=1.0, vertices=3, location=(0, 0, 0.5), rotation=(math.pi / 2, 0, math.pi / 2))
    t = bpy.context.active_object
    b = t.modifiers.new("round", "BEVEL")
    b.width = 0.1
    b.segments = 4
    bpy.ops.object.shade_smooth()
    t.data.materials.append(mat(WHITE))
    return [tag(t, WHITE)]


def tug():
    o = [ball((0, 0, 0.35), 1.0, RED, (0.85, 1.5, 0.45), wob=0.03), box((0, 0, 0.62), (1.4, 2.4, 0.15), srgb("#F2E4C8"), 0.05)]
    o.append(box((0, 0.35, 1.05), (0.95, 0.9, 0.8), WHITE, 0.12))
    o.append(box((0, 0.35, 1.5), (1.15, 1.1, 0.12), BLUE, 0.05))
    o.append(cyl((0, -0.12, 1.05), 0.18, 0.05, SKY, rot=(math.pi / 2, 0, 0)))
    o.append(cyl((0, 0.55, 1.85), 0.18, 0.6, INK))
    o.append(cyl((0, 0.55, 1.95), 0.19, 0.12, GOLD))
    for y in (-0.7, 0.0, 0.7):
        for s in (-1, 1):
            bpy.ops.mesh.primitive_torus_add(major_radius=0.17, minor_radius=0.07, major_segments=16, minor_segments=8, location=(s * 0.86, y, 0.45), rotation=(0, math.pi / 2, 0))
            t = bpy.context.active_object
            bpy.ops.object.shade_smooth()
            t.data.materials.append(mat(srgb("#22232C")))
            o.append(tag(t, srgb("#22232C")))
    return o


def animal(kind):
    """Harbor Helper's passengers, each with a clear first sound: Duck, Pig, Cat, Frog, Bunny, Mouse."""
    if kind == "duck":
        y = srgb("#FFD23F")
        return [ball((0, 0.05, 0.32), 0.34, y, (1, 1.3, 0.8)), ball((0, -0.25, 0.72), 0.24, y), cone((0, -0.45, 0.68), 0.1, 0.0, 0.22, ORANGE, (0, -1, 0))] + eye((-0.1, -0.4, 0.82), 0.06) + eye((0.1, -0.4, 0.82), 0.06)
    if kind == "pig":
        p = srgb("#FFA8C0")
        return [ball((0, 0, 0.38), 0.42, p, (1, 1.2, 0.9)), ball((0, -0.32, 0.6), 0.28, p), cyl((0, -0.6, 0.58), 0.12, 0.1, srgb("#F07A9A"), rot=(math.pi / 2, 0, 0)),
                cone((-0.18, -0.3, 0.84), 0.09, 0.0, 0.16, p, (-0.3, -0.3, 1)), cone((0.18, -0.3, 0.84), 0.09, 0.0, 0.16, p, (0.3, -0.3, 1))] + eye((-0.11, -0.54, 0.72), 0.06) + eye((0.11, -0.54, 0.72), 0.06)
    if kind == "cat":
        c = srgb("#9AA3B5")
        return [ball((0, 0, 0.36), 0.33, c, (1, 1, 1.15)), ball((0, -0.1, 0.8), 0.27, c)] + [cone((s * 0.16, -0.08, 1.0), 0.1, 0.0, 0.2, c, (s * 0.4, 0, 1)) for s in (-1, 1)] + \
            eye((-0.1, -0.33, 0.86), 0.06) + eye((0.1, -0.33, 0.86), 0.06) + [rod((0.2, 0.3, 0.2), (0.4, 0.5, 0.6), 0.05, c)]
    if kind == "frog":
        g = srgb("#43C46A")
        return [ball((0, 0, 0.3), 0.4, g, (1.15, 1, 0.7))] + [ball((s * 0.2, -0.1, 0.56), 0.13, g) for s in (-1, 1)] + eye((-0.2, -0.2, 0.6), 0.09) + eye((0.2, -0.2, 0.6), 0.09) + \
            [arc((0, -0.36, 0.36), 0.15, math.radians(205), math.radians(335), 0.022, INK)]
    if kind == "bunny":
        w = srgb("#F2F2F2")
        return [ball((0, 0, 0.34), 0.32, w), ball((0, -0.08, 0.76), 0.25, w)] + [ball((s * 0.1, -0.02, 1.15), 0.07, w, (0.8, 0.6, 2.6)) for s in (-1, 1)] + \
            eye((-0.09, -0.3, 0.82), 0.055) + eye((0.09, -0.3, 0.82), 0.055) + [ball((0, -0.33, 0.72), 0.04, PINK, wob=0)]
    m = srgb("#B9AFA6")
    return [ball((0, 0, 0.3), 0.3, m, (1, 1.2, 0.9)), ball((0, -0.25, 0.55), 0.2, m, (1, 1.2, 1))] + [ball((s * 0.18, -0.15, 0.78), 0.14, m, (1, 0.4, 1)) for s in (-1, 1)] + \
        eye((-0.08, -0.4, 0.6), 0.05) + eye((0.08, -0.4, 0.6), 0.05) + [ball((0, -0.47, 0.52), 0.04, PINK, wob=0)]


def raft():
    return [box((x * 0.36, 0, 0.05), (0.32, 1.1, 0.14), srgb("#B5834E"), 0.05) for x in (-1, 0, 1)]


def dock():
    o = [box((0, 0.2, 0.25), (2.2, 1.6, 0.16), srgb("#B5834E"), 0.05)]
    for x in (-0.95, 0.95):
        for y in (-0.5, 0.9):
            o.append(cyl((x, y, -0.2), 0.1, 1.0, srgb("#7A5530")))
    o.append(cyl((0, 0.8, 1.0), 0.07, 1.5, srgb("#7A5530")))
    o.append(box((0, 0.8, 1.85), (1.1, 0.12, 0.9), WHITE, 0.08))
    return o


def rock():
    return [ball((0, 0, 0.1), 0.6, srgb("#9C8F86"), (1.2, 1, 0.6), wob=0.3), ball((0.4, 0.2, 0.0), 0.35, srgb("#8A7F77"), wob=0.3)]


def lily():
    return [cyl((0, 0, 0.02), 0.6, 0.06, srgb("#3FAF5A"), verts=24)] + flower((0.15, 0.1, 0.1), HOTPINK, 1.6)


def buoy():
    return [ball((0, 0, 0.3), 0.35, RED, (1, 1, 0.8)), cyl((0, 0, 0.62), 0.12, 0.4, WHITE), ball((0, 0, 0.86), 0.1, GOLD, emit=2)]


MODELS = {
    "pom": pom, "island": island, "puff": puff, "star": lambda: [star_mesh(0.5, 0.26)],
    "kart0": lambda: kart(0), "kart1": lambda: kart(1), "kart2": lambda: kart(2), "kart3": lambda: kart(3),
    "tree": tree, "lolly": lolly, "rocket": rocket, "flame": flame, "ring": ring,
    "block_square": lambda: block("square"), "block_circle": lambda: block("circle"), "block_triangle": lambda: block("triangle"),
    "tug": tug, "raft": raft, "dock": dock, "rock": rock, "lily": lily, "buoy": buoy,
}
for _a in ("duck", "pig", "cat", "frog", "bunny", "mouse"):
    MODELS["animal_" + _a] = (lambda a: lambda: animal(a))(_a)
for _c in "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ":
    MODELS["glyph_" + _c] = (lambda c: lambda: [glyph(c)])(_c)


def collect(objs):
    """Evaluate every part (modifiers applied), merge into one triangle soup with per-vertex color.
    Blender axes (z up, facing -y) become the games' (y up, facing +z): (x, y, z) -> (x, z, -y)."""
    dg = bpy.context.evaluated_depsgraph_get()
    P, N, Cc, I = [], [], [], []
    for o in objs:
        if o.type not in ("MESH", "CURVE", "FONT"):
            continue
        ev = o.evaluated_get(dg)
        me = bpy.data.meshes.new_from_object(ev, depsgraph=dg)
        me.transform(o.matrix_world)
        bm = bmesh.new()
        bm.from_mesh(me)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])   # outward, or the ink hull swallows the part
        bmesh.ops.triangulate(bm, faces=bm.faces[:])
        # keep the soft clay look but fewer triangles
        if len(bm.faces) > 600:
            bmesh.ops.dissolve_limit(bm, angle_limit=math.radians(4), verts=bm.verts[:], edges=bm.edges[:])
            bmesh.ops.triangulate(bm, faces=bm.faces[:])
        bm.normal_update()
        rgb = Vector(o.get("rgb", (0.8, 0.8, 0.8)))
        emit = o.get("emit", 0.0)
        base = len(P)
        idx = {}
        for v in bm.verts:
            idx[v.index] = len(P)
            P.append(v.co.copy())
            N.append(v.normal.copy())
            drift = 0.9 + 0.1 * noise.noise(v.co * 3.0)
            Cc.append((rgb * drift, emit))
        for f in bm.faces:
            if len(f.verts) == 3:
                I.append(tuple(idx[v.index] for v in f.verts))
        bm.free()
        bpy.data.meshes.remove(me)
    return P, N, Cc, I


def bake_ao(P, N, I, samples=24, dist=0.6):
    """Ambient occlusion per vertex by casting short rays against the model itself."""
    tree = BVHTree.FromPolygons([tuple(p) for p in P], I)
    rnd = random.Random(1)
    dirs = []
    while len(dirs) < samples:
        d = Vector((rnd.uniform(-1, 1), rnd.uniform(-1, 1), rnd.uniform(-1, 1)))
        if 0.1 < d.length <= 1:
            dirs.append(d.normalized())
    ao = []
    for p, n in zip(P, N):
        hit = tot = 0
        o = p + n * 0.004
        for d in dirs:
            c = d.dot(n)
            if c <= 0:
                d = -d
                c = -c
            tot += c
            if tree.ray_cast(o, d, dist)[0] is not None:
                hit += c
        ao.append(1 - 0.75 * (hit / tot if tot else 0))
    return ao


def die():
    o = [box((0, 0, 0.5), (1, 1, 1), WHITE, 0.16)]
    pips = {1: [(0, 0)], 2: [(-1, -1), (1, 1)], 3: [(-1, -1), (0, 0), (1, 1)], 4: [(-1, -1), (1, -1), (-1, 1), (1, 1)],
            5: [(-1, -1), (1, -1), (0, 0), (-1, 1), (1, 1)], 6: [(-1, -1), (1, -1), (-1, 0), (1, 0), (-1, 1), (1, 1)]}
    # faces: 1 front (-y), 6 back (+y), 2 top (+z), 5 bottom, 3 right (+x), 4 left; opposite faces sum to 7
    faces = {1: ((0, -1, 0), (1, 0, 0), (0, 0, 1)), 6: ((0, 1, 0), (1, 0, 0), (0, 0, 1)), 2: ((0, 0, 1), (1, 0, 0), (0, 1, 0)),
             5: ((0, 0, -1), (1, 0, 0), (0, 1, 0)), 3: ((1, 0, 0), (0, 1, 0), (0, 0, 1)), 4: ((-1, 0, 0), (0, 1, 0), (0, 0, 1))}
    for n, (nv, u, v) in faces.items():
        for a, b in pips[n]:
            p = Vector((0, 0, 0.5)) + Vector(nv) * 0.47 + Vector(u) * a * 0.24 + Vector(v) * b * 0.24
            o.append(ball(tuple(p), 0.085, RED if n == 1 else INK, (1, 1, 1), wob=0))
    return o


def basket():
    c = srgb("#C98A4A")
    bpy.ops.mesh.primitive_cone_add(radius1=0.62, radius2=0.85, depth=0.7, vertices=28, end_fill_type="NOTHING", location=(0, 0, 0.35))
    o = bpy.context.active_object
    so = o.modifiers.new("thick", "SOLIDIFY")
    so.thickness = 0.07
    wobble(o, 0.02)
    bpy.ops.object.shade_smooth()
    o.data.materials.append(mat(c))
    out = [tag(o, c)]
    for k in range(4):
        out.append(cyl((0, 0, 0.12 + k * 0.17), 0.64 + k * 0.065, 0.05, srgb("#8A5A2B"), bevel=0.02, verts=28))
    out.append(ball((0, 0, 0.05), 0.6, c, (1, 1, 0.12)))
    return out


def palm():
    trunk = srgb("#9A6A3A")
    o, pts = [], []
    for k in range(7):
        z = k * 0.55
        o.append(ball((0.12 * k * k / 6, 0, z + 0.2), 0.22 - k * 0.012, trunk, (1, 1, 1.4), wob=0.05))
        pts.append((0.12 * k * k / 6, 0, z))
    top = Vector((0.85, 0, 3.6))
    for k in range(6):
        a = k / 6 * math.tau
        d = Vector((math.cos(a), math.sin(a), -0.25))
        o.append(ball(tuple(top + d * 0.75), 0.55, LEAF, (1.8, 0.55, 0.14), rot=(0, 0.35, a)))
    o += [ball(tuple(top + Vector((math.cos(a), math.sin(a), -0.6)) * 0.22), 0.13, BROWN) for a in (0.5, 2.6, 4.4)]
    return o


def gus():
    """Gus the plus: a chunky green plus with mitten hands, little feet and a curl on top."""
    G, z = srgb("#22B45E"), 0.8
    o = [box((0, 0, z), (0.4, 0.4, 1.25), G, 0.16), box((0, 0, z), (1.25, 0.4, 0.4), G, 0.16)]
    o += eye((-0.1, -0.2, z + 0.12), 0.085) + eye((0.1, -0.2, z + 0.12), 0.085)
    o.append(arc((0, -0.205, z - 0.06), 0.09, math.pi * 1.1, math.pi * 1.9, 0.022, INK, plane="xz"))
    o += [ball((-0.17, -0.2, z - 0.03), 0.045, PINK, wob=0), ball((0.17, -0.2, z - 0.03), 0.045, PINK, wob=0)]
    o += [ball((-0.68, 0, z), 0.13, WHITE), ball((0.68, 0, z), 0.13, WHITE)]
    o += [ball((-0.12, -0.06, 0.08), 0.1, srgb("#16804A"), (1, 1.35, 0.7)), ball((0.12, -0.06, 0.08), 0.1, srgb("#16804A"), (1, 1.35, 0.7))]
    o.append(snake([(0, 0, z + 0.62), (0.06, -0.02, z + 0.76), (-0.04, -0.02, z + 0.84), (0.02, 0, z + 0.78)], 0.035, srgb("#16804A")))
    return o


def linus():
    """Linus the minus: a long, low purple bar on stubby legs, mittens at both ends, a calm smile."""
    P, z = srgb("#8B5CF6"), 0.5
    o = [box((0, 0, z), (1.45, 0.4, 0.4), P, 0.17)]
    o += eye((-0.12, -0.2, z + 0.06), 0.08) + eye((0.12, -0.2, z + 0.06), 0.08)
    o.append(arc((0, -0.205, z - 0.08), 0.1, math.pi * 1.15, math.pi * 1.85, 0.02, INK, plane="xz"))
    o += [ball((-0.24, -0.2, z - 0.05), 0.045, PINK, wob=0), ball((0.24, -0.2, z - 0.05), 0.045, PINK, wob=0)]
    o += [ball((-0.8, 0, z), 0.13, WHITE), ball((0.8, 0, z), 0.13, WHITE)]
    for x in (-0.42, 0.42):
        o.append(cyl((x, 0, 0.18), 0.08, 0.24, srgb("#6A3FD0")))
        o.append(ball((x, -0.05, 0.06), 0.1, srgb("#5B33B8"), (1, 1.35, 0.7)))
    o += [ball((-0.5, 0.0, z + 0.2), 0.05, srgb("#B79BFF")), ball((0.5, 0.0, z + 0.2), 0.05, srgb("#B79BFF"))]
    return o


def goldfish():
    """Wishing Fountains' goldfish: a round orange body nosing toward +x, a big two-lobed tail,
    a fin on top, cream belly, eyes on both sides."""
    O, F = srgb("#FF8A1F"), srgb("#FFB347")
    o = [ball((0, 0, 0.42), 0.36, O, (1.25, 0.8, 0.95)), ball((0.05, 0, 0.3), 0.24, CREAM, (1.1, 0.7, 0.6))]
    for s in (-1, 1):
        o.append(ball((-0.62, 0, 0.42 + s * 0.16), 0.2, F, (0.7, 0.16, 1.3), rot=(s * 0.55, 0, 0)))
        o += eye((0.3, s * 0.2, 0.5), 0.085, look=(1, s * 0.6, 0))
        o.append(ball((0.0, s * 0.27, 0.32), 0.12, F, (1.1, 0.25, 0.7), rot=(0, 0.5, 0)))
    o.append(ball((-0.05, 0, 0.78), 0.15, F, (1.4, 0.22, 0.9), rot=(0, -0.3, 0)))
    o.append(ball((0.46, 0, 0.36), 0.05, PINK, wob=0))
    return o


def coin():
    """a wish coin, lying flat, with a star on it"""
    o = [cyl((0, 0, 0.04), 0.3, 0.08, GOLD, verts=28, rough=0.3)]
    s = star_mesh(0.16, 0.04, srgb("#FFE27A"))
    s.location = (0, 0, 0.09)
    s.rotation_euler = (math.pi / 2, 0, 0)
    return o + [s]


MODELS.update({
    "gus": gus, "linus": linus, "goldfish": goldfish, "coin": coin,
    "pip": lambda: hedgehog(0), "bugdizzy": lambda: beetle(BLUE, True, 0), "acorn": acorn,
    "jar": jar, "drop": drop, "frog": frog, "waterballoon": water_balloon, "die": die, "basket": basket, "palm": palm,
    "firefly0": lambda: firefly(0), "firefly1": lambda: firefly(1),
})
for _i, _c in enumerate((HOTPINK, PURPLE, ORANGE, BLUE)):
    MODELS["bug%d" % _i] = (lambda c: lambda: beetle(c, False, 0))(_c)
for _i, _c in enumerate((srgb("#E8344E"), srgb("#4D5BFF"), srgb("#B03AE0"))):
    MODELS["berry%d" % _i] = (lambda c: lambda: berry(c))(_c)
for _i in range(3):
    MODELS["hedge%d" % _i] = (lambda s: lambda: hedge(s))(_i)
for _i in range(2):
    MODELS["moss%d" % _i] = (lambda s: lambda: hedge(10 + s, srgb("#2E8F5A"), True))(_i)
for _i in range(4):
    MODELS["critter%d" % _i] = (lambda k: lambda: balloon_critter(k))(_i)
    MODELS["pal%d" % _i] = (lambda k: lambda: critter(k))(_i)
    MODELS["fruit%d" % _i] = (lambda k: lambda: fruit(k))(_i)
for _i, _c in enumerate((HOTPINK, BLUE, GOLD, GREEN)):
    MODELS["balloon%d" % _i] = (lambda c: lambda: party_balloon(c))(_c)

DIGITS = ["glyph_" + c for c in "0123456789"]
LETTERS = ["glyph_" + c for c in "ABCDEFGHIJKLMNOPQRSTUVWXYZ"]
PACKS = {   # one file per game, so a page fetches only its own clay
    "hop": ["pom", "island", "puff", "star", "tree", "lolly"] + DIGITS,
    "race": ["kart0", "kart1", "kart2", "kart3", "star", "tree", "lolly"] + DIGITS,
    "rocket": ["rocket", "flame", "ring", "star", "puff", "gus", "linus"] + DIGITS,
    "tower": ["block_square", "block_circle", "block_triangle", "star", "pom"] + DIGITS,
    "berry": ["pip", "bug0", "bug1", "bug2", "bug3", "bugdizzy", "berry0", "berry1", "berry2", "acorn", "hedge0", "hedge1", "hedge2", "star"],
    "maze": ["firefly0", "firefly1", "jar", "drop", "moss0", "moss1", "star"] + DIGITS,
    "splash": ["critter0", "critter1", "critter2", "critter3", "frog", "waterballoon", "star", "glyph_C", "glyph_B", "glyph_F"],
    "party": ["pal0", "pal1", "pal2", "pal3", "fruit0", "fruit1", "fruit2", "fruit3", "balloon0", "balloon1", "balloon2", "balloon3", "star", "die", "basket", "palm", "gus", "linus"] + DIGITS,
    "wish": ["goldfish", "coin", "lily", "gus", "star", "rock"] + DIGITS,
}


def build_model(name):
    """-> (vertex bytes, triangle list, bounds) for one model, in the games' axes."""
    reset()
    objs = MODELS[name]()
    bpy.context.view_layer.update()
    P, N, C, I = collect(objs)
    ao = bake_ao(P, N, I, 12 if PREVIEW else 24)
    lo = Vector((min(p.x for p in P), min(p.y for p in P), min(p.z for p in P)))
    hi = Vector((max(p.x for p in P), max(p.y for p in P), max(p.z for p in P)))
    vb = bytearray()
    for p, n, (c, emit), a in zip(P, N, C, ao):
        lit = 1.0 if emit else a
        col = [max(0, min(255, int(255 * (min(1.0, x) ** (1 / 2.2)) * lit))) for x in c]
        nn = [max(-127, min(127, int(round(x * 127)))) for x in (n.x, n.z, -n.y)]
        vb += struct.pack("<3f3bB4B", p.x, p.z, -p.y, *nn, 0, *col, 255 if emit else 0)
    print("[art] model %-16s %6d verts %6d tris" % (name, len(P), len(I)))
    return vb, I, len(P), {"min": [lo.x, lo.z, -hi.y], "max": [hi.x, hi.z, -lo.y]}


def models():
    """Vertex: 3 x f32 position, 3 x i8 normal + pad, 4 x u8 (sRGB color with AO, emissive flag) = 20 bytes.
    Indices u16. Writes kg-art/<pack>.bin + <pack>.json."""
    built = {}
    only = [a.split('=', 1)[1].split(',') for a in ARGS if a.startswith('--packs=')]
    packs = {k: v for k, v in PACKS.items() if not only or k in only[0]}
    need = [n for n in MODELS if any(n in v for v in packs.values())]
    for name in need:
        built[name] = build_model(name)
    for pack, names in packs.items():
        vbytes, ibytes, index, vbase, ibase = bytearray(), bytearray(), {}, 0, 0
        for name in names:
            vb, I, nv, bounds = built[name]
            vbytes += vb
            for t in I:
                ibytes += struct.pack("<3H", *(vbase + i for i in t))
            index[name] = dict(first=ibase, count=len(I) * 3, **bounds)
            vbase += nv
            ibase += len(I) * 3
        assert vbase < 65536, pack + " has too many vertices for u16 indices"
        with open(os.path.join(OUT, pack + ".bin"), "wb") as f:
            f.write(vbytes)
            f.write(ibytes)
        json.dump({"stride": 20, "vertexBytes": len(vbytes), "indexBytes": len(ibytes), "models": index},
                  open(os.path.join(OUT, pack + ".json"), "w"), indent=0)
        print("[art] pack %-7s %5.0f KB  %d verts" % (pack, (len(vbytes) + len(ibytes)) / 1024, vbase))


if "sprites" in WANT:
    SEG = (40, 20)
    sprites()
if "models" in WANT:
    SEG = (20, 10)
    models()
print("[art] done")
