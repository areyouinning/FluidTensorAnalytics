"""Shared clay pieces: the clay material, lumpy blobs, and the studio rig.

Import from a script run with  blender -b --python <script>.py  (the script adds
this folder to sys.path first).
"""
import math

import bpy


def clay_material(name, rgb, prints=True):
    """Principled clay: lumpy bump, faint fingerprint swirls, slight color drift, a little subsurface."""
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    nodes, links = nt.nodes, nt.links
    bsdf = nodes["Principled BSDF"]
    bsdf.inputs["Roughness"].default_value = 0.62
    bsdf.inputs["Subsurface Weight"].default_value = 0.03
    bsdf.inputs["Subsurface Radius"].default_value = (0.4, 0.2, 0.1)

    coord = nodes.new("ShaderNodeTexCoord")

    # Color drift: hand-mixed clay is never one flat color.
    drift = nodes.new("ShaderNodeTexNoise")
    drift.inputs["Scale"].default_value = 3.0
    ramp = nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].color = (*[c * 0.85 for c in rgb], 1)
    ramp.color_ramp.elements[1].color = (*rgb, 1)
    links.new(coord.outputs["Object"], drift.inputs["Vector"])
    links.new(drift.outputs["Fac"], ramp.inputs["Fac"])
    links.new(ramp.outputs["Color"], bsdf.inputs["Base Color"])

    # Lumps: low-frequency noise, the thumb-pressed unevenness.
    lumps = nodes.new("ShaderNodeTexNoise")
    lumps.inputs["Scale"].default_value = 6.0
    lumps.inputs["Detail"].default_value = 2.0
    links.new(coord.outputs["Object"], lumps.inputs["Vector"])
    bump_lumps = nodes.new("ShaderNodeBump")
    bump_lumps.inputs["Strength"].default_value = 0.8
    bump_lumps.inputs["Distance"].default_value = 0.05
    links.new(lumps.outputs["Fac"], bump_lumps.inputs["Height"])
    normal_out = bump_lumps.outputs["Normal"]

    if prints:
        # Fingerprints: distorted wave rings, gated to patches so they read as smudged whorls.
        whorls = nodes.new("ShaderNodeTexWave")
        whorls.wave_type = "RINGS"
        whorls.inputs["Scale"].default_value = 18.0
        whorls.inputs["Distortion"].default_value = 6.0
        whorls.inputs["Detail"].default_value = 1.5
        mask = nodes.new("ShaderNodeTexNoise")
        mask.inputs["Scale"].default_value = 2.5
        mask_ramp = nodes.new("ShaderNodeValToRGB")
        mask_ramp.color_ramp.elements[0].position = 0.55
        mask_ramp.color_ramp.elements[1].position = 0.7
        links.new(coord.outputs["Object"], whorls.inputs["Vector"])
        links.new(coord.outputs["Object"], mask.inputs["Vector"])
        links.new(mask.outputs["Fac"], mask_ramp.inputs["Fac"])
        gated = nodes.new("ShaderNodeMath")
        gated.operation = "MULTIPLY"
        links.new(whorls.outputs["Fac"], gated.inputs[0])
        links.new(mask_ramp.outputs["Color"], gated.inputs[1])
        bump_prints = nodes.new("ShaderNodeBump")
        bump_prints.inputs["Strength"].default_value = 0.6
        bump_prints.inputs["Distance"].default_value = 0.01
        links.new(gated.outputs["Value"], bump_prints.inputs["Height"])
        links.new(normal_out, bump_prints.inputs["Normal"])
        normal_out = bump_prints.outputs["Normal"]

    links.new(normal_out, bsdf.inputs["Normal"])
    return mat


def blob(name, location, radius, mat, scale=(1.0, 1.0, 1.0), rotation=(0, 0, 0), wobble=0.18):
    """A lumpy ellipsoid: UV sphere, scaled, with a cloud-noise Displace so the silhouette is hand-made."""
    bpy.ops.mesh.primitive_uv_sphere_add(radius=radius, location=location, rotation=rotation,
                                         segments=48, ring_count=24)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = scale
    if wobble:
        tex = bpy.data.textures.new(name + "_wobble", type="CLOUDS")
        tex.noise_scale = 0.35
        disp = obj.modifiers.new("wobble", "DISPLACE")
        disp.texture = tex
        disp.strength = radius * wobble
    bpy.ops.object.shade_smooth()
    obj.data.materials.append(mat)
    return obj


def rod(name, start, end, radius, mat):
    """A clay snake rolled between two points (antennae, thin limbs)."""
    sx, sy, sz = start
    ex, ey, ez = end
    dx, dy, dz = ex - sx, ey - sy, ez - sz
    length = math.sqrt(dx * dx + dy * dy + dz * dz)
    bpy.ops.mesh.primitive_cylinder_add(radius=radius, depth=length, vertices=24,
                                        location=((sx + ex) / 2, (sy + ey) / 2, (sz + ez) / 2))
    obj = bpy.context.active_object
    obj.name = name
    obj.rotation_euler = (0, math.atan2(math.hypot(dx, dy), dz), math.atan2(dy, dx))
    bevel = obj.modifiers.new("round", "BEVEL")
    bevel.width = radius * 0.6
    bevel.segments = 4
    bpy.ops.object.shade_smooth()
    obj.data.materials.append(mat)
    return obj


def studio(scene, focus, cam_loc=(0, -9.0, 2.6), cam_rot_x=83, lens=35):
    """Two area lights, a camera with shallow focus, dark backdrop, green tabletop."""
    bpy.ops.object.light_add(type="AREA", location=(3, -3, 5))
    key = bpy.context.active_object
    key.data.energy = 450
    key.data.size = 3
    key.rotation_euler = (math.radians(45), 0, math.radians(45))
    bpy.ops.object.light_add(type="AREA", location=(-4, -1, 3))
    fill = bpy.context.active_object
    fill.data.energy = 250
    fill.data.size = 4
    fill.rotation_euler = (math.radians(60), 0, math.radians(-70))

    bpy.ops.object.camera_add(location=cam_loc, rotation=(math.radians(cam_rot_x), 0, 0))
    cam = bpy.context.active_object
    cam.data.lens = lens
    cam.data.dof.use_dof = True                 # shallow focus sells "tabletop miniature"
    cam.data.dof.focus_object = focus
    cam.data.dof.aperture_fstop = 2.8
    scene.camera = cam

    world = bpy.data.worlds.new("Studio")
    world.use_nodes = True
    world.node_tree.nodes["Background"].inputs["Color"].default_value = (0.05, 0.05, 0.06, 1)
    scene.world = world
    return cam
