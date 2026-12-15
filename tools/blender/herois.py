"""Kizuna Rush: modela, anima e renderiza os heróis em sprites.

Uso (sem janela):
  blender -b -P tools/blender/herois.py -- akari saida/akari
  blender -b -P tools/blender/herois.py -- all saida --preview   (só 1 quadro por direção)
  blender -b -P tools/blender/herois.py -- all saida --size=288 --only=idle   (versão grande para o menu)

Gera quadros idle_dD_fF.png e run_dD_fF.png (128x128, fundo transparente).
O modelo olha para +X e gira em volta de Z, a câmera nunca se move.
"""
import math
import os
import sys

import bpy
from mathutils import Vector

ARGS = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
def _option(name, default):
    for arg in ARGS:
        if arg.startswith(f'--{name}='):
            return arg.split('=', 1)[1]
    return default


FRAME = int(_option('size', 128))  # lado do quadro final; o jogo usa 128, o menu usa uma versão maior
ZOOM = float(_option('zoom', 1))  # >1: quadro maior com o herói do mesmo tamanho, para skins com asas, caudas e halos
SCALE = FRAME / 128 / ZOOM  # tudo que é medido em pixels cresce junto
SKIN_ID = _option('skin', '')  # '' é o uniforme original; senão o id de uma skin de skins_data.py
ONLY = _option('only', '')  # '' renderiza idle e run; 'idle' só a animação parada
SS = 2  # renderiza com o dobro e reduz depois, para bordas suaves
EMOTES = ['aceno', 'comemorar', 'reverencia', 'desafio']  # ordem das linhas em emotes.png
FRAMES = {'idle': 4, 'run': 6, **{name: 6 for name in EMOTES}}
CAM_TILT = 60  # inclinação da câmera em graus a partir da vertical (olhando para baixo)
PPU = 46 * FRAME / 128 / ZOOM  # pixels (quadro final) por unidade do Blender
FEET_AT = 0.85


def pal(key, default):
    """Cor da skin atual para `key`; sem skin (ou sem a chave) vale a cor original do herói."""
    if not SKIN_ID:
        return default
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    import skins_data
    return skins_data.SKINS.get(SKIN_ID, {}).get('palette', {}).get(key, default)


def lin(hexcolor):
    h = hexcolor.lstrip('#')
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return [(v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4) for v in c] + [1]


_mats = {}


def mat(hexcolor, rough=0.55, emit=0.0):
    key = (hexcolor, rough, emit)
    if key in _mats:
        return _mats[key]
    m = bpy.data.materials.new(f'm{len(_mats)}')
    m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = lin(hexcolor)
    b.inputs['Roughness'].default_value = rough
    if emit:
        b.inputs['Emission Color'].default_value = lin(hexcolor)
        b.inputs['Emission Strength'].default_value = emit
    _mats[key] = m
    return m


def joint(name, parent, loc=(0, 0, 0)):
    o = bpy.data.objects.new(name, None)
    bpy.context.collection.objects.link(o)
    o.parent = parent
    o.location = loc
    return o


def part(kind, parent, loc, scale, m, rot=(0, 0, 0), smooth=True):
    if kind == 'sphere':
        bpy.ops.mesh.primitive_uv_sphere_add(segments=18, ring_count=10, radius=1)
    elif kind == 'cube':
        bpy.ops.mesh.primitive_cube_add(size=2)
    elif kind == 'cyl':
        bpy.ops.mesh.primitive_cylinder_add(vertices=14, radius=1, depth=2)
    elif kind == 'cone':
        bpy.ops.mesh.primitive_cone_add(vertices=14, radius1=1, radius2=0, depth=2)
    elif kind == 'frustum':  # cilindro mais fino em cima
        bpy.ops.mesh.primitive_cone_add(vertices=16, radius1=1, radius2=0.55, depth=2)
    o = bpy.context.active_object
    o.parent = parent
    o.location = loc
    o.scale = (scale, scale, scale) if isinstance(scale, (int, float)) else scale
    o.rotation_euler = rot
    o.data.materials.append(m)
    if smooth:
        bpy.ops.object.shade_smooth()
    return o


