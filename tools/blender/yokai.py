"""Kizuna Rush: modela, anima e renderiza os yokais em sprites.

Reaproveita câmera, luz, contorno e funções de modelagem de herois.py.

Uso (sem janela):
  blender -b -P tools/blender/yokai.py -- all saida
  blender -b -P tools/blender/yokai.py -- oni saida/oni --preview

Gera quadros move_dD_fF.png (128x128, fundo transparente, 6 quadros em laço,
8 direções). O modelo olha para +X, como os heróis.
"""
import math
import os
import sys

import bpy

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import herois as H  # noqa: E402
from herois import chain, joint, limb_chain, mat, part  # noqa: E402

FRAMES = 6
ARGS = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
PI = math.pi


def eye(parent, loc, r=0.1, pupil='#1b1020', white='#ffffff', look=0.3):
    part('sphere', parent, loc, (r * 0.7, r, r * 1.1), mat(white, 0.2))
    part('sphere', parent, (loc[0] + r * 0.45, loc[1], loc[2]), (r * 0.35, r * 0.55, r * 0.7), mat(pupil, 0.2))
    part('sphere', parent, (loc[0] + r * 0.62, loc[1] + r * 0.15, loc[2] + r * 0.3), r * 0.18, mat('#ffffff', 0.2, 0.8))


# ------------------------------------------------------------------ Hitodama

def build_hitodama():
    root = joint('root', None)
    body = joint('body', root, (0, 0, 0.8))
    glow = '#5ad1ff'
    core = mat('#bff0ff', 0.4, 1.1)
    outer = mat(glow, 0.4, 0.9)
    part('sphere', body, (0, 0, 0), (0.55, 0.55, 0.6), outer)
    part('sphere', body, (0, 0, 0.05), (0.42, 0.42, 0.46), core)
    # chamas no topo
    flames = []
    for i, (x, y, s) in enumerate(((0.0, 0.0, 1.0), (-0.12, 0.2, 0.7), (-0.1, -0.22, 0.65))):
        j = joint(f'fl{i}', body, (x, y, 0.45))
        part('cone', j, (0, 0, 0.35 * s), (0.22 * s, 0.22 * s, 0.4 * s), outer)
        flames.append(j)
    # cauda de fogo atrás
    tail = chain(body, 4, 0.24, (0, 0.3, 0.3), outer, (-0.4, 0, -0.1), 'tl')
    # rosto triste
    for s in (-1, 1):
        part('sphere', body, (0.46, s * 0.19, 0.08), (0.05, 0.075, 0.12), mat('#12304a', 0.3))
        part('sphere', body, (0.5, s * 0.19 + 0.02, 0.13), 0.025, mat('#ffffff', 0.2, 1))
    part('sphere', body, (0.5, 0, -0.14), (0.04, 0.09, 0.045), mat('#12304a', 0.3))

    root.scale = (0.78, 0.78, 0.78)

    def pose(f):
        p = 2 * PI * f / FRAMES
        body.location.z = 0.8 + 0.1 * math.sin(p)
        body.rotation_euler = (0, 0.08 * math.sin(p), 0.1 * math.sin(p + 1))
        for i, j in enumerate(flames):
            j.scale = (1 + 0.1 * math.sin(p * 2 + i), 1 + 0.1 * math.sin(p * 2 + i), 1 + 0.25 * math.sin(p * 2 + i * 1.7))
            j.rotation_euler = (0.15 * math.sin(p + i), 0.15 * math.cos(p + i), 0)
        for i, j in enumerate(tail):
            j.rotation_euler = (0, -0.35 + 0.2 * math.sin(p - i * 0.9), 0.35 * math.sin(p - i * 0.8))

    return root, pose


# --------------------------------------------------------------------- Kappa

