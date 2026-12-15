"""Módulos de skin: peças que se encaixam em qualquer herói (armadura, capa, máscara, caudas, asas, halo...).

Cada módulo é `fn(r, spec, **opções)`. `r` é o herói montado por herois.py, `spec` é a skin de skins_data.py.
As cores vêm de `spec['fx']` (accent, metal, glow, cloth). Peças que se mexem registram uma função em `r['anim_fns']`,
chamada a cada quadro com (anim, p), em que `p` é a fase de 0 a 2π e `anim` é idle, run ou um emote.

O modelo olha para +X, a esquerda dele é +Y e a cabeça fica em r['head'] (escala 0.9).
"""
import math

PI = math.pi
H = None  # herois.py, preenchido por install()
mat = part = joint = None


def install(herois):
    global H, mat, part, joint
    H, mat, part, joint = herois, herois.mat, herois.part, herois.joint


def fx(spec, key, default):
    return spec.get('fx', {}).get(key, default)


def ring(parent, n, radius, size, m, loc=(0, 0, 0), plane='xy', rot_extra=0.0):
    """Anel feito de blocos. plane 'xy' = deitado, 'xz' = em pé de frente, 'yz' = em pé de lado."""
    out = []
    for i in range(n):
        a = i * 2 * PI / n
        if plane == 'xy':
            pos = (loc[0] + math.cos(a) * radius, loc[1] + math.sin(a) * radius, loc[2])
            rot = (0, 0, a + rot_extra)
        elif plane == 'xz':
            pos = (loc[0] + math.cos(a) * radius, loc[1], loc[2] + math.sin(a) * radius)
            rot = (0, -a, 0)
        else:
            pos = (loc[0], loc[1] + math.cos(a) * radius, loc[2] + math.sin(a) * radius)
            rot = (a, 0, 0)
        out.append(part('cube', parent, pos, size, m, rot=rot, smooth=False))
    return out


def hang_chain(parent, n, seg, width, thick, m, loc, taper=0.05):
    """Tecido que pende para baixo e balança (capa, fitas). Devolve as juntas."""
    joints = []
    p = joint('hang0', parent, loc)
    joints.append(p)
    for i in range(n):
        w = width * (1 - i * taper)
        part('cube', p, (0, 0, -seg / 2), (thick, w, seg / 2 + 0.01), m, smooth=False)
        p = joint(f'hang{i + 1}', p, (0, 0, -seg))
        joints.append(p)
    return joints


def sway(joints, amount_idle, amount_run, lag=0.7, base_run=0.35):
    """Animação do tecido pendurado: balança parado e voa para trás correndo."""
    def fn(anim, p):
        run = 1 if anim == 'run' else 0
        for i, j in enumerate(joints):
            j.rotation_euler = (0.04 * math.sin(p - i * lag), (base_run * run * (0.5 + i * 0.12)) + (amount_run if run else amount_idle) * math.sin(p - i * lag), 0)
    return fn


# ------------------------------------------------------------------ cabeça

def chifres(r, spec, size=1.0, color=None, curvos=True):
    head = r['head']
    m = mat(color or fx(spec, 'horn', '#f4f0ea'), 0.35)
    for s in (-1, 1):
        base = part('cone', head, (0.08, s * 0.22, 0.46), (0.1 * size, 0.1 * size, 0.3 * size), m, rot=(-s * 0.55, -0.15, 0))
        if curvos:
            part('cone', head, (0.1, s * 0.4, 0.74 * size), (0.075 * size, 0.075 * size, 0.24 * size), m, rot=(-s * 0.2, -0.25, 0))
        part('cyl', head, (0.06, s * 0.19, 0.4), (0.12 * size, 0.12 * size, 0.04), mat(fx(spec, 'metal', '#d4a73a'), 0.3))


