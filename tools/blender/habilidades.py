"""Kizuna Rush: modela e renderiza as habilidades.

  - virtudes (passivas): seis amuletos omamori, um por passiva, vista 3/4, 128x128
  - efeitos dos especiais: onda do Corte do Horizonte e selo da Yumi, vistos de cima
    (o kunai da Akari vem de armas.py)

Uso (sem janela):
  blender -b -P tools/blender/habilidades.py -- virtudes saida
  blender -b -P tools/blender/habilidades.py -- efeitos saida
  blender -b -P tools/blender/habilidades.py -- virtude forca saida
"""
import math
import os
import sys

import bpy

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import armas as A  # noqa: E402
import herois as H  # noqa: E402
from herois import joint, mat, part  # noqa: E402

ARGS = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
PI = math.pi
TAU = PI * 2
GOLD = '#d4a73a'
FRONT = -0.075  # as marcas ficam um pouco à frente do tecido
GLOW = '#fff2c0'


# ---------- Virtudes: omamori ----------

def omamori(color, emblem):
    root = joint('root', None)
    root.rotation_euler = (0, 0.12, 0.06)
    cloth = mat(color, 0.75)
    gold = mat(GOLD, 0.35)
    part('cube', root, (0, 0, 0), (0.5, 0.09, 0.68), cloth, smooth=False)
    part('cube', root, (0, 0, 0), (0.46, 0.1, 0.72), cloth, smooth=False)
    part('cube', root, (0, -0.002, 0.64), (0.5, 0.105, 0.1), mat('#f4ead0', 0.7), smooth=False)  # aba de cima
    part('cube', root, (0, -0.002, -0.62), (0.5, 0.105, 0.035), gold, smooth=False)  # faixa dourada de baixo
    A.ring_of(root, 14, 0.17, 0.03, GOLD, 0, 'xz', z=0.92, kind='sphere')  # cordão
    part('cone', root, (0, 0, -0.95), (0.07, 0.07, 0.2), gold, rot=(PI, 0, 0))  # borla
    part('sphere', root, (0, 0, -0.74), 0.06, gold)
    emblem(root)
    return root


def glow_mat():
    return mat(GLOW, 0.4, 1.0)


def e_forca(root):
    for k in range(2):
        for s in (-1, 1):
            part('cube', root, (s * 0.11, FRONT, -0.12 + 0.25 * k), (0.17, 0.03, 0.04), glow_mat(), rot=(0, s * 0.75, 0), smooth=False)


def e_foco(root):
    A.ring_of(root, 22, 0.27, 0.036, GLOW, 1.0, 'xz', y=FRONT, z=0.0, kind='sphere')
    A.ring_of(root, 14, 0.15, 0.036, GLOW, 1.0, 'xz', y=FRONT, z=0.0, kind='sphere')
    part('sphere', root, (0, FRONT, 0), 0.06, glow_mat())


def e_vigor(root):
    m = glow_mat()
    for s in (-1, 1):
        part('sphere', root, (s * 0.095, FRONT, 0.09), (0.13, 0.04, 0.13), m)
    part('cube', root, (0, FRONT, -0.01), (0.135, 0.04, 0.135), m, rot=(0, PI / 4, 0), smooth=False)


def e_vento(root):
    for i in range(18):
        a = i * 0.5
        r = 0.03 + 0.014 * i
        part('sphere', root, (math.cos(a) * r, FRONT, math.sin(a) * r), 0.04, glow_mat())


def e_ima(root):
    """Magatama: conta curva em forma de vírgula."""
    m = glow_mat()
    part('sphere', root, (-0.07, FRONT, 0.1), (0.14, 0.04, 0.14), m)
    for i in range(1, 7):
        t = i / 6
        a = math.radians(160 + 110 * t)
        part('sphere', root, (0.04 + 0.2 * math.cos(a) * -1 * 0.0 + 0.2 * t, FRONT, 0.02 - 0.25 * t), (0.11 * (1 - t) + 0.03, 0.04, 0.11 * (1 - t) + 0.03), m)


def e_amplitude(root):
    for r, n in ((0.08, 10), (0.17, 16), (0.26, 22)):
        A.ring_of(root, n, r, 0.034, GLOW, 1.0, 'xz', y=FRONT, z=0.0, kind='sphere')


VIRTUDES = {
    'forca': ('#c8372d', e_forca),
    'foco': ('#2f6fd6', e_foco),
    'vigor': ('#2f9e57', e_vigor),
    'vento': ('#23a8b8', e_vento),
    'ima': ('#c23a86', e_ima),
    'amplitude': ('#7048d8', e_amplitude),
}


# ---------- Efeitos dos especiais (vista de cima) ----------