def build_kappa():
    root = joint('root', None)
    pel = joint('pelvis', root, (0, 0, 0.38))
    GREEN = '#3ecf6e'
    DG = '#2a9c52'
    skin = mat(GREEN, 0.5)
    belly = mat('#d6f0a8', 0.55)
    torso = joint('torso', pel, (0, 0, 0.05))
    part('sphere', torso, (0, 0, 0.28), (0.3, 0.36, 0.34), skin)
    part('sphere', torso, (0.1, 0, 0.24), (0.22, 0.28, 0.26), belly)
    # casco nas costas
    part('sphere', torso, (-0.26, 0, 0.3), (0.14, 0.38, 0.4), mat('#8a5f2b', 0.45))
    for k in range(-1, 2):
        part('sphere', torso, (-0.33, k * 0.2, 0.3), (0.05, 0.12, 0.16), mat('#5b3b17', 0.5))
    head = joint('head', torso, (0.02, 0, 0.78))
    part('sphere', head, (0, 0, 0), (0.42, 0.47, 0.36), skin)
    # prato de água na cabeça, com franja
    part('cyl', head, (-0.02, 0, 0.3), (0.26, 0.28, 0.05), mat('#d9c9a0', 0.4))
    part('cyl', head, (-0.02, 0, 0.345), (0.2, 0.22, 0.02), mat('#8fd8ff', 0.15, 0.5))
    for a in range(10):
        t = a / 10 * 2 * PI
        part('sphere', head, (-0.02 + 0.3 * math.cos(t), 0.32 * math.sin(t), 0.2), (0.06, 0.06, 0.1), mat('#1c3a2a', 0.5))
    # bico amarelo e olhos
    part('sphere', head, (0.4, 0, -0.08), (0.2, 0.22, 0.09), mat('#ffd24a', 0.35))
    part('sphere', head, (0.46, 0, -0.17), (0.12, 0.17, 0.04), mat('#e6a92a', 0.35))
    for s in (-1, 1):
        eye(head, (0.34, s * 0.17, 0.14), 0.1, look=0.3)
        part('sphere', head, (0.37, s * 0.2, -0.05), (0.03, 0.05, 0.04), mat('#1c3a2a', 0.5))
    arms, legs = [], []
    for s, nm in ((1, 'aL'), (-1, 'aR')):
        a1, a2, h = limb_chain(torso, s, 0.38, 0.2, 0.18, 0.08, 0.07, skin, skin, mat(DG, 0.5), s * 0.34, 0.1, nm)
        arms.append((a1, a2))
    for s, nm in ((1, 'lL'), (-1, 'lR')):
        l1, l2, foot = limb_chain(pel, s, 0.0, 0.2, 0.18, 0.1, 0.09, skin, skin, mat(DG, 0.5), s * 0.16, 0.1, nm)
        foot.scale = (0.2, 0.15, 0.06)
        foot.location = (0.07, 0, -0.2)
        legs.append((l1, l2))

    def pose(f):
        p = 2 * PI * f / FRAMES
        pel.location.z = 0.38 + 0.04 * math.cos(2 * p)
        pel.rotation_euler = (0.06 * math.sin(p), 0.18, 0.1 * math.sin(p))
        torso.rotation_euler = (-0.08 * math.sin(p), 0.05, -0.1 * math.sin(p))
        head.rotation_euler = (0, -0.15, 0.08 * math.sin(p + 1))
        for i, (l1, l2) in enumerate(legs):
            ph = p + (PI if i else 0)
            l1.rotation_euler = (0, -0.8 * math.sin(ph), 0)
            l2.rotation_euler = (0, 1.2 * max(0.0, math.cos(ph)) + 0.15, 0)
        for i, (a1, a2) in enumerate(arms):
            side = 1 if i == 0 else -1
            ph = p + (0 if i else PI)
            a1.rotation_euler = (side * 0.45, 0.7 * math.sin(ph), 0)
            a2.rotation_euler = (0, -0.5, 0)

    return root, pose


# ------------------------------------------------------------------ Karakasa

def build_karakasa():
    root = joint('root', None)
    hop = joint('hop', root, (0, 0, 0.0))
    ORG = '#ff9f43'
    paper = mat(ORG, 0.6)
    dark = mat('#c9631c', 0.55)
    wood = mat('#6b4423', 0.5)
    body = joint('body', hop, (0, 0, 0.8))
    # copa do guarda-chuva (apontando para cima) com gomos
    canopy = joint('canopy', body, (0, 0, 0.55))
    canopy.rotation_euler = (0, -0.3, 0)
    part('cone', canopy, (0, 0, 0.0), (0.68, 0.68, 0.42), paper)
    part('cone', canopy, (0, 0, 0.1), (0.4, 0.4, 0.33), mat('#ffbf7a', 0.6))
    part('cyl', canopy, (0, 0, -0.37), (0.7, 0.7, 0.035), dark)
    for k in range(8):
        a = k * PI / 4
        part('cube', canopy, (0.35 * math.cos(a), 0.35 * math.sin(a), -0.04), (0.35, 0.012, 0.012), dark,
             rot=(0, 0.62, a), smooth=False)
    part('sphere', canopy, (0, 0, 0.5), (0.05, 0.05, 0.08), wood)
    # rosto: um olho grande e língua
    eye(canopy, (0.34, 0, -0.1), 0.14)
    tongue = joint('tongue', canopy, (0.44, 0, -0.3))
    part('sphere', tongue, (0.04, 0, -0.14), (0.09, 0.15, 0.26), mat('#ff6f91', 0.4))
    # cabo (corpo) e braço
    part('cyl', body, (0, 0, 0.0), (0.06, 0.06, 0.55), wood)
    part('sphere', body, (0, 0, -0.5), (0.09, 0.09, 0.09), wood)
    arm = joint('arm', body, (0.0, -0.08, 0.05))
    part('sphere', arm, (0, -0.2, 0), (0.06, 0.2, 0.06), mat('#f2d7b0', 0.5), rot=(0, 0, 0))
    part('sphere', arm, (0, -0.4, 0), 0.08, mat('#f2d7b0', 0.5))
    # perna única com geta
    leg = joint('leg', hop, (0, 0, 0.8))
    part('sphere', leg, (0, 0, -0.38), (0.09, 0.09, 0.45), mat('#f2d7b0', 0.5))
    foot = joint('foot', leg, (0, 0, -0.78))
    part('cube', foot, (0.04, 0, -0.03), (0.2, 0.12, 0.03), wood, smooth=False)
    part('cube', foot, (0.12, 0, -0.1), (0.03, 0.1, 0.07), wood, smooth=False)
    part('cube', foot, (-0.05, 0, -0.1), (0.03, 0.1, 0.07), wood, smooth=False)
    part('cube', foot, (0.04, 0, 0.0), (0.14, 0.04, 0.012), mat('#d9362c', 0.5), smooth=False)

    def pose(f):
        p = 2 * PI * f / FRAMES
        h = abs(math.sin(p / 2 * 2 / 2 * 1)) if False else abs(math.sin(p))
        hop.location.z = 0.28 * h
        body.rotation_euler = (0.1 * math.sin(p), 0.18 + 0.12 * math.cos(p), 0)
        canopy.rotation_euler = (0.05 * math.sin(p + 1), -0.3 - 0.12 * math.cos(p), 0)
        tongue.rotation_euler = (0, -0.2 + 0.3 * math.sin(p + 0.7), 0.25 * math.sin(p))
        arm.rotation_euler = (0.5 * math.sin(p + 1), 0, 0.3 * math.sin(p))
        leg.rotation_euler = (0, -0.1 - 0.25 * h, 0)
        foot.rotation_euler = (0, 0.3 * h, 0)

    return root, pose