def mascara(r, spec, kind='oni'):
    """Máscara erguida na testa: branca com marcas vermelhas; a de kitsune tem focinho e bigodes."""
    head = r['head']
    white = mat('#f6f1ea', 0.35)
    red = mat(fx(spec, 'accent', '#c0121f'), 0.4)
    dark = mat('#15121c', 0.4)
    pos = (0.2, 0, 0.52)
    face = part('sphere', head, pos, (0.09, 0.24, 0.27), white, rot=(0, -0.95, 0))
    # olhos e marcas (no plano da máscara inclinada)
    for s in (-1, 1):
        part('sphere', head, (0.3, s * 0.1, 0.58), (0.03, 0.045, 0.05), dark, rot=(0, -0.95, 0))
        part('cube', head, (0.27, s * 0.16, 0.6), (0.012, 0.012, 0.09), red, rot=(s * 0.4, -0.95, 0), smooth=False)
    if kind == 'oni':
        for s in (-1, 1):
            part('cone', head, (0.17, s * 0.15, 0.74), (0.035, 0.035, 0.12), red, rot=(s * 0.25, -0.3, 0))
        part('cube', head, (0.3, 0, 0.5), (0.02, 0.1, 0.012), red, rot=(0, -0.95, 0), smooth=False)
        for s in (-1, 1):
            part('cone', head, (0.33, s * 0.05, 0.46), (0.015, 0.015, 0.05), white, rot=(PI, 0, 0))
    else:  # kitsune
        part('sphere', head, (0.36, 0, 0.5), (0.1, 0.07, 0.07), white, rot=(0, -0.2, 0))
        part('sphere', head, (0.45, 0, 0.51), (0.025, 0.025, 0.025), dark)
        for s in (-1, 1):
            part('cone', head, (0.16, s * 0.2, 0.72), (0.07, 0.04, 0.17), white, rot=(s * 0.2, -0.2, 0))
            part('cube', head, (0.3, s * 0.15, 0.46), (0.012, 0.012, 0.07), red, rot=(s * 0.7, -0.95, 0), smooth=False)


def orelhas(r, spec, color=None, inner='#ffd7d7'):
    head = r['head']
    m = mat(color or fx(spec, 'fur', '#fff6ee'), 0.45)
    for s in (-1, 1):
        part('cone', head, (-0.04, s * 0.21, 0.6), (0.13, 0.09, 0.36), m, rot=(-s * 0.28, 0.12, 0))
        part('cone', head, (0.0, s * 0.21, 0.58), (0.07, 0.05, 0.26), mat(inner, 0.5), rot=(-s * 0.28, 0.12, 0))


def kasa(r, spec, color='#c9a46a'):
    """Chapéu de palha de andarilho."""
    head = r['head']
    part('cone', head, (0.0, 0, 0.5), (0.75, 0.75, 0.2), mat(color, 0.8), rot=(0, 0, 0))
    part('cyl', head, (0.0, 0, 0.32), (0.4, 0.42, 0.03), mat(fx(spec, 'accent', '#7a1f1f'), 0.6))
    for s in (-1, 1):
        part('cube', head, (0.0, s * 0.32, 0.18), (0.012, 0.012, 0.16), mat(fx(spec, 'accent', '#7a1f1f'), 0.6), smooth=False)
    part('sphere', head, (0, 0, 0.72), (0.06, 0.06, 0.06), mat(fx(spec, 'metal', '#d4a73a'), 0.3))


def kabuto(r, spec, crest='luas'):
    """Elmo de samurai com cobertura de nuca e crista (maedate)."""
    head = r['head']
    metal = mat(fx(spec, 'metal', '#2a2a35'), 0.3, 0.0)
    cloth = mat(fx(spec, 'cloth', '#7a1020'), 0.5)
    gold = mat(fx(spec, 'gold', '#ffd23f'), 0.25, 0.4)
    part('sphere', head, (-0.03, 0, 0.16), (0.5, 0.5, 0.46), metal)
    part('cyl', head, (0.0, 0, 0.14), (0.52, 0.52, 0.045), cloth)
    for k in range(5):  # nuca (shikoro) em camadas
        part('cyl', head, (-0.22 - k * 0.025, 0, -0.04 - k * 0.07), (0.34 + k * 0.03, 0.56 + k * 0.04, 0.032), cloth if k % 2 == 0 else metal)
    for s in (-1, 1):  # abas laterais (fukigaeshi)
        part('sphere', head, (0.02, s * 0.5, 0.18), (0.18, 0.06, 0.2), cloth, rot=(s * 0.4, 0, 0))
    part('sphere', head, (0.36, 0, 0.34), (0.05, 0.12, 0.04), gold)
    if crest == 'luas':  # lua crescente
        for i in range(9):
            a = -1.2 + i * 0.3
            part('cube', head, (0.34, math.sin(a) * 0.36, 0.62 + math.cos(a) * 0.3), (0.025, 0.07, 0.08), gold, rot=(-a * 0.8, 0, 0), smooth=False)
    elif crest == 'chifres':
        for s in (-1, 1):
            part('cone', head, (0.32, s * 0.2, 0.58), (0.07, 0.05, 0.5), gold, rot=(-s * 0.5, 0.15, 0))
    elif crest == 'sol':
        for i in range(9):
            a = -1.3 + i * 0.325
            part('cone', head, (0.2, math.sin(a) * 0.4, 0.88 + math.cos(a) * 0.4), (0.05, 0.05, 0.24), gold, rot=(-a, 0, 0))
        part('cyl', head, (0.2, 0, 0.9), (0.2, 0.2, 0.03), gold, rot=(0, PI / 2, 0))