def limb_chain(parent, side, top, up_len, lo_len, r_up, r_lo, m_up, m_lo, m_end, y, end_r, name):
    """Braço ou perna em duas partes com junta no meio."""
    j1 = joint(f'{name}1', parent, (0, y, top))
    part('sphere', j1, (0, 0, -up_len / 2), (r_up, r_up, up_len / 2 + r_up * 0.35), m_up)
    j2 = joint(f'{name}2', j1, (0, 0, -up_len))
    part('sphere', j2, (0, 0, -lo_len / 2), (r_lo, r_lo, lo_len / 2 + r_lo * 0.35), m_lo)
    end = part('sphere', j2, (0.02, 0, -lo_len), end_r, m_end)
    return j1, j2, end


def chain(parent, n, seg, size, m, loc, name):
    """Cauda de cachecol ou cabelo: segmentos em fila que balançam."""
    joints, p = [], joint(f'{name}0', parent, loc)
    joints.append(p)
    for i in range(n):
        k = 1 - i * 0.09
        part('sphere', p, (-seg / 2, 0, 0), (seg * 0.95, size[1] * k, size[2] * k), m)
        p = joint(f'{name}{i + 1}', p, (-seg, 0, 0))
        joints.append(p)
    return joints


# ---------------------------------------------------------------- personagens

SKIN = '#ffd2b0'
DARK = '#23202e'
EYE = '#2a1b24'


def eyes(head, y=0.15, z=0.0, size=1.0):
    for s in (-1, 1):
        part('sphere', head, (0.355, s * y, z), (0.05, 0.075 * size, 0.105 * size), mat(EYE, 0.2))
        part('sphere', head, (0.385, s * y + 0.015, z + 0.045), (0.02, 0.025, 0.03), mat('#ffffff', 0.2, 0.6))
    for s in (-1, 1):  # bochechas
        part('sphere', head, (0.34, s * (y + 0.1), z - 0.1), (0.03, 0.06, 0.035), mat('#ff9a9a', 0.7))


def base(spec):
    """Corpo comum; cada herói só troca cores e acessórios."""
    root = joint('root', None)
    S = spec
    pelvis = joint('pelvis', root, (0, 0, 0.62))
    torso = joint('torso', pelvis, (0, 0, 0.0))
    # peito e cintura
    part('sphere', torso, (0, 0, 0.27), (S.get('chest_x', 0.25), S.get('chest_y', 0.32), 0.3), mat(S['top']))
    part('sphere', torso, (0, 0, 0.02), (0.22, 0.27, 0.2), mat(S.get('belt_base', S['top'])))
    part('cyl', torso, (0, 0, 0.08), (0.235, 0.285, 0.045), mat(S['belt'], 0.4))
    part('cube', torso, (0.235, 0, 0.08), (0.025, 0.07, 0.06), mat('#d9d9e0', 0.25), smooth=False)
    # pescoço e cabeça
    head = joint('head', torso, (0, 0, 0.76))
    head.scale = (0.9, 0.9, 0.9)
    part('cyl', torso, (0, 0, 0.52), (0.09, 0.09, 0.08), mat(SKIN))
    part('sphere', head, (0, 0, 0), (0.4, 0.42, 0.4), mat(SKIN, 0.6))
    eyes(head)
    # braços
    arms = []
    for s, nm in ((1, 'armL'), (-1, 'armR')):
        a1, a2, hand = limb_chain(
            torso, s, 0.46, 0.27, 0.24, 0.085, 0.075, mat(S['sleeve']), mat(S['forearm']), mat(SKIN),
            s * (S.get('shoulder', 0.33)), 0.085, nm)
        part('sphere', torso, (0, s * S.get('shoulder', 0.33), 0.46), (0.11, 0.11, 0.11), mat(S['shoulder_c'], 0.5))
        arms.append((a1, a2))
    # pernas
    legs = []
    for s, nm in ((1, 'legL'), (-1, 'legR')):
        l1, l2, foot = limb_chain(
            pelvis, s, 0.0, 0.33, 0.27, S.get('thigh_r', 0.12), S.get('shin_r', 0.1), mat(S['pants']),
            mat(S['pants']), mat(S['boots'], 0.5), s * 0.14, 0.1, nm)
        foot.scale = (0.17, 0.11, 0.09)
        foot.location = (0.07, 0, -0.27 - 0.01)
        legs.append((l1, l2))
    return dict(root=root, pelvis=pelvis, torso=torso, head=head, arms=arms, legs=legs, extra=[], shoulder=S.get('shoulder', 0.33), anim_fns=[])