# ----------------------------------------------------------------------- Oni

def build_oni():
    root = joint('root', None)
    pel = joint('pelvis', root, (0, 0, 0.7))
    RED = '#ff5b4a'
    skin = mat(RED, 0.5)
    deep = mat('#d63a2f', 0.5)
    torso = joint('torso', pel, (0, 0, 0.0))
    part('sphere', torso, (0, 0, 0.45), (0.42, 0.58, 0.55), skin)
    part('sphere', torso, (0.2, 0, 0.55), (0.25, 0.45, 0.3), deep)  # peitoral
    part('sphere', torso, (0, 0, 0.0), (0.38, 0.45, 0.3), skin)
    # tanga de pele de tigre
    part('frustum', pel, (0, 0, -0.1), (0.45, 0.5, 0.22), mat('#ffc83a', 0.55), rot=(PI, 0, 0))
    for k in range(-2, 3):
        part('cube', pel, (0.38, k * 0.17, -0.12), (0.03, 0.035, 0.2), mat('#1c1620', 0.5), rot=(0.25 * k, 0, 0.1 * k), smooth=False)
    part('cyl', pel, (0, 0, 0.1), (0.46, 0.52, 0.05), mat('#3a2a1c', 0.5))
    head = joint('head', torso, (0.05, 0, 1.12))
    part('sphere', head, (0, 0, 0), (0.42, 0.45, 0.4), skin)
    part('sphere', head, (0.3, 0, -0.17), (0.2, 0.3, 0.14), deep)  # queixo
    # cabelo selvagem
    for i, (x, y, z, s) in enumerate(((-0.1, 0, 0.35, 0.28), (-0.18, 0.2, 0.28, 0.2), (-0.18, -0.2, 0.28, 0.2), (-0.3, 0, 0.15, 0.22))):
        part('sphere', head, (x, y, z), (s, s * 1.2, s * 0.9), mat('#1f1b28', 0.4))
    # chifres de marfim e presas
    for s in (-1, 1):
        part('cone', head, (0.12, s * 0.2, 0.42), (0.08, 0.08, 0.28), mat('#fff1c9', 0.35), rot=(s * -0.3, 0.25, 0))
        part('cone', head, (0.36, s * 0.1, -0.2), (0.035, 0.035, 0.1), mat('#fff6e0', 0.3), rot=(PI, 0, 0))
        part('sphere', head, (0.36, s * 0.16, 0.06), (0.05, 0.09, 0.08), mat('#ffe14a', 0.3, 0.4))
        part('sphere', head, (0.4, s * 0.16, 0.06), (0.02, 0.025, 0.05), mat('#1b1020', 0.2))
        part('cube', head, (0.38, s * 0.15, 0.16), (0.02, 0.1, 0.025), mat('#1f1b28', 0.4), rot=(s * 0.45, 0, 0), smooth=False)
    arms, legs = [], []
    for s, nm in ((1, 'aL'), (-1, 'aR')):
        a1, a2, h = limb_chain(torso, s, 0.8, 0.42, 0.4, 0.15, 0.14, skin, skin, skin, s * 0.6, 0.16, nm)
        part('sphere', torso, (0, s * 0.6, 0.8), 0.19, deep)
        arms.append((a1, a2, h))
    for s, nm in ((1, 'lL'), (-1, 'lR')):
        l1, l2, foot = limb_chain(pel, s, 0.0, 0.36, 0.34, 0.18, 0.15, skin, skin, deep, s * 0.22, 0.15, nm)
        foot.scale = (0.26, 0.17, 0.1)
        foot.location = (0.1, 0, -0.36)
        legs.append((l1, l2))
    # kanabo (clava com espinhos) na mão direita
    club = joint('club', arms[1][1], (0.05, 0, -0.4))
    club.rotation_euler = (0, -1.1, 0)
    part('cyl', club, (0, 0, 0.35), (0.06, 0.06, 0.4), mat('#6b4423', 0.5))
    part('frustum', club, (0, 0, 0.85), (0.2, 0.2, 0.45), mat('#4a3a35', 0.4), rot=(PI, 0, 0))
    for a in range(6):
        for z in (0.7, 0.95):
            t = a * PI / 3 + z
            part('cone', club, (0.2 * math.cos(t), 0.2 * math.sin(t), z + 0.1), (0.04, 0.04, 0.09), mat('#c9ced8', 0.25),
                 rot=(0, PI / 2, t), smooth=False)

    def pose(f):
        p = 2 * PI * f / FRAMES
        pel.location.z = 0.7 + 0.05 * math.cos(2 * p)
        pel.rotation_euler = (0.04 * math.sin(p), 0.1, 0.1 * math.sin(p))
        torso.rotation_euler = (0, 0.1, -0.15 * math.sin(p))
        head.rotation_euler = (0, -0.1, 0.06 * math.sin(p + 1))
        for i, (l1, l2) in enumerate(legs):
            ph = p + (PI if i else 0)
            l1.rotation_euler = (0, -0.65 * math.sin(ph), 0)
            l2.rotation_euler = (0, 1.0 * max(0.0, math.cos(ph)) + 0.1, 0)
        a1, a2, _ = arms[0]
        a1.rotation_euler = (0.25, 0.5 * math.sin(p), 0)
        a2.rotation_euler = (0, -0.5, 0)
        a1, a2, _ = arms[1]
        a1.rotation_euler = (-0.2, -0.35 - 0.12 * math.sin(p), 0)
        a2.rotation_euler = (0, -0.7, 0)

    return root, pose


# -------------------------------------------------------------- Gashadokuro

