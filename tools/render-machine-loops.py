"""Render Forma's original 3D mechanism studies with Blender and FFmpeg.

Run from the repository root:
  blender -b -t 2 -P tools/render-machine-loops.py -- OUTPUT_DIRECTORY [machine-id]
"""
import math
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

import bpy
from mathutils import Vector

TAU = math.tau
FPS = 30
FRAMES = 210
MACHINES = ('t-grif', 'velo-vert', 'velo-gorizont', 'begovaya-mech', 'grebnoy',
            'airbike', 'lyzhny', 'skillbike', 'saykl')

FRAME = (.065, .095, .14)
METAL = (.25, .33, .43)
PAD = (.035, .045, .067)
MOVING = (.94, .24, .10)
GRIP = (.18, .21, .25)
FLOOR = (.79, .84, .90)


def style(obj, color):
    obj.color = (*color, 1)
    return obj


def box(position, size, color, bevel=.035):
    bpy.ops.mesh.primitive_cube_add(size=1, location=position)
    obj = style(bpy.context.object, color)
    obj.dimensions = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    modifier = obj.modifiers.new('Rounded edges', 'BEVEL')
    modifier.width, modifier.segments = bevel, 3
    obj.modifiers.new('Weighted normals', 'WEIGHTED_NORMAL')
    return obj


def rod(start, end, radius, color):
    center = (Vector(start) + Vector(end)) / 2
    bpy.ops.mesh.primitive_cylinder_add(vertices=24, radius=radius, location=center)
    obj = style(bpy.context.object, color)
    for face in obj.data.polygons:
        face.use_smooth = len(face.vertices) == 4
    align(obj, start, end)
    return obj


def align(obj, start, end):
    start, end = Vector(start), Vector(end)
    direction = end - start
    obj.location = (start + end) / 2
    obj.rotation_euler = direction.to_track_quat('Z', 'Y').to_euler()
    obj.scale.z = direction.length / 2


def wheel(x, z, radius, color, depth=.16):
    return rod((x, -depth / 2, z), (x, depth / 2, z), radius, color)


def stand(x, z=.15, width=.98):
    rod((x, -width / 2, z), (x, width / 2, z), .065, FRAME)
    for side in (-1, 1):
        box((x, side * width / 2, .09), (.25, .19, .15), PAD)


def console(x, z):
    obj = box((x, 0, z), (.28, .46, .095), PAD)
    obj.rotation_euler.y = -.35
    return obj


def bike(kind):
    recumbent = kind == 'velo-gorizont'
    air = kind == 'airbike'
    road = kind == 'skillbike'
    spin = kind == 'saykl'
    back, front = (-1.17, 1.12) if recumbent else (-.94, .94)
    cx, cz = (.49, .46) if recumbent else (-.15, .54)
    seat_x, seat_z = (-.76, .73) if recumbent else (-.56, 1.40 if road else 1.28)
    front_z = .70 if air else .53
    stand(back)
    stand(front)
    rod((back, 0, .16), (front, 0, .16), .085, FRAME)
    rod((back, 0, .18), (cx, 0, cz), .085, FRAME)
    rod((cx, 0, cz), (front, 0, front_z), .095, FRAME)
    rod((cx, 0, cz), (seat_x, 0, seat_z), .065, METAL)
    box((seat_x, 0, seat_z), (.46 if recumbent else .35, .49 if recumbent else .27, .13), PAD)
    if recumbent:
        backrest = box((seat_x - .29, 0, seat_z + .28), (.14, .49, .64), PAD)
        backrest.rotation_euler.y = -.25
    wheel(cx, cz, .17, FRAME, .36)
    radius = .48 if air else .31 if recumbent else .37
    wheel(front, front_z, radius, FRAME, .28)
    wheel(front, front_z, radius * .82, METAL, .30)
    wheel(front, front_z, .10, FRAME, .34)
    marks = [box((front, 0, front_z), (.025, .035, radius * .55), MOVING, .008)
             for _ in range(8 if air else 3)]
    mast_x = .93 if recumbent else .57
    mast_z = 1.27 if recumbent else 1.57 if road else 1.46
    rod((front, 0, front_z), (mast_x, 0, mast_z), .060, FRAME)
    if not air:
        rod((mast_x - .15, -.35, mast_z), (mast_x - .15, .35, mast_z), .045, GRIP)
        for y in (-.35, .35):
            if road:
                rod((mast_x - .15, y, mast_z), (mast_x + .10, y, mast_z - .13), .045, GRIP)
                rod((mast_x + .10, y, mast_z - .13), (mast_x - .15, y, mast_z - .31), .045, GRIP)
            elif spin:
                rod((mast_x - .15, y, mast_z), (mast_x + .22, y, mast_z + .12), .043, GRIP)
        if not spin:
            console(mast_x, mast_z + .09)
    crank = [rod((0, 0, 0), (0, 0, 1), .042, MOVING) for _ in range(2)]
    pedals = [box((0, 0, 0), (.23, .15, .064), GRIP) for _ in range(2)]
    handles = [rod((0, 0, 0), (0, 0, 1), .046, MOVING) for _ in range(2)] if air else []
    grips = [rod((0, 0, 0), (0, 0, 1), .051, GRIP) for _ in handles]

    def motion(t):
        for i, mark in enumerate(marks):
            a = t * (7 if air else 5) + TAU * i / len(marks)
            mark.location = (front + math.sin(a) * radius * .46, -.157, front_z + math.cos(a) * radius * .46)
            mark.rotation_euler.y = a
        for i, side in enumerate((-1, 1)):
            a = t * 4 + i * math.pi
            y = side * .255
            tip = (cx + .24 * math.cos(a), y, cz + .24 * math.sin(a))
            align(crank[i], (cx, y, cz), tip)
            pedals[i].location = (tip[0], y + .09 * side, tip[2])
            if air:
                offset = .29 * math.cos(a)
                upper = (.64 + offset, side * .38, 1.52)
                align(handles[i], (.85 - offset * .55, side * .38, .38), upper)
                align(grips[i], (upper[0] - .12, upper[1], upper[2]), (upper[0] + .07, upper[1], upper[2]))

    return motion


