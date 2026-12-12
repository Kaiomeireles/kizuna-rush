"""Kizuna Rush: ferramentas compartilhadas dos mapas feitos no Blender.

Usado por asakusa.py, kyoto.py e patio.py. Cada mapa tem três partes: o chão visto de cima (um PNG grande),
os obstáculos (props 3/4, um PNG cada) e um arquivo js/data/<mapa>.js com a posição de cada obstáculo.

Aqui ficam o que os três dividem:
  ground_scene   cena de chão: câmera de cima, luz, resolução
  flat, disc, line, ring_of   formas rasas para montar o chão
  spill          poça de luz com bordas suaves (emissão + transparência), para o neon e as lanternas iluminarem o chão
  bloom          brilho pós-render: o que é claro "vaza" para a volta (ImageMagick)
  render_props   renderiza os obstáculos
  write_data     gera js/data/<mapa>.js
"""
import math
import os
import random
import shutil
import subprocess
import sys

import bpy

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import herois as H  # noqa: E402
from herois import joint, mat, part  # noqa: E402,F401

PI = math.pi
TAU = PI * 2
UNIT = 32  # pixels do jogo por unidade do Blender
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
PREVIEW = os.environ.get('KIZUNA_PREVIEW') == '1'  # KIZUNA_PREVIEW=1: render pequeno para ver rápido
PROP_FRAME = 192
BASE_AT = 0.84


# ---------- Cena do chão ----------

def ground_scene(w_units, h_units, world=0.5, sun=0.7, world_color=None):
    """Câmera ortográfica de cima, sem contorno, 32 px por unidade."""
    H.FRAME = 128
    H.CAM_TILT = 0
    H.FEET_AT = 0.5
    H.PPU = 1
    sc = H.setup_scene()
    sc.render.use_freestyle = False
    sc.render.resolution_x = w_units * UNIT
    sc.render.resolution_y = h_units * UNIT
    sc.render.resolution_percentage = 35 if PREVIEW else 100
    sc.camera.data.ortho_scale = w_units
    sc.camera.data.shift_y = 0
    bg = sc.world.node_tree.nodes['Background']
    bg.inputs['Strength'].default_value = world
    if world_color:
        bg.inputs['Color'].default_value = world_color
    for o in bpy.data.objects:
        if o.type == 'LIGHT':
            o.data.energy *= sun
    return sc


# ---------- Formas rasas ----------

def flat(root, kind, loc, scale, color, rough=0.85, emit=0.0):
    return part(kind, root, loc, scale, mat(color, rough, emit), smooth=False)


def disc(root, loc, radius, color, rough=0.85, emit=0.0, height=0.02, vertices=96):
    """Disco liso para areia, lagos, poças e anéis."""
    bpy.ops.mesh.primitive_cylinder_add(vertices=vertices, radius=radius, depth=height * 2)
    o = bpy.context.active_object
    o.parent = root
    o.location = loc
    o.data.materials.append(mat(color, rough, emit))
    bpy.ops.object.shade_smooth()
    return o


def ellipse(root, loc, rx, ry, color, rough=0.85, emit=0.0, rot=0.0, height=0.02):
    o = disc(root, loc, 1.0, color, rough, emit, height)
    o.scale = (rx, ry, 1)
    o.rotation_euler = (0, 0, rot)
    return o


def line(root, p1, p2, width, color, emit=0.0, z=0.05, rough=0.6, height=0.015):
    """Faixa reta de (x1, y1) até (x2, y2), por exemplo uma linha de neon."""
    (x1, y1), (x2, y2) = p1, p2
    length = math.hypot(x2 - x1, y2 - y1)
    o = flat(root, 'cube', ((x1 + x2) / 2, (y1 + y2) / 2, z), (length / 2, width / 2, height), color, rough, emit)
    o.rotation_euler = (0, 0, math.atan2(y2 - y1, x2 - x1))
    return o


def ring_of(root, n, radius, size, color, emit=0.0, z=0.05, kind='cube', cx=0.0, cy=0.0, rough=0.6):
    """Anel de pecinhas deitado no chão, por exemplo os traços de um círculo de luz."""
    m = mat(color, rough, emit)
    for i in range(n):
        a = i * TAU / n
        part(kind, root, (cx + math.cos(a) * radius, cy + math.sin(a) * radius, z), size, m, rot=(0, 0, a), smooth=False)


def polyline(root, points, width, color, emit=0.0, z=0.05, closed=False):
    pts = list(points) + ([points[0]] if closed else [])
    for a, b in zip(pts, pts[1:]):
        line(root, a, b, width, color, emit, z)


# ---------- Poças de luz ----------

