"""Kizuna Rush: modela e renderiza os ícones das melhorias do Dojo.

Mesmo estilo das virtudes (habilidades.py): um amuleto omamori por melhoria, vista 3/4, 128x128,
cada um com a sua cor e um emblema feito de peças simples. As maestrias dos heróis não têm ícone aqui:
a tela usa o retrato do herói.

Uso (sem janela):
  blender -b -P tools/blender/dojo.py -- all saida
  blender -b -P tools/blender/dojo.py -- um vida saida
"""
import math
import os
import sys

import bpy  # noqa: F401  (o Blender precisa estar carregado para os módulos abaixo)

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import armas as A  # noqa: E402
import habilidades as HB  # noqa: E402
from herois import mat, part  # noqa: E402

ARGS = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
PI = math.pi
F = HB.FRONT


def glow():
    return HB.glow_mat()


def dark():
    return mat('#2a1608', 0.6)


# ---------- Corpo ----------

def e_vida(root):
    """Cruz de saúde."""
    part('cube', root, (0, F, 0.0), (0.075, 0.04, 0.24), glow(), smooth=False)
    part('cube', root, (0, F, 0.0), (0.24, 0.04, 0.075), glow(), smooth=False)


def e_cura(root):
    """Xícara de chá com vapor."""
    part('frustum', root, (0, F, -0.07), (0.17, 0.045, 0.12), glow(), rot=(PI, 0, 0))
    A.ring_of(root, 10, 0.07, 0.03, HB.GLOW, 1.0, 'xz', y=F, z=-0.05, kind='sphere')  # alça (anel pequeno)
    root.children[-1].location.x = 0.0
    for i, x in enumerate((-0.06, 0.0, 0.06)):
        part('sphere', root, (x + (0.12 if i == 1 else 0.0) * 0, F, 0.12 + 0.05 * (i % 2)), (0.035, 0.03, 0.05), glow())


def e_armadura(root):
    """Escudo."""
    part('cube', root, (0, F, 0.07), (0.2, 0.04, 0.17), glow(), smooth=False)
    part('cone', root, (0, F, -0.16), (0.2, 0.04, 0.12), glow(), rot=(PI, 0, 0))
    part('cube', root, (0, F - 0.012, 0.03), (0.035, 0.03, 0.17), dark(), smooth=False)


def e_folego(root):
    """Três garras do tigre."""
    for dx in (-0.1, 0.0, 0.1):
        part('cube', root, (dx, F, 0.0), (0.03, 0.035, 0.26), glow(), rot=(0, -0.35, 0), smooth=False)


# ---------- Lâmina ----------

def e_poder(root):
    """Espada em pé."""
    part('cube', root, (0, F, 0.08), (0.04, 0.03, 0.3), glow(), smooth=False)
    part('cone', root, (0, F, 0.4), (0.04, 0.03, 0.06), glow())
    part('cube', root, (0, F, -0.1), (0.15, 0.035, 0.032), glow(), smooth=False)
    part('cube', root, (0, F, -0.21), (0.03, 0.03, 0.09), glow(), smooth=False)


def e_foco(root):
    """Mira."""
    A.ring_of(root, 20, 0.2, 0.034, HB.GLOW, 1.0, 'xz', y=F, z=0.0, kind='sphere')
    for dx, dz, w, h in ((0, 0.27, 0.03, 0.09), (0, -0.27, 0.03, 0.09), (0.27, 0, 0.09, 0.03), (-0.27, 0, 0.09, 0.03)):
        part('cube', root, (dx, F, dz), (w, 0.03, h), glow(), smooth=False)
    part('sphere', root, (0, F, 0), 0.05, glow())


def e_alcance(root):
    """Quatro setas para fora."""
    for x, z, rot in ((0.19, 0, (0, PI / 2, 0)), (-0.19, 0, (0, -PI / 2, 0)), (0, 0.19, (0, 0, 0)), (0, -0.19, (PI, 0, 0))):
        part('cone', root, (x, F, z), (0.07, 0.04, 0.1), glow(), rot=rot)
    part('sphere', root, (0, F, 0), 0.06, glow())


def e_critico(root):
    """Estrela de quatro pontas."""
    part('cube', root, (0, F, 0), (0.045, 0.03, 0.27), glow(), smooth=False)
    part('cube', root, (0, F, 0), (0.27, 0.03, 0.045), glow(), smooth=False)
    part('cube', root, (0, F, 0), (0.035, 0.03, 0.17), glow(), rot=(0, PI / 4, 0), smooth=False)
    part('cube', root, (0, F, 0), (0.17, 0.03, 0.035), glow(), rot=(0, PI / 4, 0), smooth=False)


# ---------- Espírito ----------

def e_rapidez(root):
    """Linhas de velocidade e ponta de seta."""
    for z, w, off in ((0.14, 0.2, -0.04), (0.0, 0.26, 0.0), (-0.14, 0.2, -0.04)):
        part('cube', root, (off, F, z), (w, 0.03, 0.032), glow(), smooth=False)
    part('cone', root, (0.2, F, 0.0), (0.09, 0.04, 0.11), glow(), rot=(0, PI / 2, 0))


def e_ima(root):
    """Flor de lótus: cinco pétalas em leque."""
    for ang, h in ((-1.0, 0.16), (-0.5, 0.2), (0.0, 0.24), (0.5, 0.2), (1.0, 0.16)):
        part('sphere', root, (math.sin(ang) * 0.2, F, -0.08 + math.cos(ang) * 0.13), (0.06, 0.035, h), glow(), rot=(0, -ang, 0))
    part('sphere', root, (0, F, -0.17), (0.17, 0.035, 0.04), glow())