def halo(r, spec, rings=1, color=None, radius=0.42):
    """Anéis de luz acima da cabeça; giram devagar."""
    head = r['head']
    m = mat(color or fx(spec, 'glow', '#ffd34a'), 0.3, 1.6)
    pivots = []
    for k in range(rings):
        pv = joint(f'halo{k}', head, (-0.04, 0, 0.88 + k * 0.12))
        ring(pv, 26, radius + k * 0.1, (0.07, 0.03, 0.03), m)
        part('sphere', pv, (radius + k * 0.1, 0, 0), (0.035, 0.035, 0.035), m)
        pv.rotation_euler = (0.25 * k, 0, 0)
        pivots.append(pv)

    def fn(anim, p):
        for k, pv in enumerate(pivots):
            pv.rotation_euler = (0.18 * math.sin(p + k), 0.1 * math.cos(p + k), p * (1 if k % 2 == 0 else -1))
    r['anim_fns'].append(fn)


def sol_atras(r, spec, raios=14):
    """Disco solar atrás da cabeça, de frente para a câmera (Amaterasu)."""
    head = r['head']
    gold = mat(fx(spec, 'glow', '#ffcf40'), 0.3, 1.2)
    deep = mat(fx(spec, 'accent', '#ff8a1f'), 0.3, 0.9)
    pv = joint('sol', head, (-0.28, 0, 0.3))
    ring(pv, 32, 0.66, (0.05, 0.02, 0.026), gold, plane='yz')
    for i in range(raios):
        a = i * 2 * PI / raios
        L = 0.3 if i % 2 == 0 else 0.18
        part('cone', pv, (0, math.cos(a) * (0.72 + L * 0.5), math.sin(a) * (0.72 + L * 0.5)), (0.03, 0.045, L / 2), deep if i % 2 else gold, rot=(a - PI / 2, 0, 0), smooth=False)

    def fn(anim, p):
        pv.rotation_euler = (p * 0.5, 0, 0)
    r['anim_fns'].append(fn)


def flores(r, spec, color='#ffb7d0', n=3):
    """Flores de sakura presas ao cabelo."""
    head = r['head']
    m = mat(color, 0.5)
    c = mat('#ffe27a', 0.4, 0.5)
    for i in range(n):
        y = 0.24 + i * 0.03
        z = 0.34 - i * 0.12
        x = 0.05 - i * 0.04
        for k in range(5):
            a = k * 2 * PI / 5
            part('sphere', head, (x + math.cos(a) * 0.06, y + 0.04, z + math.sin(a) * 0.06), (0.05, 0.03, 0.05), m)
        part('sphere', head, (x, y + 0.05, z), 0.03, c)


# ------------------------------------------------------------------ corpo

