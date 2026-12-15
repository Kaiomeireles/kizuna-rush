"""As skins dos heróis: cores (palette), cores dos acessórios (fx) e a lista de módulos de skins_mods.py (mods).

Raridades (o que cada uma muda):
  comum     só as cores da roupa
  incomum   cores novas e bordado: brasão, faixa cruzada, gola e punhos
  rara      um acessório de personalidade: máscara, chifres, orelhas, chapéu, flores
  epica     outra roupa: armadura, capa, fitas, laço, luz nas mãos, aura
  lendaria  outro personagem: caudas, asas, halos, círculo no chão, aura e armadura completa

As chaves da palette dependem do herói (veja build_akari, build_daichi e build_yumi em herois.py).
O id é "<herói>-<nome>"; nome, preço e descrição que o jogo mostra ficam em js/config.js (SKINS).
"""

GOLD = '#ffd23f'

SKINS = {
    # ============================================================ AKARI (ninja)
    'akari-yuki': dict(hero='akari', rarity='comum', palette=dict(main='#e9eef7', dark='#5a6178', boots='#3a3f52'), mods=[]),
    'akari-matcha': dict(hero='akari', rarity='comum', palette=dict(main='#7bd05a', dark='#24401c', boots='#14240f', hair='#2a3a1c'), mods=[]),
    'akari-kaki': dict(hero='akari', rarity='comum', palette=dict(main='#ff8a2a', dark='#3a1f0c', boots='#24120a', hair='#4a2410'), mods=[]),
    'akari-asagi': dict(hero='akari', rarity='incomum', palette=dict(main='#18b8c4', dark='#0f2a3a', boots='#0a1a26', hair='#0f2a3a'),
                        fx=dict(accent='#ffffff', gold='#fff2a8', trim='#fff2a8'), mods=[('tasuki', {}), ('mon', {}), ('acabamento', {})]),
    'akari-kurenai': dict(hero='akari', rarity='incomum', palette=dict(main='#e0243a', dark='#f4e6d8', boots='#5a1f28', hair='#2b0f18'),
                          fx=dict(accent='#2b0f18', gold=GOLD, trim=GOLD), mods=[('mon', {}), ('acabamento', {}), ('cachecol', {})]),
    'akari-kitsune': dict(hero='akari', rarity='rara', palette=dict(main='#fff4e6', dark='#c8502a', boots='#7a2f14', hair='#e8e0d4'),
                          fx=dict(accent='#d6402a', fur='#fff6ee'), mods=[('mascara', dict(kind='kitsune')), ('orelhas', {}), ('mon', {})]),
    'akari-oni': dict(hero='akari', rarity='rara', palette=dict(main='#c8182c', dark='#1a0c10', boots='#0e0608', hair='#1a0c10'),
                      fx=dict(accent='#f4f0ea', horn='#f4f0ea'), mods=[('mascara', dict(kind='oni')), ('chifres', dict(size=1.15)), ('tasuki', {})]),
    'akari-tsukikage': dict(hero='akari', rarity='epica', palette=dict(main='#8a6bff', dark='#1c1636', boots='#0e0a1c', hair='#c8c8e8'),
                            fx=dict(metal='#4a4570', cloth='#3a2a78', gold='#d8d8ff', glow='#b8a8ff', trim='#d8d8ff', accent='#d8d8ff'),
                            mods=[('armadura', dict(kusazuri=False)), ('capa', dict(comprimento=5)), ('luz_maos', {}), ('acabamento', {}), ('aura', dict(orbes=7, raio=0.6)), ('halo', dict(radius=0.36))]),
    'akari-hanabi': dict(hero='akari', rarity='epica', palette=dict(main='#ff5a3c', dark='#fff2d8', boots='#7a2410', hair='#3a1408'),
                         fx=dict(accent='#ffb020', gold='#ffe27a', glow='#ffd05a', trim='#ffe27a'),
                         mods=[('laco_obi', dict(tamanho=1.25)), ('flores', dict(color='#ffe27a')), ('fitas', dict(cor='#ff9a3c', comprimento=5)), ('aura', dict(orbes=9, forma='chama', cor='#ff8a1f')), ('acabamento', {}), ('mon', {})]),
    'akari-kyubi': dict(hero='akari', rarity='lendaria', palette=dict(main='#fff8ee', dark='#2a2f6a', boots='#e8d8a0', hair='#fff6ee'),
                        fx=dict(accent='#d6402a', fur='#fffaf2', tip='#7ad8ff', glow='#7ad8ff', gold=GOLD, trim=GOLD, metal='#e8e8f4', cloth='#2a2f6a'),
                        mods=[('caudas', dict(n=9)), ('orelhas', {}), ('mascara', dict(kind='kitsune')), ('halo', dict(rings=2, radius=0.4, color='#7ad8ff')), ('aura', dict(orbes=8, forma='chama', cor='#7ad8ff', raio=0.7)), ('circulo_chao', dict(cor='#7ad8ff')), ('luz_maos', dict(cor='#7ad8ff')), ('acabamento', {}), ('mon', {})]),
    'akari-raijin': dict(hero='akari', rarity='lendaria', palette=dict(main='#2f6bff', dark='#0c1a4a', boots='#050c26', hair='#fff2a8'),
                         fx=dict(accent='#ffe94a', horn='#ffe94a', glow='#ffe94a', gold='#ffe94a', trim='#ffe94a', metal='#1c2a7a', cloth='#2f6bff'),
                         mods=[('asas', dict(cor='#ffe94a', ponta='#ffffff', penas=7, tamanho=1.1)), ('chifres', dict(size=1.0, color='#ffe94a')), ('halo', dict(rings=1, color='#ffe94a')), ('aura', dict(orbes=10, forma='chama', cor='#ffe94a', raio=0.72)), ('circulo_chao', dict(cor='#ffe94a')), ('luz_maos', dict(cor='#ffe94a')), ('armadura', dict(kusazuri=False, kote=True)), ('capa', dict(comprimento=4, cor='#0c1a4a'))]),

    # ============================================================ DAICHI (samurai)
    'daichi-shiro': dict(hero='daichi', rarity='comum', palette=dict(main='#eef0f6', under='#c8cdda', top='#ffffff', pants='#6b7388', belt='#3a3f52'), mods=[]),
    'daichi-midori': dict(hero='daichi', rarity='comum', palette=dict(main='#5cc46a', under='#3a9a48', top='#f0f6e8', pants='#1f4a2a', belt='#0f2614', hair='#15261a'), mods=[]),
    'daichi-murasaki': dict(hero='daichi', rarity='comum', palette=dict(main='#9a6bff', under='#7a4ad8', top='#f4eefc', pants='#2a1f5a', belt='#150f30', hair='#1c1436'), mods=[]),
    'daichi-ai': dict(hero='daichi', rarity='incomum', palette=dict(main='#2f5bd8', under='#1f3fa0', top='#e8eefc', pants='#16224f', belt='#0f1530', hair='#141c3c'),
                      fx=dict(accent='#e8eefc', gold='#e8eefc', trim='#e8eefc'), mods=[('tasuki', {}), ('mon', {}), ('acabamento', {})]),
    'daichi-kinpaku': dict(hero='daichi', rarity='incomum', palette=dict(main='#f4e6c0', under='#d8b878', top='#fffaf0', pants='#5a3a14', belt='#2a1a08', hair='#3a2a14'),
                           fx=dict(accent='#a01624', gold=GOLD, trim=GOLD), mods=[('mon', {}), ('acabamento', {}), ('tasuki', {})]),
    'daichi-ronin': dict(hero='daichi', rarity='rara', palette=dict(main='#6a5a48', under='#4a3e30', top='#c8b898', pants='#2a2420', belt='#15100c', hair='#1c1814'),
                         fx=dict(accent='#a03020', metal='#8a7a60'), mods=[('kasa', {}), ('cachecol', dict(cor='#a03020'))]),
    'daichi-akaoni': dict(hero='daichi', rarity='rara', palette=dict(main='#d1202f', under='#a01624', top='#f0e6e6', pants='#2a0d12', belt='#140608', hair='#1a0a0e'),
                          fx=dict(accent='#f4f0ea', horn='#f4f0ea'), mods=[('mascara', dict(kind='oni')), ('chifres', dict(size=1.3)), ('tasuki', {})]),
    'daichi-yoroi': dict(hero='daichi', rarity='epica', palette=dict(main='#1c1824', under='#2a2234', top='#c0121f', pants='#120e18', belt='#c0121f', armor='#2a2a35', hair='#0e0a12'),
                         fx=dict(metal='#262633', cloth='#b0121f', gold='#d9b44a', trim='#d9b44a', accent='#b0121f'),
                         mods=[('armadura', {}), ('kabuto', dict(crest='luas')), ('capa', dict(comprimento=5)), ('acabamento', {}), ('mon', {})]),
    'daichi-shiroyoroi': dict(hero='daichi', rarity='epica', palette=dict(main='#f4f0ea', under='#d8d0c4', top='#ffffff', pants='#e8e4de', belt='#d9b44a', armor='#e8e8f0', hair='#2a2238'),
                              fx=dict(metal='#e8e8f0', cloth='#2f5bd8', gold='#ffd23f', trim='#ffd23f', accent='#2f5bd8', glow='#a8c8ff'),
                              mods=[('armadura', {}), ('kabuto', dict(crest='chifres')), ('capa', dict(comprimento=5, cor='#f4f0ea')), ('luz_maos', dict(cor='#a8c8ff')), ('acabamento', {})]),
    'daichi-shogun': dict(hero='daichi', rarity='lendaria', palette=dict(main='#ffcf40', under='#d9a420', top='#fff3c4', pants='#3a2a08', belt='#8a6410', armor='#ffcf40', hair='#2a1d04'),
                          fx=dict(metal='#d9a420', cloth='#a01624', gold='#fff2a8', trim='#fff2a8', accent='#a01624', glow='#ffd34a'),
                          mods=[('armadura', {}), ('kabuto', dict(crest='sol')), ('capa', dict(comprimento=6, cor='#a01624')), ('halo', dict(rings=2, radius=0.5)), ('aura', dict(orbes=10, forma='chama', cor='#ff8a1f', raio=0.78)), ('circulo_chao', dict(raio=0.7)), ('luz_maos', {}), ('mon', {})]),
    'daichi-shura': dict(hero='daichi', rarity='lendaria', palette=dict(main='#14101c', under='#2a1f3a', top='#7a1f9a', pants='#0a0810', belt='#ff3a5c', armor='#1c1424', hair='#e8e0ff'),
                         fx=dict(metal='#1c1424', cloth='#5a1070', gold='#ff3a5c', trim='#ff3a5c', accent='#ff3a5c', glow='#ff3a5c', horn='#ff3a5c'),
                         mods=[('armadura', {}), ('kabuto', dict(crest='chifres')), ('asas', dict(cor='#ff3a5c', ponta='#ffb0c0', penas=7, tamanho=1.15)), ('capa', dict(comprimento=5, cor='#3a0a50')), ('aura', dict(orbes=10, forma='chama', cor='#ff3a5c', raio=0.78)), ('circulo_chao', dict(cor='#ff3a5c', raio=0.72)), ('luz_maos', dict(cor='#ff3a5c'))]),

    # ============================================================ YUMI (onmyōji)
    'yumi-yuki': dict(hero='yumi', rarity='comum', palette=dict(main='#d4daee', light='#ffffff', belt='#7a84a8', boots='#e8ecf8', hair='#6b6f94', hair2='#7e82a8', hat='#2a2d40'), mods=[]),
    'yumi-momo': dict(hero='yumi', rarity='comum', palette=dict(main='#ff9fbf', light='#fff0f4', belt='#e84a6f', boots='#ffd8e4', hair='#8a3a5a', hair2='#a04a6a', hat='#3a1424'), mods=[]),
    'yumi-matcha': dict(hero='yumi', rarity='comum', palette=dict(main='#7bd05a', light='#f4fff0', belt='#3a9a48', boots='#d8f0c8', hair='#2a5a2a', hair2='#3a7a3a', hat='#14260f'), mods=[]),
    'yumi-tsuki': dict(hero='yumi', rarity='incomum', palette=dict(main='#f4e6c0', light='#fffaf0', belt='#ff9f1c', boots='#f1e0a0', hair='#7a5a14', hair2='#9a7420', hat='#3a2a08'),
                       fx=dict(accent='#2f5bd8', gold=GOLD, trim=GOLD), mods=[('mon', {}), ('acabamento', {}), ('tasuki', {})]),
    'yumi-umi': dict(hero='yumi', rarity='incomum', palette=dict(main='#18b8c4', light='#e8fbff', belt='#16d0e8', boots='#b8eef4', hair='#0f4a6a', hair2='#16688a', hat='#0c1a3a'),
                     fx=dict(accent='#ffffff', gold='#ffffff', trim='#ffffff'), mods=[('acabamento', {}), ('mon', {}), ('tasuki', {})]),
    'yumi-kitsune': dict(hero='yumi', rarity='rara', palette=dict(main='#e8782a', light='#fff6ee', belt='#a01624', boots='#f0c8a8', hair='#a0481c', hair2='#c0602c', hat='#5a1f0c'),
                         fx=dict(fur='#ffb060', tip='#fff6ee'), mods=[('orelhas', dict(color='#ffb060')), ('caudas', dict(n=3, cor='#ffb060', ponta='#fff6ee'))]),
    'yumi-miko': dict(hero='yumi', rarity='rara', palette=dict(main='#e8243a', light='#ffffff', belt='#ffd23f', boots='#ffffff', hair='#1c1424', hair2='#2a2034', hat='#e8243a'),
                      fx=dict(accent='#e8243a', gold=GOLD), mods=[('flores', dict(color='#ffffff')), ('laco_obi', dict(cor='#ffffff', tamanho=0.9))]),
    'yumi-tsukuyomi': dict(hero='yumi', rarity='epica', palette=dict(main='#4a3aa0', light='#dcd8ff', belt='#9a8aff', boots='#b8b0ee', hair='#e8e4ff', hair2='#c8c0ff', hat='#14102a'),
                           fx=dict(glow='#b8a8ff', gold='#e8e4ff', trim='#e8e4ff', accent='#9a8aff', cloth='#3a2a78', metal='#4a4570'),
                           mods=[('fitas', dict(cor='#b8a8ff', n=2, comprimento=6)), ('halo', dict(radius=0.38, color='#b8a8ff')), ('aura', dict(orbes=8, cor='#e8e4ff')), ('luz_maos', dict(cor='#b8a8ff')), ('acabamento', {}), ('mon', {})]),
    'yumi-sakurahime': dict(hero='yumi', rarity='epica', palette=dict(main='#ff8fb8', light='#fff0f6', belt='#ffd23f', boots='#ffd8e8', hair='#3a1428', hair2='#5a2440', hat='#e84a8a'),
                            fx=dict(glow='#ffb7d0', gold=GOLD, trim=GOLD, accent='#e84a8a'),
                            mods=[('laco_obi', dict(tamanho=1.5)), ('flores', dict(n=3)), ('fitas', dict(cor='#ffb7d0', n=2, comprimento=6)), ('aura', dict(orbes=12, forma='petala', cor='#ffb7d0', raio=0.7)), ('acabamento', {})]),
    'yumi-tenjo': dict(hero='yumi', rarity='lendaria', palette=dict(main='#fff2c8', light='#ffffff', belt='#ffb020', boots='#fff0b0', hair='#e8b830', hair2='#ffd34a', hat='#8a6410'),
                       fx=dict(glow='#ffe27a', gold=GOLD, trim=GOLD, accent='#ffe27a', fur='#fffaf0'),
                       mods=[('asas', dict(penas=7, tamanho=1.2)), ('halo', dict(rings=2, radius=0.42)), ('fitas', dict(cor='#fff2a8', n=2, comprimento=7)), ('aura', dict(orbes=10, cor='#fff2a8', raio=0.72)), ('circulo_chao', {}), ('luz_maos', {}), ('acabamento', {}), ('mon', {})]),
    'yumi-amaterasu': dict(hero='yumi', rarity='lendaria', palette=dict(main='#ff6a2a', light='#fff4e0', belt='#ffd23f', boots='#ffd8a0', hair='#a01624', hair2='#d9301c', hat='#4a0e0e'),
                           fx=dict(glow='#ffcf40', gold='#ffe27a', trim='#ffe27a', accent='#ff8a1f', fur='#fff4e0', tip='#ffe27a'),
                           mods=[('sol_atras', {}), ('asas', dict(cor='#ff8a1f', ponta='#fff2a8', penas=6, tamanho=1.2)), ('caudas', dict(n=3, cor='#ff8a1f', ponta='#fff2a8')), ('orelhas', dict(color='#ff8a1f')), ('fitas', dict(cor='#ffcf40', n=2, comprimento=7)), ('aura', dict(orbes=10, forma='chama', cor='#ff8a1f', raio=0.74)), ('circulo_chao', dict(cor='#ffcf40')), ('luz_maos', dict(cor='#ffcf40')), ('mon', {})]),
}

RARITIES = ['comum', 'incomum', 'rara', 'epica', 'lendaria']