def treadmill():
    stand(-1.43, width=1.12)
    stand(1.43, width=1.12)
    for y in (-.54, .54):
        box((0, y, .23), (3.25, .12, .32), FRAME)
        rod((1.14, y, .29), (1.32, y, 1.37), .06, FRAME)
        rod((1.32, y, 1.37), (.43, y, 1.23), .058, GRIP)
    for x in (-1.51, 1.51):
        box((x, 0, .40), (.18, 1.09, .15), FRAME)
    console(1.38, 1.47)
    slats = [box((0, 0, 0), (.092, .96, .056), MOVING if i % 7 == 0 else GRIP, .01)
             for i in range(28)]

    def motion(t):
        for i, slat in enumerate(slats):
            x = -1.51 + 3.02 * ((i / len(slats) + 3 * t / TAU) % 1)
            slat.location = (x, 0, .33 + .11 * (x / 1.51) ** 2)
            slat.rotation_euler.y = -.095 * x

    return motion


def rower():
    stand(-1.44)
    stand(1.27)
    box((-.37, 0, .33), (2.37, .16, .14), METAL)
    wheel(1.12, .51, .39, FRAME, .45)
    wheel(1.12, .51, .31, GRIP, .48)
    for y in (-.28, .28):
        foot = box((.60, y, .42), (.32, .18, .075), PAD)
        foot.rotation_euler.y = -.63
    rod((.99, 0, .58), (1.10, 0, 1.05), .035, FRAME)
    console(1.10, 1.06)
    seat = box((0, 0, .47), (.35, .39, .11), MOVING)
    handle = rod((0, -.27, .7), (0, .27, .7), .040, MOVING)
    cable = rod((0, 0, 0), (0, 0, 1), .012, METAL)

    def motion(t):
        pull = (.5 - .5 * math.cos(t))
        seat.location.x = .32 - 1.49 * pull
        handle.location.x = .67 - 1.57 * pull
        handle.location.z = .58 + .27 * pull
        align(cable, (.97, 0, .56), handle.location)

    return motion


def ski():
    stand(.51, width=1.12)
    box((-.16, 0, .10), (1.74, 1.12, .12), FRAME)
    wheel(.54, .47, .30, GRIP, .37)
    rod((.57, 0, .20), (.57, 0, 2.28), .083, FRAME)
    for y in (-.40, .40):
        rod((.57, 0, 2.20), (.45, y, 2.42), .051, FRAME)
        rod((.45, y, 2.42), (.20, y, 2.44), .048, GRIP)
    console(.50, 1.40)
    lines = [rod((0, 0, 0), (0, 0, 1), .013, METAL) for _ in range(2)]
    handles = [rod((0, 0, 0), (0, 0, 1), .047, MOVING) for _ in range(2)]

    def motion(t):
        pull = .5 - .5 * math.cos(t)
        for i, y in enumerate((-.40, .40)):
            top = (-.24 - .43 * pull, y, 2.10 - 1.25 * pull)
            align(lines[i], (.20, y, 2.43), top)
            align(handles[i], top, (top[0] - .10, y, top[2] - .13))

    return motion