def armadura(r, spec, sode=True, do=True, kusazuri=True, kote=True):
    """Armadura de samurai: ombreiras em camadas, peitoral amarrado, saiote de placas e braçadeiras."""
    torso, pelvis = r['torso'], r['pelvis']
    metal = mat(fx(spec, 'metal', '#2a2a35'), 0.3)
    cloth = mat(fx(spec, 'cloth', '#7a1020'), 0.5)
    gold = mat(fx(spec, 'gold', '#ffd23f'), 0.25, 0.3)
    sh = r['shoulder']
    if sode:
        for s in (-1, 1):
            for k in range(3):
                part('sphere', torso, (-0.02, s * (sh + 0.09 + k * 0.01), 0.5 - k * 0.09), (0.2, 0.12 - k * 0.006, 0.075), cloth if k % 2 else metal, rot=(s * 0.25, 0, 0))
            part('sphere', torso, (0.0, s * (sh + 0.1), 0.58), (0.19, 0.07, 0.05), gold)
    if do:
        part('sphere', torso, (0.03, 0, 0.3), (0.3, 0.36, 0.3), metal)
        for k in range(4):
            part('cyl', torso, (0.03, 0, 0.15 + k * 0.1), (0.3 - k * 0.005, 0.37 - k * 0.01, 0.018), cloth)
        part('cube', torso, (0.3, 0, 0.3), (0.012, 0.012, 0.22), gold, smooth=False)
        part('sphere', torso, (0.31, 0, 0.36), (0.035, 0.1, 0.035), gold)
    if kusazuri:
        for i in range(10):
            a = i * 2 * PI / 10
            part('cube', pelvis, (math.cos(a) * 0.3, math.sin(a) * 0.35, -0.2), (0.03, 0.13, 0.17), cloth if i % 2 else metal, rot=(0, 0.1, a), smooth=False)
    if kote:
        for a1, a2 in r['arms']:
            part('cyl', a2, (0, 0, -0.14), (0.11, 0.11, 0.11), metal)
            part('cyl', a2, (0, 0, -0.04), (0.12, 0.12, 0.02), gold)


def capa(r, spec, comprimento=5, largura=0.34, cor=None):
    """Capa que pende dos ombros, balança parado e voa para trás correndo."""
    torso = r['torso']
    m = mat(cor or fx(spec, 'cloth', '#7a1020'), 0.55)
    trim = mat(fx(spec, 'gold', '#ffd23f'), 0.3, 0.2)
    part('cyl', torso, (-0.17, 0, 0.5), (0.1, r['shoulder'] + 0.1, 0.03), trim, rot=(0, PI / 2, 0))
    js = hang_chain(torso, comprimento, 0.22, largura, 0.025, m, (-0.2, 0, 0.5))
    for j in js[1:]:
        part('cube', j, (0, 0, 0), (0.028, largura * 0.2, 0.012), trim, smooth=False)
    r['anim_fns'].append(sway(js, 0.05, 0.22))


def fitas(r, spec, n=2, cor=None, comprimento=6):
    """Fitas compridas de luz (hagoromo) que boiam ao lado do corpo."""
    torso = r['torso']
    m = mat(cor or fx(spec, 'glow', '#ffd0f0'), 0.4, 0.8)
    all_js = []
    for s in (-1, 1):
        for k in range(n):
            js = hang_chain(torso, comprimento, 0.2, 0.09, 0.015, m, (-0.1 - k * 0.07, s * (r['shoulder'] + 0.08 + k * 0.05), 0.52), taper=0.07)
            all_js.append((js, s, k))

    def fn(anim, p):
        run = 1 if anim == 'run' else 0
        for js, s, k in all_js:
            for i, j in enumerate(js):
                j.rotation_euler = (s * (0.03 + 0.05 * math.sin(p - i * 0.6 + k)), 0.12 * run + 0.1 * math.sin(p - i * 0.7 + k * 1.3), 0)
    r['anim_fns'].append(fn)


def caudas(r, spec, n=9, cor=None, ponta=None):
    """Caudas de raposa em leque, balançando (nove = kyūbi)."""
    pelvis = r['pelvis']
    m = mat(cor or fx(spec, 'fur', '#fff6ee'), 0.5)
    tip = mat(ponta or fx(spec, 'tip', '#ffd34a'), 0.4, 0.5)
    tails = []
    for i in range(n):
        t = (i - (n - 1) / 2) / max(1, (n - 1) / 2) if n > 1 else 0
        yaw = t * 1.05
        pitch = 0.75 - abs(t) * 0.3 + (0.15 if i % 2 else 0)
        js = []
        p0 = joint(f'cauda{i}_0', pelvis, (-0.26, 0, 0.1))
        p0.rotation_euler = (0, -pitch, yaw)
        js.append(p0)
        p = p0
        for k in range(5):
            size = 0.2 - k * 0.012
            part('sphere', p, (-0.15, 0, 0), (0.19, size, size * 0.9), tip if k == 4 else m)
            p = joint(f'cauda{i}_{k + 1}', p, (-0.3, 0, 0))
            js.append(p)
        tails.append((js, yaw, pitch, i))

    def fn(anim, q):
        run = 1 if anim == 'run' else 0
        for js, yaw, pitch, i in tails:
            js[0].rotation_euler = (0, -pitch + (0.3 * run), yaw)
            for k, j in enumerate(js[1:], 1):
                j.rotation_euler = (0, 0.06 * math.sin(q - k * 0.8 + i), 0.1 * math.sin(q * 1 - k * 0.7 + i * 0.7))
    r['anim_fns'].append(fn)