def spill(root, x, y, radius, color, strength=1.4, z=0.3, power=1.7, scale_y=1.0):
    """Mancha de luz com borda suave: emissão misturada com transparência, mais forte no centro."""
    bpy.ops.mesh.primitive_plane_add(size=2 * radius)
    o = bpy.context.active_object
    o.parent = root
    o.location = (x, y, z)
    o.scale = (1, scale_y, 1)
    m = bpy.data.materials.new('spill')
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    uv = nt.nodes.new('ShaderNodeTexCoord')
    mapping = nt.nodes.new('ShaderNodeMapping')
    mapping.inputs['Location'].default_value = (-1, -1, 0)
    mapping.inputs['Scale'].default_value = (2, 2, 2)
    grad = nt.nodes.new('ShaderNodeTexGradient')
    grad.gradient_type = 'SPHERICAL'
    pw = nt.nodes.new('ShaderNodeMath')
    pw.operation = 'POWER'
    pw.inputs[1].default_value = power
    emission = nt.nodes.new('ShaderNodeEmission')
    emission.inputs['Color'].default_value = H.lin(color)
    emission.inputs['Strength'].default_value = strength
    clear = nt.nodes.new('ShaderNodeBsdfTransparent')
    mix = nt.nodes.new('ShaderNodeMixShader')
    out = nt.nodes.new('ShaderNodeOutputMaterial')
    nt.links.new(uv.outputs['UV'], mapping.inputs['Vector'])
    nt.links.new(mapping.outputs['Vector'], grad.inputs['Vector'])
    nt.links.new(grad.outputs['Fac'], pw.inputs[0])
    nt.links.new(pw.outputs['Value'], mix.inputs['Fac'])
    nt.links.new(clear.outputs['BSDF'], mix.inputs[1])
    nt.links.new(emission.outputs['Emission'], mix.inputs[2])
    nt.links.new(mix.outputs['Shader'], out.inputs['Surface'])
    try:
        m.surface_render_method = 'BLENDED'
    except (AttributeError, TypeError):
        m.blend_method = 'BLEND'
    o.data.materials.append(m)
    o.visible_shadow = False
    return o


# ---------- Brilho (bloom) e cor ----------

def bloom(path, threshold=62, soft=14, tight=4, gain=0.85, colors=192):
    """Faz o que é claro brilhar por volta: duas camadas de desfoque (justa e larga) somadas por cima.
    Também reduz as cores do PNG (PNG8) para o arquivo ficar leve. Precisa do `magick` (ImageMagick)."""
    magick = shutil.which('magick')
    if not magick:
        print('AVISO: ImageMagick não encontrado; o brilho foi pulado.')
        return
    tmp = path + '.tmp.png'
    cmd = [
        magick, path,
        '(', '+clone', '-level', f'{threshold}%,100%', '-blur', f'0x{soft}', '-evaluate', 'multiply', str(gain), ')',
        '-compose', 'screen', '-composite',
        '(', '+clone', '-level', f'{threshold + 8}%,100%', '-blur', f'0x{tight}', '-evaluate', 'multiply', str(gain * 0.7), ')',
        '-compose', 'screen', '-composite',
    ]
    cmd += ['-dither', 'None', '-colors', str(colors), f'PNG8:{tmp}']
    subprocess.run(cmd, check=True)
    os.replace(tmp, path)


# ---------- Render dos obstáculos e dados ----------

def render_props(builders, ppus, outdir, names=None):
    """Renderiza cada obstáculo (vista 3/4, 192 x 192) e reduz à metade para as bordas ficarem suaves."""
    os.makedirs(outdir, exist_ok=True)
    for name, build in builders.items():
        if names and name not in names:
            continue
        H.FRAME = PROP_FRAME
        H.CAM_TILT = 60
        H.FEET_AT = BASE_AT
        H.PPU = ppus[name]
        sc = H.setup_scene()
        build()
        bpy.context.view_layer.update()
        path = os.path.join(outdir, f'{name}.png')
        sc.render.filepath = path
        bpy.ops.render.render(write_still=True)
        magick = shutil.which('magick')
        if magick:
            subprocess.run([magick, 'mogrify', '-resize', '50%', path], check=True)


def write_data(outdir, const, script, w_units, h_units, image, obstacles, margin=None, ambient=None):
    """Gera js/data/<arquivo>.js: a arena e os obstáculos em pixels do jogo (+y para baixo).

    Cada obstáculo: (tipo, x, y, raio) ou (tipo, x, y, raio, {extras}); extras aceitos: solid=False
    (só enfeite), draw=False (só colisão), sr=raio da sombra (0 desliga). x e y em unidades do Blender,
    com +y para cima (norte)."""
    os.makedirs(outdir, exist_ok=True)
    rows = []
    for ob in obstacles:
        kind, x, y, r = ob[:4]
        extra = ob[4] if len(ob) > 4 else {}
        parts = [f"type: '{kind}'", f'x: {round(x * UNIT)}', f'y: {round(-y * UNIT)}', f'r: {round(r * UNIT)}']
        for key in ('solid', 'draw'):
            if key in extra:
                parts.append(f'{key}: {str(extra[key]).lower()}')
        if 'sr' in extra:
            parts.append(f"sr: {round(extra['sr'] * UNIT)}")
        rows.append('    { ' + ', '.join(parts) + ' },')
    lines = [
        f'// Gerado por tools/blender/{script}. Não edite à mão: mude o script e rode de novo.',
        '// Coordenadas em pixels do jogo, com o centro da arena em (0, 0) e y para baixo.',
        '',
        f'export const {const} = {{',
        f'  width: {w_units * UNIT},',
        f'  height: {h_units * UNIT},',
        f"  image: '{image}',",
    ]
    if margin is not None:
        lines.append(f'  margin: {margin},')
    lines += ['  obstacles: [', *rows, '  ],', '};', '']
    fname = const.split('_')[0].lower() + '.js'
    with open(os.path.join(outdir, fname), 'w', encoding='utf-8') as f:
        f.write('\n'.join(lines))