def t_bar():
    stand(-1.21)
    stand(1.13, width=1.16)
    rod((-1.21, 0, .15), (1.13, 0, .15), .085, FRAME)
    for y in (-.31, .31):
        step = box((-.81, y, .26), (.52, .36, .11), METAL)
        step.rotation_euler.y = -.12
    rod((1.02, 0, .14), (.41, 0, 1.03), .082, FRAME)
    pad = box((.32, 0, 1.11), (.53, .52, .13), PAD)
    pad.rotation_euler.y = -.49
    origin = (-1.18, 0, .20)
    lever = rod(origin, (.9, 0, .45), .050, MOVING)
    handles = rod((0, -.42, 0), (0, .42, 0), .043, MOVING)
    plates = [rod((0, 0, 0), (0, 0, 1), .26, GRIP) for _ in range(2)]

    def motion(t):
        a = .16 + .21 * (.5 - .5 * math.cos(t))
        end = (origin[0] + 2.41 * math.cos(a), 0, origin[2] + 2.41 * math.sin(a))
        align(lever, origin, end)
        handles.location = (origin[0] + 1.95 * math.cos(a), 0, origin[2] + 1.95 * math.sin(a))
        for obj, y in zip(plates, (-.19, .19)):
            align(obj, (end[0], y - .058, end[2]), (end[0], y + .058, end[2]))

    return motion


def render(kind, output):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    box((0, 0, -.11), (200, 200, .18), FLOOR, .0)
    if kind in ('t-grif', 'begovaya-mech', 'grebnoy', 'lyzhny'):
        motion = {'t-grif': t_bar, 'begovaya-mech': treadmill, 'grebnoy': rower, 'lyzhny': ski}[kind]()
    else:
        motion = bike(kind)

    scene = bpy.context.scene
    scene.render.engine = 'BLENDER_WORKBENCH'
    look = scene.display.shading
    look.light = 'STUDIO'
    look.studio_light = 'paint.sl'
    look.color_type = 'OBJECT'
    look.show_shadows = True
    look.show_cavity = True
    look.cavity_type = 'BOTH'
    look.show_specular_highlight = True
    scene.display.render_aa = 'OFF'
    scene.view_settings.view_transform = 'Standard'
    bpy.ops.object.camera_add(location=(3.8, -6.2, 3.4) if kind != 'lyzhny' else (3.3, -6, 3.1))
    camera = bpy.context.object
    target = Vector((0, 0, 1.19 if kind == 'lyzhny' else .68 if kind == 'grebnoy' else .83))
    camera.rotation_euler = (target - camera.location).to_track_quat('-Z', 'Y').to_euler()
    camera.data.type = 'ORTHO'
    camera.data.ortho_scale = {'lyzhny': 4.85, 'begovaya-mech': 4.25, 'grebnoy': 4.25}.get(kind, 3.63)
    scene.camera = camera
    scene.render.resolution_x = 560
    scene.render.resolution_y = 350
    scene.render.resolution_percentage = 100
    scene.render.fps = FPS
    scene.frame_start, scene.frame_end = 1, FRAMES
    scene.render.image_settings.file_format = 'PNG'

    def update_frame(current):
        motion(TAU * (current.frame_current - 1) / FRAMES)

    bpy.app.handlers.frame_change_pre.append(update_frame)
    with tempfile.TemporaryDirectory(prefix='forma-frames-') as work:
        scene.render.filepath = str(Path(work) / 'frame-')
        try:
            bpy.ops.render.render(animation=True)
        finally:
            bpy.app.handlers.frame_change_pre.remove(update_frame)
        subprocess.run([
            shutil.which('ffmpeg') or 'ffmpeg', '-nostdin', '-loglevel', 'error', '-y',
            '-framerate', str(FPS), '-i', str(Path(work) / 'frame-%04d.png'),
            '-c:v', 'libx264', '-threads', '2', '-crf', '21', '-pix_fmt', 'yuv420p',
            '-movflags', '+faststart', str(output / f'anim-ddx-{kind}.mp4'),
        ], check=True)


if __name__ == '__main__':
    args = sys.argv[sys.argv.index('--') + 1:]
    output = Path(args[0]).resolve()
    output.mkdir(parents=True, exist_ok=True)
    for kind in args[1:] or MACHINES:
        render(kind, output)