def build_gashadokuro():
    root = joint('root', None)
    pel = joint('pelvis', root, (0, 0, 0.95))
    BONE = '#efe9ff'
    bone = mat(BONE, 0.45)
    shade = mat('#b9b0d8', 0.5)
    torso = joint('torso', pel, (0, 0, 0.05))
    # coluna e costelas
    part('cyl', torso, (-0.08, 0, 0.5), (0.07, 0.07, 0.55), bone)
    for k in range(6):
        z = 0.22 + k * 0.17
        w = 0.5 - abs(k - 2) * 0.05
        part('sphere', torso, (0.02, 0, z), (0.3, w, 0.045), bone)
        part('sphere', torso, (0.18, 0, z), (0.1, w * 0.85, 0.035), shade)
    part('sphere', torso, (0.2, 0, 0.55), (0.06, 0.07, 0.4), bone)  # esterno
    part('sphere', pel, (0, 0, 0.0), (0.3, 0.45, 0.2), bone)  # bacia
    for s in (-1, 1):
        part('sphere', torso, (-0.05, s * 0.52, 1.0), (0.18, 0.2, 0.12), bone)  # ombros
    # crânio gigante com olhos brilhantes
    head = joint('head', torso, (0.05, 0, 1.28))
    part('sphere', head, (0, 0, 0.05), (0.52, 0.5, 0.48), bone)
    jaw = joint('jaw', head, (0.1, 0, -0.18))
    part('sphere', jaw, (0.15, 0, -0.05), (0.32, 0.36, 0.1), bone)
    for k in range(-3, 4):
        part('cube', jaw, (0.34, k * 0.09, 0.03), (0.025, 0.03, 0.07), mat('#fffaf0', 0.3), smooth=False)
        part('cube', head, (0.4, k * 0.09, -0.12), (0.025, 0.03, 0.07), mat('#fffaf0', 0.3), smooth=False)
    for s in (-1, 1):
        part('sphere', head, (0.42, s * 0.2, 0.1), (0.1, 0.13, 0.15), mat('#1a1022', 0.3))
        part('sphere', head, (0.48, s * 0.2, 0.1), (0.04, 0.07, 0.09), mat('#ff3b5c', 0.3, 3.0))
    part('cone', head, (0.46, 0, -0.04), (0.04, 0.06, 0.1), mat('#1a1022', 0.4), rot=(0, PI / 2, 0), smooth=False)
    # rachaduras
    part('cube', head, (0.3, 0.2, 0.36), (0.02, 0.1, 0.01), mat('#6a5f8c', 0.6), rot=(0, 0.6, 0.7), smooth=False)
    arms, legs = [], []
    for s, nm in ((1, 'aL'), (-1, 'aR')):
        a1, a2, hand = limb_chain(torso, s, 1.0, 0.55, 0.5, 0.08, 0.07, bone, bone, bone, s * 0.55, 0.1, nm)
        for k in range(3):
            part('sphere', a2, (0.04, (k - 1) * 0.07, -0.58), (0.025, 0.025, 0.12), bone)
        arms.append((a1, a2))
    for s, nm in ((1, 'lL'), (-1, 'lR')):
        l1, l2, foot = limb_chain(pel, s, 0.0, 0.5, 0.45, 0.1, 0.085, bone, bone, shade, s * 0.22, 0.12, nm)
        foot.scale = (0.26, 0.13, 0.07)
        foot.location = (0.1, 0, -0.46)
        legs.append((l1, l2))
    # almas que flutuam em volta
    wisps = []
    for i in range(3):
        o = joint(f'wo{i}', pel, (0, 0, 0.9))
        w = joint(f'w{i}', o, (0.85, 0, 0.0))
        part('sphere', w, (0, 0, 0), (0.1, 0.1, 0.14), mat('#8f5cff', 0.4, 1.0))
        wisps.append((o, w))

    root.scale = (0.8, 0.8, 0.8)

    def pose(f):
        p = 2 * PI * f / FRAMES
        pel.location.z = 0.95 + 0.04 * math.cos(2 * p)
        pel.rotation_euler = (0.05 * math.sin(p), 0.08, 0.08 * math.sin(p))
        torso.rotation_euler = (0, 0.06, -0.1 * math.sin(p))
        head.rotation_euler = (0.08 * math.sin(p + 1), -0.1 + 0.05 * math.sin(p), 0.1 * math.sin(p + 2))
        jaw.rotation_euler = (0, 0.16 + 0.14 * math.sin(p * 2), 0)
        for i, (l1, l2) in enumerate(legs):
            ph = p + (PI if i else 0)
            l1.rotation_euler = (0, -0.6 * math.sin(ph), 0)
            l2.rotation_euler = (0, 0.9 * max(0.0, math.cos(ph)) + 0.08, 0)
        for i, (a1, a2) in enumerate(arms):
            side = 1 if i == 0 else -1
            ph = p + (0 if i else PI)
            a1.rotation_euler = (side * 0.2, 0.55 * math.sin(ph) - 0.15, 0)
            a2.rotation_euler = (0, -0.5, 0)
        for i, (o, w) in enumerate(wisps):
            o.rotation_euler = (0, 0, -p + i * 2 * PI / 3)
            w.location.z = 0.12 * math.sin(p * 2 + i)

    return root, pose