def build_akari():
    PINK = pal('main', '#ff4d8d')
    DK = pal('dark', '#2b2438')
    sp = dict(top=PINK, belt=DK, sleeve=DK, forearm=DK, shoulder_c=PINK,
              pants=DK, boots=pal('boots', '#1c1824'))
    r = base(sp)
    head, torso = r['head'], r['torso']
    hair = mat(pal('hair', '#33284f'), 0.28)
    # cabelo: calota, franja e rabo de cavalo
    part('sphere', head, (-0.05, 0, 0.1), (0.44, 0.45, 0.4), hair)
    for i, y in enumerate((-0.27, -0.14, 0.0, 0.14, 0.27)):
        part('sphere', head, (0.3 - abs(y) * 0.35, y, 0.31 - abs(y) * 0.1), (0.16, 0.14, 0.15), hair, rot=(0, 0.5, 0))
    part('sphere', head, (0.0, 0.4, -0.04), (0.1, 0.07, 0.2), hair)
    part('sphere', head, (0.0, -0.4, -0.04), (0.1, 0.07, 0.2), hair)
    # testeira de ninja
    part('cyl', head, (0.0, 0, 0.24), (0.425, 0.435, 0.06), mat(PINK, 0.4), smooth=True)
    part('cube', head, (0.43, 0, 0.24), (0.02, 0.15, 0.08), mat('#e8e8f2', 0.15), smooth=False)
    part('cube', head, (0.447, 0, 0.24), (0.01, 0.07, 0.04), mat(PINK, 0.3), smooth=False)
    # rabo de cavalo
    tail = chain(head, 4, 0.2, (0, 0.11, 0.11), hair, (-0.38, 0, 0.18), 'tail')
    part('sphere', head, (-0.38, 0, 0.18), (0.09, 0.14, 0.14), mat(PINK, 0.4))
    # cachecol longo
    scarf = chain(torso, 6, 0.2, (0, 0.13, 0.045), mat(PINK, 0.5), (-0.1, 0, 0.5), 'scarf')
    part('cyl', torso, (0, 0, 0.5), (0.2, 0.27, 0.07), mat(PINK, 0.5))
    # kunai na coxa e bolsa
    k = joint('kunai', r['pelvis'], (-0.05, 0.27, -0.02))
    part('cone', k, (0, 0, 0.0), (0.04, 0.02, 0.17), mat('#c9ced8', 0.2), rot=(math.pi, 0, 0), smooth=False)
    part('cyl', k, (0, 0, 0.17), (0.03, 0.03, 0.07), mat(DK))
    part('cube', r['torso'], (-0.27, 0, 0.12), (0.07, 0.17, 0.09), mat('#3a3150'), smooth=False)
    r.update(name='akari', tail=tail, scarf=scarf, style='ninja')
    return r