def e_sabedoria(root):
    """Pergaminho aberto."""
    part('cube', root, (0, F, 0.0), (0.22, 0.03, 0.17), glow(), smooth=False)
    for dx in (-1, 1):
        part('cyl', root, (dx * 0.23, F, 0.0), (0.04, 0.04, 0.19), glow(), rot=(0, 0, 0))
    for z in (0.08, 0.01, -0.06):
        part('cube', root, (0, F - 0.012, z), (0.15, 0.03, 0.012), dark(), smooth=False)


def e_kizuna(root):
    """Laço do Kizuna: dois círculos entrelaçados."""
    A.ring_of(root, 16, 0.12, 0.034, HB.GLOW, 1.0, 'xz', y=F, z=0.0, kind='sphere')
    for piece in root.children[-16:]:
        piece.location.x -= 0.1
    A.ring_of(root, 16, 0.12, 0.034, HB.GLOW, 1.0, 'xz', y=F, z=0.0, kind='sphere')
    for piece in root.children[-16:]:
        piece.location.x += 0.1


def e_cartas(root):
    """Duas cartas abertas em leque."""
    for dx, rot in ((-0.08, 0.32), (0.08, -0.32)):
        part('cube', root, (dx, F, 0.0), (0.11, 0.03, 0.18), glow(), rot=(0, rot, 0), smooth=False)
    part('cube', root, (0, F - 0.012, 0.01), (0.04, 0.03, 0.04), dark(), rot=(0, PI / 4, 0), smooth=False)


def e_fenix(root):
    """Fênix: corpo pequeno e duas asas abertas para cima."""
    part('sphere', root, (0, F, -0.08), (0.07, 0.035, 0.13), glow())
    part('cone', root, (0, F, -0.25), (0.06, 0.03, 0.09), glow(), rot=(PI, 0, 0))  # cauda
    part('sphere', root, (0, F, 0.1), 0.055, glow())  # cabeça
    for s_ in (-1, 1):
        for k, (dx, dz, w, rot) in enumerate(((0.13, 0.12, 0.13, 0.9), (0.2, 0.03, 0.14, 0.55), (0.23, -0.07, 0.12, 0.25))):
            part('cube', root, (s_ * dx, F, dz), (w, 0.03, 0.035), glow(), rot=(0, s_ * rot, 0), smooth=False)


# ---------- Fortuna ----------

def e_fortuna(root):
    """Moeda com furo quadrado."""
    part('cyl', root, (0, F, 0.0), (0.22, 0.22, 0.04), glow(), rot=(PI / 2, 0, 0))  # disco fino, de frente
    part('cube', root, (0, F - 0.018, 0.0), (0.06, 0.03, 0.06), dark(), smooth=False)


def e_cofre(root):
    """Bolsa de moedas."""
    part('sphere', root, (0, F, -0.04), (0.2, 0.05, 0.19), glow())
    part('cone', root, (0, F, 0.15), (0.09, 0.04, 0.07), glow(), rot=(PI, 0, 0))
    part('cube', root, (0, F - 0.018, 0.1), (0.1, 0.03, 0.025), dark(), smooth=False)
    part('sphere', root, (0, F - 0.02, -0.04), 0.06, dark())


def e_trevo(root):
    """Trevo de quatro folhas."""
    for dx, dz in ((-0.09, 0.09), (0.09, 0.09), (-0.09, -0.07), (0.09, -0.07)):
        part('sphere', root, (dx, F, dz), (0.1, 0.035, 0.1), glow())
    part('cube', root, (0.04, F, -0.22), (0.025, 0.03, 0.12), glow(), rot=(0, -0.4, 0), smooth=False)


# ---------- Maestria ----------

def e_faixa(root):
    """Faixa preta: faixa com nó."""
    part('cube', root, (0, F, 0.02), (0.3, 0.03, 0.06), glow(), smooth=False)
    part('sphere', root, (0, F, 0.02), (0.09, 0.04, 0.09), glow())
    for s in (-1, 1):
        part('cube', root, (s * 0.07, F, -0.12), (0.035, 0.03, 0.13), glow(), rot=(0, s * 0.3, 0), smooth=False)


# nome: (cor do amuleto, emblema)
DOJO = {
    'vida': ('#d1344a', e_vida),
    'cura': ('#2f9e57', e_cura),
    'armadura': ('#3a63c4', e_armadura),
    'folego': ('#d9641f', e_folego),
    'poder': ('#c8372d', e_poder),
    'foco': ('#2f6fd6', e_foco),
    'alcance': ('#c77a14', e_alcance),
    'critico': ('#9a3fc4', e_critico),
    'rapidez': ('#23a8b8', e_rapidez),
    'ima': ('#c23a86', e_ima),
    'sabedoria': ('#6a54d6', e_sabedoria),
    'kizuna': ('#3d4fd1', e_kizuna),
    'cartas': ('#b8365b', e_cartas),
    'fenix': ('#e0562a', e_fenix),
    'fortuna': ('#c99a1c', e_fortuna),
    'cofre': ('#8a6a2a', e_cofre),
    'trevo': ('#2a9a4a', e_trevo),
    'faixa': ('#2c2a3a', e_faixa),
}


if __name__ == '__main__':
    what = ARGS[0]
    names = list(DOJO) if what == 'all' else [ARGS[1]]
    out = ARGS[1] if what == 'all' else ARGS[2]
    for n in names:
        color, emblem = DOJO[n]
        HB.render_one(n, lambda c=color, e=emblem: HB.omamori(c, e), 54, out, 128, 72)