# ------------------------------------------------------------------- Jorōgumo
def build_jorogumo():
    """Aranha grande com rosto de moça, cabelo preso e olhos dourados. Oito patas que andam em pares."""
    root = joint('root', None)
    body = joint('body', root, (0, 0, 0.65))
    shell = mat('#c23a6b', 0.4)
    dark = mat('#3a1020', 0.5)
    deep = mat('#7a1d3f', 0.45)
    gold = mat('#ffd23f', 0.3, 2.5)
    # abdômen com listras e o cefalotórax na frente
    part('sphere', body, (-0.5, 0, 0.15), (0.52, 0.44, 0.42), shell)
    for k in range(3):
        part('sphere', body, (-0.5 - k * 0.12, 0, 0.5 - k * 0.06), (0.06, 0.3 - k * 0.06, 0.04), dark)
    part('sphere', body, (0.12, 0, 0.05), (0.32, 0.3, 0.22), deep)
    # rosto de moça por cima, com cabelo preso e grampos
    head = joint('head', body, (0.3, 0, 0.42))
    part('sphere', head, (0, 0, 0), (0.2, 0.18, 0.22), mat('#f3d6c6', 0.5))
    part('sphere', head, (-0.06, 0, 0.08), (0.2, 0.2, 0.2), mat('#14101c', 0.5))  # cabelo
    part('sphere', head, (-0.12, 0, 0.26), (0.12, 0.12, 0.1), mat('#14101c', 0.5))  # coque
    for s in (-1, 1):
        part('cyl', head, (-0.12, s * 0.1, 0.3), (0.015, 0.015, 0.14), gold, rot=(s * 0.9, 0, 0))
        part('sphere', head, (0.18, s * 0.07, 0.03), (0.03, 0.035, 0.03), gold)
    part('sphere', head, (0.19, 0, -0.08), (0.02, 0.05, 0.015), mat('#a0123a', 0.3))  # boca
    # patas: coxa sobe até o joelho, canela desce até o chão
    legs = []
    up, low = math.hypot(0.55, 0.3), math.hypot(0.35, 0.95)
    for s in (-1, 1):
        for k in range(4):
            hip = joint(f'hip{s}{k}', body, (0.15 - k * 0.14, s * 0.2, 0))
            spread = (1.5 - k) * 0.42
            hip.rotation_euler = (0, 0, -s * spread)
            part('cyl', hip, (0, s * 0.275, 0.15), (0.045, 0.045, up / 2), dark, rot=(-s * math.atan2(0.55, 0.3), 0, 0))
            knee = joint(f'knee{s}{k}', hip, (0, s * 0.55, 0.3))
            part('sphere', knee, (0, 0, 0), (0.06, 0.06, 0.06), deep)
            part('cyl', knee, (0, s * 0.175, -0.475), (0.035, 0.035, low / 2), dark, rot=(-s * (PI - math.atan2(0.35, 0.95)), 0, 0))
            legs.append((hip, knee, s, spread, k))
    root.scale = (0.85, 0.85, 0.85)

    def pose(f):
        p = 2 * PI * f / FRAMES
        body.location.z = 0.65 + 0.03 * math.cos(2 * p)
        body.rotation_euler = (0.04 * math.sin(p), 0, 0)
        head.rotation_euler = (0.08 * math.sin(p + 1), 0, 0.12 * math.sin(p))
        for hip, knee, s, spread, k in legs:
            ph = p + (PI if (k + (s > 0)) % 2 else 0)  # pares alternados, como aranha de verdade
            hip.rotation_euler = (0, 0, -s * (spread + 0.18 * math.sin(ph)))
            knee.rotation_euler = (s * 0.25 * max(0.0, math.cos(ph)), 0, 0)

    return root, pose

# ------------------------------------------------------------------- Kitsune