def asas(r, spec, penas=6, cor=None, ponta=None, tamanho=1.0):
    """Asas de luz abertas atrás das costas; batem devagar."""
    torso = r['torso']
    m = mat(cor or fx(spec, 'glow', '#fff2a8'), 0.4, 1.1)
    tip = mat(ponta or fx(spec, 'accent', '#ffffff'), 0.4, 1.5)
    wings = []
    for s in (-1, 1):
        root = joint(f'asa{s}', torso, (-0.24, s * 0.12, 0.46))
        for i in range(penas):
            ang = 0.25 + i * 0.28
            L = (0.95 - i * 0.07) * tamanho
            f = joint(f'pena{s}{i}', root)
            f.rotation_euler = (-s * ang, 0.05, 0)
            part('sphere', f, (0, 0, L / 2), (0.014, 0.1 - i * 0.008, L / 2), m if i % 2 == 0 else tip)
            part('sphere', f, (0, 0, L), (0.02, 0.045, 0.05), tip)
        wings.append((root, s))

    def fn(anim, p):
        for root, s in wings:
            root.rotation_euler = (s * 0.1 * math.sin(p), -0.2 - 0.05 * math.sin(p), 0)
    r['anim_fns'].append(fn)


def aura(r, spec, orbes=8, forma='esfera', cor=None, raio=0.62, altura=0.25):
    """Faíscas ou chamas que giram em volta do herói."""
    pelvis = r['pelvis']
    m = mat(cor or fx(spec, 'glow', '#ffcf40'), 0.3, 2.0)
    orbit = joint('aura', pelvis, (0, 0, altura))
    items = []
    for i in range(orbes):
        a = i * 2 * PI / orbes
        pv = joint(f'aura{i}', orbit, (math.cos(a) * raio, math.sin(a) * raio, 0))
        if forma == 'chama':
            part('cone', pv, (0, 0, 0.06), (0.07, 0.07, 0.17), m)
            part('sphere', pv, (0, 0, -0.03), (0.07, 0.07, 0.07), m)
        elif forma == 'petala':
            part('sphere', pv, (0, 0, 0), (0.09, 0.05, 0.015), m)
        else:
            part('sphere', pv, (0, 0, 0), 0.055, m)
        items.append((pv, i))

    def fn(anim, p):
        orbit.rotation_euler = (0, 0, -p)
        for pv, i in items:
            pv.location.z = 0.12 * math.sin(p * 1 + i * 1.7)
    r['anim_fns'].append(fn)


def circulo_chao(r, spec, raio=0.62, cor=None):
    """Círculo mágico no chão, aos pés."""
    root = r['root']
    m = mat(cor or fx(spec, 'glow', '#ffcf40'), 0.4, 1.5)
    pv = joint('chao', root, (0, 0, 0.015))
    ring(pv, 40, raio, (0.055, 0.016, 0.01), m)
    ring(pv, 28, raio * 0.7, (0.04, 0.012, 0.01), m)
    for i in range(6):
        a = i * 2 * PI / 6
        part('cube', pv, (math.cos(a) * raio * 0.35, math.sin(a) * raio * 0.35, 0), (raio * 0.35, 0.012, 0.008), m, rot=(0, 0, a), smooth=False)

    def fn(anim, p):
        pv.rotation_euler = (0, 0, p * 0.5)
    r['anim_fns'].append(fn)