def build_daichi():
    AMB = pal('main', '#ffb020')
    TOP = pal('top', '#f4f0ea')
    PANTS = pal('pants', '#2b3566')
    ARMOR = pal('armor', '#23202e')
    sp = dict(top=TOP, belt=pal('belt', '#23202e'), sleeve=AMB, forearm=AMB, shoulder_c=pal('under', '#e89a10'), pants=PANTS,
              boots=pal('boots', '#171420'), chest_x=0.27, chest_y=0.36, shoulder=0.38, thigh_r=0.14, shin_r=0.12,
              belt_base=PANTS)
    r = base(sp)
    head, torso, pelvis = r['head'], r['torso'], r['pelvis']
    hair = mat(pal('hair', '#2a2238'), 0.28)
    part('sphere', head, (-0.05, 0, 0.1), (0.44, 0.45, 0.4), hair)
    for y in (-0.26, -0.13, 0.0, 0.13, 0.26):
        part('sphere', head, (0.3 - abs(y) * 0.3, y, 0.29 - abs(y) * 0.1), (0.15, 0.13, 0.15), hair, rot=(0, 0.45, 0))
    part('sphere', head, (0.0, 0.4, -0.05), (0.1, 0.07, 0.2), hair)
    part('sphere', head, (0.0, -0.4, -0.05), (0.1, 0.07, 0.2), hair)
    # coque de samurai
    part('sphere', head, (-0.12, 0, 0.5), (0.13, 0.13, 0.14), hair)
    part('cyl', head, (-0.12, 0, 0.4), (0.07, 0.07, 0.07), mat('#e8e8f2', 0.4))
    # testeira branca
    part('cyl', head, (0.0, 0, 0.22), (0.425, 0.435, 0.05), mat(TOP, 0.5))
    # sobrancelhas firmes
    for s in (-1, 1):
        part('cube', head, (0.37, s * 0.15, 0.1), (0.015, 0.07, 0.02), hair, rot=(s * 0.25, 0, 0), smooth=False)
    # haori: abas amarelas sobre o peito e manga larga
    part('sphere', torso, (0, 0, 0.3), (0.29, 0.39, 0.3), mat(AMB, 0.55))
    part('cube', torso, (0.27, 0, 0.36), (0.02, 0.1, 0.24), mat(TOP), smooth=False)
    # saia/hakama
    part('frustum', pelvis, (0, 0, -0.18), (0.33, 0.36, 0.2), mat(PANTS, 0.6), rot=(math.pi, 0, 0))
    # katana na cintura (esquerda), com bainha
    sw = joint('sword', pelvis, (0.0, 0.3, 0.08))
    sw.rotation_euler = (0, 1.25, 0)
    part('cyl', sw, (0, 0, -0.5), (0.04, 0.04, 0.5), mat('#15121c', 0.3))
    part('cyl', sw, (0, 0, 0.05), (0.075, 0.075, 0.015), mat('#d9b44a', 0.3))
    part('cyl', sw, (0, 0, 0.2), (0.032, 0.032, 0.15), mat('#e8e8f2', 0.5))
    part('sphere', sw, (0, 0, 0.35), (0.04, 0.04, 0.04), mat('#d9b44a', 0.3))
    # protetores de ombro
    for s in (-1, 1):
        part('sphere', torso, (0, s * 0.4, 0.5), (0.15, 0.17, 0.09), mat(ARMOR, 0.4))
    r.update(name='daichi', tail=[], scarf=[], style='samurai')
    return r