def build_kitsune():
    root = joint('root', None)
    pel = joint('pelvis', root, (0, 0, 0.5))
    FUR = '#f7f0e6'
    RED = '#e8453c'
    fur = mat(FUR, 0.6)
    red = mat(RED, 0.5)
    dark = mat('#2a1f33', 0.5)
    torso = joint('torso', pel, (0, 0, 0.05))
    part('sphere', torso, (0, 0, 0.3), (0.28, 0.32, 0.36), fur)
    part('sphere', torso, (0.1, 0, 0.3), (0.2, 0.26, 0.28), mat('#fffaf2', 0.6))
    part('cyl', pel, (0, 0, 0.12), (0.3, 0.34, 0.05), red)  # faixa
    # cachecol vermelho de Inari
    part('cyl', torso, (0, 0, 0.62), (0.2, 0.22, 0.06), red)
    scarf = chain(torso, 3, 0.18, (0, 0.1, 0.035), red, (-0.15, 0.1, 0.6), 'scarf')
    head = joint('head', torso, (0.03, 0, 0.88))
    part('sphere', head, (0, 0, 0), (0.4, 0.4, 0.34), fur)
    part('sphere', head, (0.36, 0, -0.07), (0.2, 0.15, 0.12), mat('#fffaf2', 0.55))  # focinho
    part('sphere', head, (0.54, 0, -0.04), 0.05, dark)  # nariz
    for s in (-1, 1):
        part('cone', head, (-0.02, s * 0.22, 0.42), (0.13, 0.07, 0.3), fur, rot=(s * -0.15, 0, 0))
        part('cone', head, (-0.02, s * 0.22, 0.52), (0.07, 0.04, 0.14), dark, rot=(s * -0.15, 0, 0))
        part('sphere', head, (0.28, s * 0.16, 0.1), (0.04, 0.085, 0.1), mat('#ffb73a', 0.3, 0.5))
        part('sphere', head, (0.32, s * 0.16, 0.1), (0.02, 0.03, 0.07), dark)
        part('sphere', head, (0.3, s * 0.2, 0.0), (0.03, 0.08, 0.02), red, rot=(0, 0, s * 0.5))  # marca vermelha
    arms, legs = [], []
    for s, nm in ((1, 'aL'), (-1, 'aR')):
        a1, a2, h = limb_chain(torso, s, 0.5, 0.2, 0.18, 0.07, 0.065, fur, fur, dark, s * 0.3, 0.085, nm)
        arms.append((a1, a2))
    for s, nm in ((1, 'lL'), (-1, 'lR')):
        l1, l2, foot = limb_chain(pel, s, 0.0, 0.25, 0.22, 0.09, 0.08, fur, fur, dark, s * 0.14, 0.09, nm)
        foot.scale = (0.17, 0.11, 0.06)
        foot.location = (0.06, 0, -0.23)
        legs.append((l1, l2))
    # duas caudas fofas
    tails = []
    for k, side in enumerate((-1, 1)):
        base = joint(f'tailb{k}', pel, (-0.2, side * 0.08, 0.12))
        segs = chain(base, 4, 0.2, (0, 0.13, 0.13), fur, (0, 0, 0), f'tail{k}')
        part('sphere', segs[-1], (-0.06, 0, 0), (0.1, 0.1, 0.1), red)
        tails.append((base, segs))
    # fogo-fátuo azul
    fire = joint('fire', root, (0.5, 0.0, 1.0))
    part('sphere', fire, (0, 0, 0), (0.1, 0.1, 0.14), mat('#7fd6ff', 0.4, 2.0))
    part('cone', fire, (0, 0, 0.14), (0.06, 0.06, 0.12), mat('#7fd6ff', 0.4, 1.5))

    def pose(f):
        p = 2 * PI * f / FRAMES
        pel.location.z = 0.5 + 0.035 * math.cos(2 * p)
        pel.rotation_euler = (0.05 * math.sin(p), 0.14, 0.1 * math.sin(p))
        torso.rotation_euler = (0, 0.04, -0.1 * math.sin(p))
        head.rotation_euler = (0, -0.1, 0.06 * math.sin(p + 1))
        for i, (l1, l2) in enumerate(legs):
            ph = p + (PI if i else 0)
            l1.rotation_euler = (0, -0.85 * math.sin(ph), 0)
            l2.rotation_euler = (0, 1.2 * max(0.0, math.cos(ph)) + 0.1, 0)
        for i, (a1, a2) in enumerate(arms):
            side = 1 if i == 0 else -1
            ph = p + (0 if i else PI)
            a1.rotation_euler = (side * 0.3, 0.7 * math.sin(ph), 0)
            a2.rotation_euler = (0, -0.7, 0)
        for k, (base, segs) in enumerate(tails):
            base.rotation_euler = (0, 0.95 + 0.1 * math.sin(p + k), 0.18 * (1 if k else -1))
            for i, j in enumerate(segs):
                j.rotation_euler = (0, -0.2 + 0.08 * i + 0.1 * math.sin(p - i * 0.9 + k * 1.5), 0.25 * math.sin(p - i * 0.8 + k))
        for i, j in enumerate(scarf):
            j.rotation_euler = (0, 0.4 + 0.2 * math.sin(p - i), 0.3 * math.sin(p - i * 0.7))
        fire.location.z = 1.0 + 0.08 * math.sin(p * 2)
        fire.rotation_euler = (0, 0, p)

    return root, pose


# -------------------------------------------------------------------- Tengu