def crescent(root, R, span_deg, wmax, z, m):
    """Meia-lua lisa (uma malha só): fita que afina nas pontas, curvada para cima."""
    n = 64
    verts, faces = [], []
    for k in range(n + 1):
        t = k / n
        th = math.radians(90 + (t - 0.5) * span_deg)
        cx, cy = R * math.cos(th), R * math.sin(th) - R + 0.3
        w = wmax * math.sin(PI * t) ** 0.75
        verts.append((cx + math.cos(th) * w / 2, cy + math.sin(th) * w / 2, z))
        verts.append((cx - math.cos(th) * w / 2, cy - math.sin(th) * w / 2, z))
    for k in range(n):
        i = k * 2
        faces.append((i, i + 1, i + 3, i + 2))
    mesh = bpy.data.meshes.new('crescent')
    mesh.from_pydata(verts, [], faces)
    obj = bpy.data.objects.new('crescent', mesh)
    bpy.context.collection.objects.link(obj)
    obj.parent = root
    obj.data.materials.append(m)
    return obj


def corte():
    """Onda curva e comprida do Corte do Horizonte: borda dourada e miolo claro."""
    root = joint('root', None)
    crescent(root, 3.4, 50, 0.5, 0.0, mat('#ff9f1c', 0.4, 0.55))
    crescent(root, 3.4, 46, 0.3, 0.02, mat('#ffd36a', 0.4, 0.8))
    crescent(root, 3.4, 40, 0.12, 0.04, mat('#fff6dc', 0.4, 1.0))
    return root


def selo():
    """Selo mágico da Yumi: anéis, hexagrama e marcas de tinta, brilhando em violeta."""
    root = joint('root', None)
    violet = '#9b7bff'
    light = '#eadfff'
    A.ring_of(root, 72, 1.42, 0.035, violet, 1.6, 'xy', kind='cube')
    A.ring_of(root, 60, 1.25, 0.03, light, 1.8, 'xy', kind='cube')
    A.ring_of(root, 28, 0.42, 0.03, violet, 1.6, 'xy', kind='cube')
    for k in range(24):  # marcas entre os dois anéis
        a = k * TAU / 24
        r = 1.335
        part('cube', root, (math.cos(a) * r, math.sin(a) * r, 0), (0.06, 0.016, 0.02), mat(violet, 0.5, 1.6), rot=(0, 0, a), smooth=False)
    m = mat(light, 0.5, 1.8)
    for off in (0, PI / 3):  # dois triângulos = hexagrama
        pts = [(math.cos(off + k * TAU / 3 + PI / 2), math.sin(off + k * TAU / 3 + PI / 2)) for k in range(3)]
        for (x1, y1), (x2, y2) in zip(pts, pts[1:] + pts[:1]):
            ln = math.hypot(x2 - x1, y2 - y1)
            part('cube', root, ((x1 + x2) / 2 * 1.08, (y1 + y2) / 2 * 1.08, 0), (ln / 2 * 1.08, 0.022, 0.02), m, rot=(0, 0, math.atan2(y2 - y1, x2 - x1)), smooth=False)
    for k in range(6):  # círculos nas pontas
        a = k * TAU / 6 + PI / 2
        A.ring_of(root, 10, 0.1, 0.022, violet, 1.6, 'xy', kind='cube')
        part('sphere', root, (math.cos(a) * 1.08, math.sin(a) * 1.08, 0), 0.06, mat(light, 0.5, 2.0))
    part('sphere', root, (0, 0, 0), 0.16, mat(light, 0.5, 2.0))
    return root


EFFECTS = {
    # id: (builder, pixels por unidade, frame)
    'corte': (corte, 42, 128),
    'selo': (selo, 82, 256),
}


# ---------- Render ----------

def render_one(name, builder, ppu, outdir, frame, tilt, outline=True):
    os.makedirs(outdir, exist_ok=True)
    H.FRAME = frame
    H.CAM_TILT = tilt
    H.FEET_AT = 0.5
    H.PPU = ppu
    sc = H.setup_scene()
    if not outline:
        sc.render.use_freestyle = False
    builder()
    bpy.context.view_layer.update()
    sc.render.filepath = os.path.join(outdir, f'{name}.png')
    bpy.ops.render.render(write_still=True)


if __name__ == '__main__':
    what = ARGS[0]
    if what in ('virtudes', 'virtude'):
        names = list(VIRTUDES) if what == 'virtudes' else [ARGS[1]]
        out = ARGS[1] if what == 'virtudes' else ARGS[2]
        for n in names:
            color, emblem_fn = VIRTUDES[n]
            render_one(n, lambda c=color, e=emblem_fn: omamori(c, e), 54, out, 128, 72)
    elif what == 'efeitos':
        for n, (b, ppu, frame) in EFFECTS.items():
            render_one(n, b, ppu, ARGS[1], frame, 0, outline=(n != 'corte'))