def build_yumi():
    VIO = pal('main', '#7c5cff')
    LT = pal('light', '#f1eefc')
    sp = dict(top=LT, belt=pal('belt', '#e84a6f'), sleeve=LT, forearm=LT, shoulder_c=VIO,
              pants=LT, boots=pal('boots', '#cfc8ee'), chest_x=0.24, shoulder=0.32, thigh_r=0.1, shin_r=0.09,
              belt_base=VIO)
    r = base(sp)
    head, torso, pelvis = r['head'], r['torso'], r['pelvis']
    hair = mat(pal('hair', '#4a3a92'), 0.28)
    hair2 = mat(pal('hair2', '#5a49ad'), 0.28)
    # cabelo longo
    part('sphere', head, (-0.06, 0, 0.1), (0.46, 0.47, 0.42), hair)
    for y in (-0.26, -0.13, 0.0, 0.13, 0.26):
        part('sphere', head, (0.3 - abs(y) * 0.3, y, 0.3 - abs(y) * 0.08), (0.15, 0.13, 0.15), hair, rot=(0, 0.5, 0))
    for s in (-1, 1):
        part('sphere', head, (0.0, s * 0.4, -0.2), (0.1, 0.075, 0.35), hair)
    back = chain(head, 5, 0.2, (0, 0.2, 0.1), hair2, (-0.38, 0, 0.0), 'hairb')
    r['tail'] = back
    # chapéu de onmyoji (eboshi)
    part('cyl', head, (-0.02, 0, 0.42), (0.2, 0.2, 0.12), mat(pal('hat', '#15121c'), 0.4))
    part('cube', head, (-0.1, 0, 0.62), (0.1, 0.11, 0.12), mat(pal('hat', '#15121c'), 0.4), rot=(0, 0.25, 0), smooth=False)
    part('cyl', head, (-0.02, 0, 0.31), (0.23, 0.23, 0.025), mat(VIO, 0.4))
    # roupa: peito branco, saia violeta ampla, faixa rosa
    part('sphere', torso, (0, 0, 0.3), (0.27, 0.34, 0.3), mat(LT, 0.6))
    part('sphere', torso, (0.2, 0, 0.42), (0.1, 0.1, 0.25), mat(VIO), rot=(0, 0.3, 0))
    skirt = joint('skirt', pelvis, (0, 0, 0.08))
    part('frustum', skirt, (0, 0, -0.26), (0.46, 0.46, 0.3), mat(VIO, 0.55), rot=(math.pi, 0, 0))
    part('cyl', skirt, (0, 0, -0.5), (0.47, 0.47, 0.03), mat('#e8e0ff', 0.5))
    # mangas largas (pontas pendentes)
    for s, (a1, a2) in zip((1, -1), r['arms']):
        part('sphere', a2, (0, 0, -0.1), (0.17, 0.15, 0.22), mat(LT, 0.6))
        part('sphere', a2, (0, 0, -0.27), (0.16, 0.14, 0.05), mat(VIO, 0.5))
    # ofudas: papéis de selo que giram em volta dela
    orbit = joint('orbit', pelvis, (0, 0, 0.62))
    tags = []
    for i in range(3):
        t = joint(f'tag{i}', orbit)
        pivot = joint(f'tagp{i}', t, (0.62, 0, 0.1))
        part('cube', pivot, (0, 0, 0), (0.01, 0.1, 0.17), mat('#fffaf0', 0.5, 0.25), smooth=False)
        part('cube', pivot, (0.012, 0, 0.02), (0.005, 0.03, 0.09), mat('#d8344c', 0.5, 0.6), smooth=False)
        tags.append((t, pivot))
    r.update(name='yumi', scarf=[], style='onmyoji', orbit=orbit, tags=tags, skirt=skirt)
    return r


BUILDERS = {'akari': build_akari, 'daichi': build_daichi, 'yumi': build_yumi}


# ------------------------------------------------------------------- animação