def build_tengu():
    root = joint('root', None)
    pel = joint('pelvis', root, (0, 0, 0.58))
    NAVY = '#2c3a6b'
    skin = mat('#d9473b', 0.5)
    robe = mat(NAVY, 0.55)
    white = mat('#f4f0ea', 0.6)
    black = mat('#17141f', 0.5)
    torso = joint('torso', pel, (0, 0, 0.05))
    part('sphere', torso, (0, 0, 0.32), (0.3, 0.38, 0.4), robe)
    part('sphere', torso, (0.18, 0, 0.35), (0.12, 0.2, 0.3), white)
    part('cyl', pel, (0, 0, 0.1), (0.3, 0.38, 0.05), mat('#d9b44a', 0.4))
    part('frustum', pel, (0, 0, -0.12), (0.34, 0.4, 0.2), robe, rot=(PI, 0, 0))  # hakama
    # pompons brancos do suzukake
    for k in range(3):
        part('sphere', torso, (0.26, 0, 0.55 - k * 0.16), 0.055, white)
    head = joint('head', torso, (0.03, 0, 0.9))
    part('sphere', head, (0, 0, 0), (0.4, 0.42, 0.38), skin)
    # nariz longo
    part('cone', head, (0.55, 0, -0.04), (0.11, 0.11, 0.38), skin, rot=(0, PI / 2, 0))
    part('sphere', head, (0.36, 0, 0.0), (0.12, 0.13, 0.12), skin)
    for s in (-1, 1):
        part('sphere', head, (0.3, s * 0.16, 0.12), (0.05, 0.09, 0.1), mat('#fff3c4', 0.3, 0.4))
        part('sphere', head, (0.34, s * 0.16, 0.12), (0.02, 0.03, 0.07), black)
        part('cube', head, (0.33, s * 0.16, 0.24), (0.02, 0.11, 0.03), mat('#ece8f2', 0.5), rot=(s * 0.35, 0, 0), smooth=False)
    # cabelo branco e tokin (chapeuzinho preto)
    part('sphere', head, (-0.1, 0, 0.12), (0.36, 0.42, 0.3), mat('#ece8f2', 0.5))
    part('cube', head, (0.02, 0, 0.42), (0.1, 0.1, 0.08), black, smooth=False)
    # asas negras
    wings = []
    for s in (-1, 1):
        w = joint(f'wing{s}', torso, (-0.22, s * 0.2, 0.5))
        part('sphere', w, (-0.1, s * 0.3, 0.05), (0.07, 0.4, 0.3), black, rot=(s * -0.3, 0, 0))
        part('sphere', w, (-0.1, s * 0.62, 0.15), (0.05, 0.25, 0.2), mat('#2b2638', 0.5), rot=(s * -0.3, 0, 0))
        wings.append(w)
    arms, legs = [], []
    for s, nm in ((1, 'aL'), (-1, 'aR')):
        a1, a2, h = limb_chain(torso, s, 0.5, 0.22, 0.2, 0.085, 0.075, robe, robe, skin, s * 0.36, 0.085, nm)
        arms.append((a1, a2))
    for s, nm in ((1, 'lL'), (-1, 'lR')):
        l1, l2, foot = limb_chain(pel, s, 0.0, 0.28, 0.25, 0.1, 0.09, robe, white, black, s * 0.15, 0.09, nm)
        foot.scale = (0.2, 0.13, 0.07)
        foot.location = (0.07, 0, -0.27)
        legs.append((l1, l2))
    # leque de folhas (yatsude) na mão direita
    fan = joint('fan', arms[1][1], (0.04, 0, -0.26))
    for k in range(5):
        a = (k - 2) * 0.4
        part('cone', fan, (0.0, 0.2 * math.sin(a), 0.2 * math.cos(a)), (0.05, 0.1, 0.22), mat('#4fbf6a', 0.5), rot=(-a, 0, 0), smooth=False)

    def pose(f):
        p = 2 * PI * f / FRAMES
        pel.location.z = 0.58 + 0.04 * math.cos(2 * p)
        pel.rotation_euler = (0.04 * math.sin(p), 0.16, 0.08 * math.sin(p))
        torso.rotation_euler = (0, 0.06, -0.1 * math.sin(p))
        head.rotation_euler = (0, -0.12, 0.05 * math.sin(p + 1))
        for i, (l1, l2) in enumerate(legs):
            ph = p + (PI if i else 0)
            l1.rotation_euler = (0, -0.8 * math.sin(ph), 0)
            l2.rotation_euler = (0, 1.1 * max(0.0, math.cos(ph)) + 0.1, 0)
        a1, a2 = arms[0]
        a1.rotation_euler = (0.3, 0.6 * math.sin(p), 0)
        a2.rotation_euler = (0, -0.6, 0)
        a1, a2 = arms[1]
        a1.rotation_euler = (-0.3, -0.5 - 0.1 * math.sin(p), 0)
        a2.rotation_euler = (0, -0.8, 0)
        fan.rotation_euler = (0.2 * math.sin(p), -0.3, 0)
        for i, w in enumerate(wings):
            s = 1 if i else -1
            w.rotation_euler = (s * (0.2 + 0.25 * math.sin(p * 1 + i * 0.4)), 0.55, 0)

    return root, pose


# ---------------------------------------------------------------- Rokurokubi

def build_rokurokubi():
    """Moça de quimono lilás com o pescoço comprido em curva, a cabeça bem acima dos ombros.

    O pescoço é uma corrente de juntas: cada uma gira um pouco, e no laço da animação
    a curva balança como uma cobra. No jogo o pescoço estica de verdade só no golpe,
    desenhado pelo renderer; aqui ele fica no tamanho de andar.
    """
    root = joint('root', None)
    pel = joint('pelvis', root, (0, 0, 0.5))
    kimono = mat('#c79bff', 0.55)
    obi = mat('#4b2a7a', 0.45)
    skin = mat('#f3e6ff', 0.5)
    hair = mat('#1a0d2a', 0.5)
    red = mat('#a0123a', 0.35)
    torso = joint('torso', pel, (0, 0, 0.05))
    part('frustum', pel, (0, 0, -0.2), (0.32, 0.36, 0.32), kimono, rot=(PI, 0, 0))  # saia do quimono
    part('sphere', torso, (0, 0, 0.28), (0.26, 0.32, 0.34), kimono)
    part('cyl', torso, (0, 0, 0.12), (0.27, 0.33, 0.07), obi)  # obi
    part('cube', torso, (-0.26, 0, 0.14), (0.06, 0.16, 0.1), obi, smooth=False)  # laço nas costas
    part('cone', torso, (0.2, 0, 0.42), (0.03, 0.14, 0.12), skin, rot=(0, -0.3, 0))  # gola em V
    # mangas largas
    sleeves = []
    for s in (1, -1):
        sl = joint(f'sleeve{s}', torso, (0, s * 0.3, 0.48))
        part('sphere', sl, (0.02, s * 0.06, -0.22), (0.16, 0.14, 0.26), kimono)
        part('sphere', sl, (0.08, s * 0.06, -0.44), (0.06, 0.06, 0.06), skin)  # mão
        sleeves.append(sl)
    # pescoço: corrente de juntas que sobe em curva
    links = []
    parent = torso
    for k in range(6):
        link = joint(f'neck{k}', parent, (0.02, 0, 0.62) if k == 0 else (0, 0, 0.16))
        part('sphere', link, (0, 0, 0.08), (0.07, 0.07, 0.11), skin)
        links.append(link)
        parent = link
    head = joint('head', parent, (0, 0, 0.2))
    part('sphere', head, (0, 0, 0), (0.2, 0.19, 0.22), skin)
    part('sphere', head, (-0.05, 0, 0.06), (0.2, 0.21, 0.21), hair)
    part('cube', head, (0.12, 0, 0.13), (0.06, 0.17, 0.05), hair, smooth=False)  # franja reta
    part('sphere', head, (-0.14, 0, 0.24), (0.1, 0.1, 0.09), hair)  # coque
    part('cyl', head, (-0.14, 0, 0.32), (0.012, 0.012, 0.16), red, rot=(PI / 2, 0, 0))  # kanzashi
    for s in (-1, 1):
        eye(head, (0.16, s * 0.07, 0.02), r=0.045, pupil='#5a1a8a', look=0.4)
    part('sphere', head, (0.19, 0, -0.08), (0.02, 0.04, 0.012), red)  # boca
    root.scale = (0.9, 0.9, 0.9)

    def pose(f):
        p = 2 * PI * f / FRAMES
        pel.location.z = 0.5 + 0.02 * math.cos(2 * p)
        pel.rotation_euler = (0.05 * math.sin(p), 0, 0)  # passinho curto de quimono
        torso.rotation_euler = (-0.03 * math.sin(p), 0.04, 0)
        for k, link in enumerate(links):
            # onda que sobe pelo pescoço: inclina para a frente e balança de lado
            wave = math.sin(p - k * 0.9)
            link.rotation_euler = (0.18 * wave, 0.12 + 0.05 * math.cos(p - k * 0.7), 0)
        head.rotation_euler = (-0.1 * math.sin(p - 6 * 0.9), -0.5, 0)  # olha para a frente
        for i, sl in enumerate(sleeves):
            s = 1 if i == 0 else -1
            sl.rotation_euler = (0, 0.25 * math.sin(p + (PI if i else 0)), s * 0.05)

    return root, pose