def luz_maos(r, spec, cor=None):
    m = mat(cor or fx(spec, 'glow', '#ffcf40'), 0.3, 2.2)
    for a1, a2 in r['arms']:
        part('sphere', a2, (0.02, 0, -0.27), (0.1, 0.1, 0.1), m)


# ------------------------------------------------------------------ padrões e acabamento

def mon(r, spec, frente=True, costas=True):
    """Brasão redondo (mon) no peito e nas costas."""
    torso = r['torso']
    gold = mat(fx(spec, 'gold', '#ffd23f'), 0.3, 0.3)
    col = mat(fx(spec, 'accent', '#c0121f'), 0.5)
    if frente:
        part('cyl', torso, (0.265, 0, 0.3), (0.085, 0.085, 0.012), gold, rot=(0, PI / 2, 0))
        part('cyl', torso, (0.275, 0, 0.3), (0.055, 0.055, 0.012), col, rot=(0, PI / 2, 0))
        part('sphere', torso, (0.285, 0, 0.3), (0.012, 0.03, 0.03), gold)
    if costas:
        part('cyl', torso, (-0.27, 0, 0.32), (0.12, 0.12, 0.012), gold, rot=(0, PI / 2, 0))
        part('cyl', torso, (-0.28, 0, 0.32), (0.08, 0.08, 0.012), col, rot=(0, PI / 2, 0))
        part('sphere', torso, (-0.29, 0, 0.32), (0.012, 0.045, 0.045), gold)


def tasuki(r, spec):
    """Faixa cruzada no peito (X), como a de quem prende as mangas."""
    torso = r['torso']
    m = mat(fx(spec, 'accent', '#c0121f'), 0.5)
    for s in (-1, 1):
        part('cube', torso, (0.22, 0, 0.3), (0.02, 0.05, 0.42), m, rot=(s * 0.62, 0, 0), smooth=False)
        part('cube', torso, (-0.22, 0, 0.3), (0.02, 0.05, 0.42), m, rot=(s * 0.62, 0, 0), smooth=False)


def acabamento(r, spec, gola=True, punhos=True, barra=True):
    """Bordados nas pontas: gola, punhos e barra em outra cor."""
    torso, pelvis = r['torso'], r['pelvis']
    m = mat(fx(spec, 'trim', '#ffd23f'), 0.35, 0.15)
    if gola:
        part('cyl', torso, (0, 0, 0.5), (0.21, 0.285, 0.035), m)
    if punhos:
        for a1, a2 in r['arms']:
            part('cyl', a2, (0, 0, -0.2), (0.105, 0.105, 0.028), m)
            part('cyl', a1, (0, 0, -0.22), (0.1, 0.1, 0.02), m)
    if barra:
        part('cyl', pelvis, (0, 0, -0.04), (0.3, 0.34, 0.025), m)


def laco_obi(r, spec, tamanho=1.0, cor=None):
    """Grande laço de obi nas costas (musubi)."""
    torso = r['torso']
    m = mat(cor or fx(spec, 'accent', '#e84a6f'), 0.5)
    k = mat(fx(spec, 'gold', '#ffd23f'), 0.3, 0.2)
    for s in (-1, 1):
        part('sphere', torso, (-0.3, s * 0.2 * tamanho, 0.1), (0.07, 0.19 * tamanho, 0.12 * tamanho), m, rot=(s * 0.3, 0, 0))
        part('cube', torso, (-0.27, s * 0.12, -0.12), (0.02, 0.05, 0.22 * tamanho), m, rot=(s * -0.2, 0, 0), smooth=False)
    part('sphere', torso, (-0.3, 0, 0.1), (0.06, 0.07, 0.07), k)


def cachecol(r, spec, cor=None):
    torso = r['torso']
    m = mat(cor or fx(spec, 'accent', '#c0121f'), 0.55)
    part('cyl', torso, (0, 0, 0.5), (0.22, 0.29, 0.07), m)
    js = hang_chain(torso, 4, 0.2, 0.14, 0.02, m, (-0.2, 0.0, 0.52))
    r['anim_fns'].append(sway(js, 0.07, 0.2))


MODS = {name: fn for name, fn in globals().items() if callable(fn) and not name.startswith('_') and fn.__module__ == __name__ and name not in ('install', 'fx', 'ring', 'hang_chain', 'sway')}