def emote_pose(r, anim, f):
    """Poses dos emotes, para o herói de frente: acenar, comemorar, reverência e desafio."""
    t = f / FRAMES[anim]
    p = 2 * math.pi * t
    pel, tor, head = r['pelvis'], r['torso'], r['head']
    (aL1, aL2), (aR1, aR2) = r['arms']
    (lL1, lL2), (lR1, lR2) = r['legs']
    pel.location = Vector((0, 0, 0.62))
    for i, (l1, l2) in enumerate(((lL1, lL2), (lR1, lR2))):
        l1.rotation_euler = (0, 0.05 * (1 if i else -1), 0)
        l2.rotation_euler = (0, 0.1 if i else 0.0, 0)
    aL1.rotation_euler = (0.16, 0.05, 0)
    aL2.rotation_euler = (0, -0.25, 0)
    aR1.rotation_euler = (-0.16, 0.05, 0)
    aR2.rotation_euler = (0, -0.25, 0)
    head.rotation_euler = (0, 0, 0)
    if anim == 'aceno':  # braço direito no alto, antebraço balançando
        aR1.rotation_euler = (-2.5, 0, 0)
        aR2.rotation_euler = (0.55 * math.sin(2 * p), -0.35, 0)
        head.rotation_euler = (0.1 * math.sin(p), 0.0, 0.12)
        tor.rotation_euler = (0.06 * math.sin(p), 0, 0)
    elif anim == 'comemorar':  # pulo com os dois braços para cima
        up = math.sin(math.pi * t)
        pel.location.z = 0.62 + 0.24 * up
        aL1.rotation_euler = (2.55 + 0.15 * math.sin(2 * p), 0, 0)
        aR1.rotation_euler = (-2.55 - 0.15 * math.sin(2 * p), 0, 0)
        aL2.rotation_euler = (0, -0.1, 0)
        aR2.rotation_euler = (0, -0.1, 0)
        for l1, l2 in ((lL1, lL2), (lR1, lR2)):
            l1.rotation_euler = (0, -0.5 * (1 - up) , 0)
            l2.rotation_euler = (0, 0.9 * (1 - up) + 0.3 * up, 0)
        head.rotation_euler = (0, -0.25 * up, 0)
    elif anim == 'reverencia':  # inclina o tronco e volta
        bow = math.sin(math.pi * t)
        tor.rotation_euler = (0, 0.95 * bow, 0)
        head.rotation_euler = (0, 0.25 * bow, 0)
        aL1.rotation_euler = (0.1, -0.35 * bow, 0)
        aR1.rotation_euler = (-0.1, -0.35 * bow, 0)
        aL2.rotation_euler = (0, -1.0 * bow - 0.25, 0)
        aR2.rotation_euler = (0, -1.0 * bow - 0.25, 0)
        pel.location.z = 0.62 - 0.04 * bow
    elif anim == 'desafio':  # punhos fechados à frente, peito aberto e cabeça erguida
        pulse = 0.5 + 0.5 * math.sin(2 * p)
        aL1.rotation_euler = (0.5, -0.7, 0)
        aR1.rotation_euler = (-0.5, -0.7, 0)
        aL2.rotation_euler = (0, -1.9 - 0.15 * pulse, 0)
        aR2.rotation_euler = (0, -1.9 - 0.15 * pulse, 0)
        lL1.rotation_euler = (0.2, 0, 0)
        lR1.rotation_euler = (-0.2, 0, 0)
        pel.location.z = 0.62 - 0.05
        tor.rotation_euler = (0, -0.12, 0.08 * math.sin(p))
        head.rotation_euler = (0, -0.2, 0.1 * math.sin(p))