def build_omukade():
    """Centopeia gigante cor de ferrugem: cabeça com presas douradas e antenas, oito gomos com patas.

    O corpo é uma corrente de juntas que vai para trás (-X). No laço de andar, uma onda
    corre da cabeça para a cauda, de lado, e as patas de cada gomo remam fora de fase.
    """
    root = joint('root', None)
    rust = mat('#c9612f', 0.4)
    dark = mat('#8e3d1c', 0.45)
    leg = mat('#3b1a0c', 0.5)
    gold = mat('#f2d06b', 0.3, 1.5)
    head = joint('head', root, (0.55, 0, 0.32))
    part('sphere', head, (0, 0, 0), (0.24, 0.22, 0.17), rust)
    part('sphere', head, (-0.02, 0, 0.08), (0.2, 0.19, 0.08), dark)  # placa da cabeça
    for s in (-1, 1):
        eye(head, (0.16, s * 0.1, 0.06), r=0.04, pupil='#1b1020', white='#ffd23f')
        part('cone', head, (0.26, s * 0.1, -0.06), (0.035, 0.035, 0.12), gold, rot=(0, PI / 2 + 0.3, -s * 0.6))  # presa
        part('cyl', head, (0.18, s * 0.12, 0.2), (0.012, 0.012, 0.2), leg, rot=(0, 0.8, -s * 0.5))  # antena
    segments = []
    parent = head
    for k in range(8):
        seg = joint(f'seg{k}', parent, (-0.3, 0, 0))
        size = 0.2 - k * 0.012
        part('sphere', seg, (0, 0, 0), (size * 1.1, size * 1.05, size * 0.75), dark if k % 2 else rust)
        part('sphere', seg, (0, 0, size * 0.45), (size * 0.9, size * 0.85, size * 0.25), rust if k % 2 else dark)  # carapaça
        legs = []
        for s in (-1, 1):
            hip = joint(f'leg{k}{s}', seg, (0, s * size * 0.9, -0.02))
            part('cyl', hip, (0, s * 0.11, -0.1), (0.022, 0.022, 0.15), leg, rot=(-s * 0.75, 0, 0))
            legs.append((hip, s))
        segments.append((seg, legs))
        parent = seg
    tail = joint('tail', parent, (-0.24, 0, 0))
    for s in (-1, 1):
        part('cyl', tail, (-0.08, s * 0.06, 0.02), (0.015, 0.015, 0.14), leg, rot=(0, -PI / 2 + 0.2, s * 0.4))  # ferrões da cauda
    root.scale = (0.75, 0.75, 0.75)

    def pose(f):
        p = 2 * PI * f / FRAMES
        head.location.z = 0.32 + 0.02 * math.cos(2 * p)
        head.rotation_euler = (0, 0, 0.12 * math.sin(p))
        for k, (seg, legs) in enumerate(segments):
            # onda de lado que desce da cabeça até a cauda
            seg.rotation_euler = (0, 0, 0.22 * math.sin(p - (k + 1) * 0.8))
            for hip, s in legs:
                ph = p + k * 0.9 + (PI if s > 0 else 0)
                hip.rotation_euler = (s * 0.2 * max(0.0, math.cos(ph)), 0, 0.45 * math.sin(ph))
        tail.rotation_euler = (0, 0, 0.3 * math.sin(p - 9 * 0.8))

    return root, pose


BUILDERS = {
    'hitodama': build_hitodama,
    'kappa': build_kappa,
    'karakasa': build_karakasa,
    'oni': build_oni,
    'gashadokuro': build_gashadokuro,
    'jorogumo': build_jorogumo,
    'kitsune': build_kitsune,
    'tengu': build_tengu,
    'rokurokubi': build_rokurokubi,
    'omukade': build_omukade,
}


def render_yokai(name, outdir, preview=False):
    os.makedirs(outdir, exist_ok=True)
    sc = H.setup_scene()
    root, pose = BUILDERS[name]()
    for d in range(8):
        root.rotation_euler = (0, 0, math.radians(-45 * d))
        for f in range(FRAMES):
            if preview and f != 0:
                continue
            pose(f)
            bpy.context.view_layer.update()
            sc.render.filepath = os.path.join(outdir, f'move_d{d}_f{f}.png')
            bpy.ops.render.render(write_still=True)


if __name__ == '__main__':
    who, out = ARGS[0], ARGS[1]
    names = list(BUILDERS) if who == 'all' else [who]
    for n in names:
        render_yokai(n, os.path.join(out, n) if who == 'all' else out, '--preview' in ARGS)
