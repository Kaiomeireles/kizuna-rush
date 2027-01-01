"""Kizuna Rush: Osaka · Dōtonbori à noite, feito no Blender.

Arena de 80 x 60 unidades (2560 x 1920 px): o canal corta a arena de leste a oeste, ao norte do centro,
com três pontes. Nas duas margens, passeios de madeira com lanternas vermelhas; ao sul, a rua das
barracas de comida; em volta, fachadas com letreiros gigantes de neon. Na água o herói anda mais devagar
(a regra do mapa fica em js/config.js e usa os retângulos `canal` e `pontes` que este script gera).

Uso (sem janela):
  blender -b -P tools/blender/dotonbori.py -- tudo
  blender -b -P tools/blender/dotonbori.py -- chao | dados
  KIZUNA_PREVIEW=1 blender -b -P tools/blender/dotonbori.py -- chao   # render pequeno para conferir rápido
  python3 tools/blender/dotonbori.py dados                             # só os dados, sem o Blender

Os obstáculos usam peças que já existem (yatai, chochin, vending, painel, poste), então só o chão é novo.
"""
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from dados import write_data as write_js  # noqa: E402

try:
    import bpy  # noqa: F401
except ImportError:  # Python comum: só o comando `dados` funciona
    bpy = None

if '--' in sys.argv:
    ARGS = sys.argv[sys.argv.index('--') + 1:]
else:
    ARGS = sys.argv[1:]
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
W, H_ = 80, 60
HW, HH = W / 2, H_ / 2
FACADE = 6.2  # fachadas em volta (o herói não entra: MARGIN)
MARGIN = 200

# Canal ao norte do centro: o herói nasce em terra firme, na rua das barracas.
CANAL_Y = 8.0
CANAL_H = 7.0  # largura da água, de margem a margem
BANK = 0.8  # degrau de pedra de cada lado
BRIDGES = (-22.0, 0.0, 22.0)
BRIDGE_W = 5.0

NEON = ['#ff3fa8', '#37e6ff', '#ffb347', '#ff5b4a', '#3dff9c', '#c58bff']
LANTERN = '#ff4a3a'
WATER = ['#061a2e', '#0a2c48', '#0f4a70']


def on_bridge(x, pad=0.0):
    return any(abs(x - b) < BRIDGE_W / 2 + pad for b in BRIDGES)


# (tipo, x, y, raio, extras)
def build_obstacles():
    ob = []
    north, south = CANAL_Y + CANAL_H / 2 + BANK, CANAL_Y - CANAL_H / 2 - BANK
    # lanternas vermelhas nos passeios das duas margens, fora das pontes
    for x in range(-32, 33, 8):
        if not on_bridge(x, 1.5):
            ob.append(('chochin', float(x), north + 1.1, 0.5))
        if not on_bridge(x + 4, 1.5):
            ob.append(('chochin', float(x) + 4.0, south - 1.1, 0.5))
    # rua das barracas ao sul do canal (a praça do centro fica livre para o herói nascer)
    for x, y in ((-26, -6), (-15, -11), (-27, -17), (15, -9), (25, -5), (26, -16), (-6, -19), (7, -20)):
        ob.append(('yatai', float(x), float(y), 1.4))
    # máquinas de venda e postes junto às fachadas
    for x, y in ((-31, 20.5), (-12, 20.5), (12, 20.5), (31, 20.5), (-33, -2), (33, -2)):
        ob.append(('vending', float(x), float(y), 0.6))
    for x in (-18, -9, 9, 18):
        ob.append(('poste', float(x), -3.6, 0.35))
    # painéis de neon na rua de baixo, como vitrines que saíram para a calçada
    for x, y in ((-33, -12), (33, -12), (-17, -21.5), (17, -21.5)):
        ob.append(('painel', float(x), float(y), 1.2))
    return ob


OBSTACLES = build_obstacles()


def water_rects():
    """A água do canal (um retângulo de ponta a ponta) e as pontes, que são buracos na água."""
    canal = [(0.0, CANAL_Y, W, CANAL_H)]
    bridges = [(b, CANAL_Y, BRIDGE_W, CANAL_H + 2 * BANK + 1.0) for b in BRIDGES]
    return canal, bridges


def write_data(outdir):
    canal, bridges = water_rects()
    write_js(outdir, 'DOTONBORI_ARENA', 'dotonbori.py', W, H_, 'assets/maps/dotonbori.png', OBSTACLES, margin=MARGIN,
             rects={'canal': canal, 'pontes': bridges})


# ---------- Chão (precisa do Blender) ----------