def pose(r, anim, f):
    n = FRAMES[anim]
    t = f / n
    p = 2 * math.pi * t
    pel, tor, head = r['pelvis'], r['torso'], r['head']
    style = r['style']
    for j in [pel, tor, head] + [x for a in r['arms'] for x in a] + [x for l in r['legs'] for x in l]:
        j.rotation_euler = (0, 0, 0)
    pel.location = Vector((0, 0, 0.62))
    lean = 0.0
    if anim in EMOTES:
        emote_pose(r, anim, f)
    elif anim == 'idle':
        pel.location.z = 0.62 + 0.012 * math.sin(p)
        tor.scale = (1, 1, 1 + 0.015 * math.sin(p))
        head.rotation_euler = (0, 0.03 * math.sin(p + 0.8), 0.05 * math.sin(p))
        for i, (a1, a2) in enumerate(r['arms']):
            side = 1 if i == 0 else -1
            a1.rotation_euler = (side * 0.16, 0.05 * math.sin(p + i), 0)
            a2.rotation_euler = (0, -0.25 - 0.04 * math.sin(p), 0)
        for i, (l1, l2) in enumerate(r['legs']):
            l1.rotation_euler = (0, 0.05 * (1 if i else -1), 0)
            l2.rotation_euler = (0, 0.1 if i else 0.0, 0)
        if style == 'samurai':  # mão esquerda segura a bainha
            r['arms'][0][0].rotation_euler = (0.1, -0.5, 0)
            r['arms'][0][1].rotation_euler = (0, -1.0, 0)
    else:
        tor.scale = (1, 1, 1)
        lean = {'ninja': 0.38, 'samurai': 0.2, 'onmyoji': 0.14}[style]
        amp = {'ninja': 1.0, 'samurai': 0.85, 'onmyoji': 0.7}[style]
        pel.location.z = 0.62 - 0.03 + 0.045 * math.cos(2 * p) * (-1) - 0.03 * (1 if style == 'ninja' else 0.5) * 0
        pel.rotation_euler = (0, lean, 0.08 * math.sin(p))
        tor.rotation_euler = (0, 0.05, -0.12 * math.sin(p))
        head.rotation_euler = (0, -lean * 0.8, 0.05 * math.sin(p))
        for i, (l1, l2) in enumerate(r['legs']):
            ph = p + (math.pi if i else 0)
            s, c = math.sin(ph), math.cos(ph)
            l1.rotation_euler = (0, -0.95 * amp * s, 0)
            l2.rotation_euler = (0, 1.5 * amp * max(0.0, c) + 0.1, 0)
        for i, (a1, a2) in enumerate(r['arms']):
            side = 1 if i == 0 else -1
            ph = p + (0 if i else math.pi)
            s = math.sin(ph)
            if style == 'ninja':  # braços para trás, estilo ninja
                a1.rotation_euler = (side * 0.12, 0.95 + 0.35 * s, 0)
                a2.rotation_euler = (0, -0.25, 0)
            elif style == 'samurai':
                if i == 0:
                    a1.rotation_euler = (0.1, -0.5, 0)
                    a2.rotation_euler = (0, -1.0, 0)
                else:
                    a1.rotation_euler = (side * 0.1, 0.9 * s, 0)
                    a2.rotation_euler = (0, -1.1, 0)
            else:
                a1.rotation_euler = (side * 0.25, 0.7 * s, 0)
                a2.rotation_euler = (0, -0.9 + 0.2 * s, 0)
    # acessórios
    for i, j in enumerate(r.get('tail', [])):
        flow = 0.25 if anim == 'idle' else 0.5
        amp = 0.08 if anim == 'idle' else 0.22
        j.rotation_euler = (0, (0.5 if anim == 'run' else 0.15) * (1 if i == 0 else 0.25) + amp * math.sin(p - i * 0.9), 0.15 * math.sin(p - i * 0.8) * flow)
    for i, j in enumerate(r.get('scarf', [])):
        if anim == 'run':
            j.rotation_euler = (0, -0.1 + 0.2 * math.sin(p * 1 - i * 0.9), 0.35 * math.sin(p - i * 0.7))
        else:
            j.rotation_euler = (0, 0.55 + 0.05 * i + 0.05 * math.sin(p - i * 0.8), 0.06 * math.sin(p - i * 0.7))
    if style == 'onmyoji':
        r['skirt'].rotation_euler = (0, 0, 0)
        r['skirt'].scale = (1 + 0.04 * math.sin(2 * p), 1 + 0.04 * math.sin(2 * p), 1)
        r['orbit'].rotation_euler = (0, 0, -p)
        for i, (tj, pv) in enumerate(r['tags']):
            tj.rotation_euler = (0, 0, i * 2 * math.pi / 3)
            pv.location.z = 0.1 + 0.05 * math.sin(p + i * 2.1)
            pv.rotation_euler = (0, 0.2, 0.1 * math.sin(p + i))
    for fn in r.get('anim_fns', []):  # módulos das skins (capa, caudas, asas) se mexem aqui
        fn(anim, p)



# ------------------------------------------------------------------ skins

def add_extras(r, hero, skin):
    """Aplica os módulos da skin (armadura, capa, máscara, caudas, asas...) de skins_mods.py."""
    if not skin:
        return
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    import skins_data
    import skins_mods
    skins_mods.install(sys.modules[__name__])
    spec = skins_data.SKINS[skin]
    for name, kwargs in spec.get('mods', []):
        skins_mods.MODS[name](r, spec, **kwargs)


# ---------------------------------------------------------------- cena e render

def setup_scene():
    _mats.clear()
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    try:
        sc.render.engine = 'BLENDER_EEVEE'
    except TypeError:
        sc.render.engine = 'BLENDER_EEVEE_NEXT'
    sc.render.resolution_x = sc.render.resolution_y = FRAME * SS
    sc.render.resolution_percentage = 100
    sc.render.film_transparent = True
    sc.render.image_settings.file_format = 'PNG'
    sc.render.image_settings.color_mode = 'RGBA'
    sc.view_settings.view_transform = 'Standard'
    w = bpy.data.worlds.new('w')
    w.use_nodes = True
    bg = w.node_tree.nodes['Background']
    bg.inputs['Color'].default_value = (0.72, 0.7, 0.85, 1)
    bg.inputs['Strength'].default_value = 0.85
    sc.world = w
    # câmera ortográfica fixa
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam'))
    bpy.context.collection.objects.link(cam)
    cam.data.type = 'ORTHO'
    cam.data.ortho_scale = FRAME / PPU
    tilt = math.radians(CAM_TILT)
    d = 10
    cam.rotation_euler = (tilt, 0, 0)
    # câmera olha para +Y a partir de -Y; mira na origem
    cam.location = (0, -d * math.sin(tilt), d * math.cos(tilt))
    cam.data.shift_y = FEET_AT - 0.5  # empurra o herói para baixo no quadro
    sc.camera = cam
    # luz fixa vinda de cima e do noroeste (-X, +Y), igual em todas as direções
    sun = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN'))
    bpy.context.collection.objects.link(sun)
    sun.data.energy = 3.2
    sun.data.angle = math.radians(25)
    sun.rotation_euler = (math.radians(40), math.radians(-25), math.radians(-35))
    fill = bpy.data.objects.new('fill', bpy.data.lights.new('fill', 'SUN'))
    bpy.context.collection.objects.link(fill)
    fill.data.energy = 1.0
    fill.rotation_euler = (math.radians(70), math.radians(30), math.radians(140))
    # contorno escuro
    sc.render.use_freestyle = True
    sc.render.line_thickness_mode = 'ABSOLUTE'
    sc.render.line_thickness = 1.6 * SS * 0.5 * (SCALE ** 0.5)
    vl = bpy.context.view_layer
    vl.use_freestyle = True
    ls = vl.freestyle_settings.linesets.new('outline') if not vl.freestyle_settings.linesets else vl.freestyle_settings.linesets[0]
    if ls.linestyle is None:
        ls.linestyle = bpy.data.linestyles.new('outline')
    ls.select_silhouette = True
    ls.select_border = True
    ls.select_crease = False
    ls.linestyle.color = (0.06, 0.04, 0.1)
    ls.linestyle.thickness = 1.7 * SS * 0.5 * (SCALE ** 0.5) * 0.7
    return sc


def render_hero(name, outdir, preview=False):
    os.makedirs(outdir, exist_ok=True)
    sc = setup_scene()
    r = BUILDERS[name]()
    add_extras(r, name, SKIN_ID)
    root = r['root']
    if ONLY == 'emotes':  # só de frente (direção 2, sul): o jogo desenha o emote sempre assim
        for anim in EMOTES:
            root.rotation_euler = (0, 0, math.radians(-90))
            for f in range(FRAMES[anim]):
                pose(r, anim, f)
                bpy.context.view_layer.update()
                sc.render.filepath = os.path.join(outdir, f'{anim}_f{f}.png')
                bpy.ops.render.render(write_still=True)
        return
    for anim in ([ONLY] if ONLY else ['idle', 'run']):
        for d in range(8):
            root.rotation_euler = (0, 0, math.radians(-45 * d))
            for f in range(FRAMES[anim]):
                if preview and f != 0:
                    continue
                pose(r, anim, f)
                bpy.context.view_layer.update()
                sc.render.filepath = os.path.join(outdir, f'{anim}_d{d}_f{f}.png')
                bpy.ops.render.render(write_still=True)


if __name__ == '__main__':
    who = ARGS[0]
    out = ARGS[1]
    prev = '--preview' in ARGS
    names = list(BUILDERS) if who == 'all' else [who]
    for n in names:
        render_hero(n, os.path.join(out, n) if who == 'all' else out, prev)