SPILL = {  # cor, raio e deslocamento (dx, dy) da poça de luz de cada obstáculo
    'chochin': (LANTERN, 2.8, 0, -0.3),
    'yatai': ('#ff8a3c', 3.4, 0, -0.5),
    'vending': ('#4aa8ff', 2.4, 0, -0.9),
    'poste': ('#ffd27a', 3.0, 0, 0),
    'painel': ('#ff3fa8', 4.0, 0, -2.0),
}


def ground():
    from mundo import disc, ellipse, flat, joint, line, polyline, spill

    rnd = random.Random(1890)
    root = joint('root', None)
    flat(root, 'cube', (0, 0, -0.06), (HW + 1, HH + 1, 0.05), '#15121f', 0.9)

    # rua de pedra: placas retangulares com juntas escuras
    for gx in range(-int(HW), int(HW), 2):
        for gy in range(-int(HH), int(HH), 2):
            tone = rnd.choice(['#2a2433', '#2f2838', '#262030', '#332b3d'])
            flat(root, 'cube', (gx + 1, gy + 1, 0.0), (0.94, 0.94, 0.02), tone, 0.85)

    # canal: degraus de pedra, água escura em camadas e o reflexo dos letreiros
    cy, ch = CANAL_Y, CANAL_H
    flat(root, 'cube', (0, cy, 0.02), (HW, ch / 2 + BANK, 0.03), '#3a3540', 0.8)
    flat(root, 'cube', (0, cy, 0.04), (HW, ch / 2, 0.03), WATER[0], 0.15, 0.3)
    flat(root, 'cube', (0, cy, 0.05), (HW, ch / 2 - 0.8, 0.02), WATER[1], 0.15, 0.45)
    flat(root, 'cube', (0, cy, 0.06), (HW, ch / 2 - 2.0, 0.02), WATER[2], 0.15, 0.6)
    for _ in range(90):  # reflexos em faixas curtas, tremidos
        x = rnd.uniform(-HW + FACADE, HW - FACADE)
        y = cy + rnd.uniform(-ch / 2 + 0.4, ch / 2 - 0.4)
        c = rnd.choice(NEON)
        ln = rnd.uniform(0.3, 1.4)
        line(root, (x - ln, y), (x + ln, y), rnd.uniform(0.05, 0.12), c, emit=2.2, z=0.075)
    for _ in range(12):  # barquinhos de passeio, vistos de cima
        x = rnd.uniform(-HW + FACADE + 2, HW - FACADE - 2)
        if on_bridge(x, 2.0):
            continue
        y = cy + rnd.uniform(-1.2, 1.2)
        ellipse(root, (x, y, 0.09), 1.6, 0.55, '#4a2a1a', 0.7, 0.0, 0.0, 0.05)
        ellipse(root, (x, y, 0.12), 1.2, 0.36, '#8a5a32', 0.7, 0.0, 0.0, 0.03)
        disc(root, (x + 0.7, y, 0.16), 0.18, LANTERN, 0.4, 3.0, 0.02, 16)
    for side in (-1, 1):  # passeio de madeira com corrimão de luz em cada margem
        yb = cy + side * (ch / 2 + BANK + 1.1)
        flat(root, 'cube', (0, yb, 0.03), (HW - FACADE, 1.1, 0.03), '#4a3222', 0.8)
        for k in range(int((W - 2 * FACADE) / 0.6)):
            x = -HW + FACADE + k * 0.6
            line(root, (x, yb - 1.05), (x, yb + 1.05), 0.03, '#2a1c12', z=0.065)
        line(root, (-HW + FACADE, cy + side * (ch / 2 + 0.1)), (HW - FACADE, cy + side * (ch / 2 + 0.1)), 0.09, '#ffd27a', emit=2.0, z=0.08)

    # pontes: tábuas, corrimão vermelho e luz em cima
    for bx in BRIDGES:
        half = ch / 2 + BANK + 0.5
        flat(root, 'cube', (bx, cy, 0.14), (BRIDGE_W / 2, half, 0.05), '#5a3a26', 0.7)
        for k in range(int(half * 2 / 0.55)):
            y = cy - half + k * 0.55
            line(root, (bx - BRIDGE_W / 2, y), (bx + BRIDGE_W / 2, y), 0.04, '#3a2416', z=0.2)
        for s in (-1, 1):
            line(root, (bx + s * BRIDGE_W / 2, cy - half), (bx + s * BRIDGE_W / 2, cy + half), 0.18, '#c8321e', emit=0.6, z=0.24)
        spill(root, bx, cy, 5.0, '#ffb070', 0.3, z=0.26, power=2.2)
    spill(root, 0, cy, 30, '#2a7fd8', 0.22, z=0.12, scale_y=0.2)

    # fachadas em volta: telhados com letreiros gigantes virados para a rua
    def facade(x0, x1, y0, y1, face):
        w, h = x1 - x0, y1 - y0
        cx, cy2 = (x0 + x1) / 2, (y0 + y1) / 2
        flat(root, 'cube', (cx, cy2, 0.5), (w / 2, h / 2, 0.45), rnd.choice(['#1b1626', '#211a2e', '#18131f']), 0.8)
        c = rnd.choice(NEON)
        # letreiro: uma faixa grossa de neon na borda que dá para a rua, com quadros de texto
        if face in ('n', 's'):
            ys = y1 - 0.35 if face == 'n' else y0 + 0.35
            line(root, (x0 + 0.4, ys), (x1 - 0.4, ys), 0.45, c, emit=3.0, z=1.02)
            for k in range(int(w / 1.3)):
                disc(root, (x0 + 0.9 + k * 1.3, ys, 1.06), 0.22, '#fff6e0', 0.3, 3.5, 0.01, 12)
            spill(root, cx, ys + (1.6 if face == 'n' else -1.6), w * 0.6, c, 0.3, z=0.25, scale_y=0.45)
        else:
            xs = x1 - 0.35 if face == 'e' else x0 + 0.35
            line(root, (xs, y0 + 0.4), (xs, y1 - 0.4), 0.45, c, emit=3.0, z=1.02)
            spill(root, xs + (1.6 if face == 'e' else -1.6), cy2, h * 0.6, c, 0.3, z=0.25, scale_y=1.6)
        if rnd.random() < 0.35:  # lanterna gigante pendurada na fachada
            disc(root, (cx, cy2, 1.1), min(w, h) * 0.28, LANTERN, 0.5, 1.6, 0.05, 28)
            for k in range(3):
                line(root, (cx - min(w, h) * 0.26, cy2 - 0.3 + k * 0.3), (cx + min(w, h) * 0.26, cy2 - 0.3 + k * 0.3), 0.04, '#2a0a08', z=1.16)
        polyline(root, [(x0 + 0.15, y0 + 0.15), (x1 - 0.15, y0 + 0.15), (x1 - 0.15, y1 - 0.15), (x0 + 0.15, y1 - 0.15)], 0.06, '#3a2f4a', z=0.97, closed=True)

    def row(lo, hi, fixed0, fixed1, face):
        t = lo
        while t < hi - 1:
            t1 = min(hi, t + rnd.uniform(5, 11))
            if face in ('n', 's'):
                facade(t + 0.5, t1 - 0.5, fixed0, fixed1, face)
            else:
                facade(fixed0, fixed1, t + 0.5, t1 - 0.5, face)
            t = t1

    # fachada norte olha para o sul (face 's'), sul olha para o norte, e assim por diante
    row(-HW, HW, HH - FACADE, HH, 's')
    row(-HW, HW, -HH, -HH + FACADE, 'n')
    row(-HH + FACADE, HH - FACADE, HW - FACADE, HW, 'w')
    row(-HH + FACADE, HH - FACADE, -HW, -HW + FACADE, 'e')

    # poças de luz sob cada obstáculo iluminado e a luz quente da rua das barracas
    for kind, x, y, r, *extra in OBSTACLES:
        if kind in SPILL:
            c, rad, dx, dy = SPILL[kind]
            spill(root, x + dx, y + dy, rad * 0.8, c, 0.28, z=0.23 + rnd.random() * 0.01, power=2.4)
    spill(root, 0, -12, 16, '#ff9a4c', 0.16, z=0.2, power=2.0, scale_y=0.6)
    return root


def render_ground(outdir):
    import mundo as M

    os.makedirs(outdir, exist_ok=True)
    sc = M.ground_scene(W, H_, world=0.35, sun=0.45, world_color=(0.55, 0.5, 0.9, 1.0))
    ground()
    bpy.context.view_layer.update()
    path = os.path.join(outdir, 'dotonbori.png')
    sc.render.filepath = path
    bpy.ops.render.render(write_still=True)
    M.bloom(path, threshold=60, soft=14, tight=4, gain=0.9, colors=200)


if __name__ == '__main__':
    what = ARGS[0] if ARGS else 'dados'
    if what in ('chao', 'tudo'):
        if bpy is None:
            sys.exit('O chão precisa do Blender: blender -b -P tools/blender/dotonbori.py -- chao')
        render_ground(os.environ.get('KIZUNA_OUT', os.path.join(ROOT, 'assets', 'maps')))
    if what in ('dados', 'tudo'):
        write_data(os.path.join(ROOT, 'js', 'data'))
