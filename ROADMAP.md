# Roadmap

Uma funcionalidade pequena por dia. Cada item vira uma branch, de 3 a 8 commits e um merge na `main` (ver [CONTRIBUTING.md](CONTRIBUTING.md)). A ordem pode mudar conforme o jogo for testado.

Legenda: `[x]` pronto · `[ ]` a fazer

## Como as versões saem

- **Demos (v0.x):** uma demo nova com nome de yokai quando junta conteúdo, e ajustes de balanceamento como v0.1.1, v0.1.2 a qualquer momento, para deixar a 1.0 redonda.
- **Depois da 1.0:** patches de balanceamento v1.0.1, v1.0.2... **todo sábado**, e atualizações de conteúdo v1.1, v1.2...
- Regras completas no [CONTRIBUTING.md](CONTRIBUTING.md#versões).

## v0.1 · Primeira versão jogável (10/12/2026)

- [x] Documentos de design: GDD, personagens, mapas, progressão e modelo de dados
- [x] Controles por teclado e joystick virtual
- [x] Três heróis: Akari (ninja), Daichi (samurai) e Yumi (onmyōji)
- [x] Quatro yokais e o chefe Gashadokuro
- [x] Cinco armas com cinco níveis e seis passivas
- [x] Especial Kizuna
- [x] Dojo com melhorias permanentes
- [x] Ranking local

## Semana 1 · Sensação de jogo

- [x] Som: efeitos curtos de acerto, coleta e subida de nível (Web Audio, sem arquivos)
- [x] Botão de som ligado/desligado salvo no aparelho
- [x] Números de dano crítico em amarelo (chance de crítico de 5%)
- [x] Animação de entrada nas cartas de subida de nível
- [x] Barra de vida acima do herói
- [x] Contador de FPS opcional (tecla F)
- [x] Testes automatizados das fórmulas de XP e pontuação

## Semana 2 · Mais variedade

- [x] Yokai Kitsune: some e reaparece perto do herói
- [x] Yokai Tengu: mergulha em linha reta
- [x] Arma nova: Kusarigama (corrente que gira e volta)
- [x] Passiva nova: Armadura de Bambu (reduz dano recebido)
- [x] Baú dourado ao derrotar chefe (escolhe 1 entre 3 recompensas raras)
- [x] Evento aos 7:00: horda de Hitodama vindo de um lado só
- [ ] Ajuste de balanceamento com base nas partidas da semana

## Semana 3 · Evoluções

- [x] Sistema de evolução: arma nível 5 + passiva certa vira arma lendária
- [x] Evolução: Shuriken + Passo do Vento = Fūma Tempestade
- [x] Evolução: Katana + Força = Lâmina da Aurora
- [x] Evolução: Ofuda + Amplitude = Grande Selo
- [x] Evolução: Kitsunebi + Foco = Nove Chamas
- [x] Evolução: Taiko + Vigor = Trovão de Raijin
- [x] Tela de enciclopédia com as evoluções descobertas

## Semana 4 · Ranking online

- [x] API do placar semanal (Supabase: banco + funções de envio)
- [x] `OnlineLeaderboard` com a mesma interface do ranking local
- [x] Aba "Esta semana" e aba "Recordes" na tela de ranking
- [x] Validação básica no servidor contra pontuações impossíveis
- [x] Apelido salvo e filtro de palavras ofensivas (`js/nomes.js` e o banco)
- [x] Mensagem quando o jogador entra no top 10 da semana
- [x] Fallback para ranking local quando estiver sem internet

## v0.3 · Trajes, emotes e ranking (lançada) e o online (a seguir)

Lançado na v0.3.0: skins, loja, emotes, Dojo com faixas e ranking por mapa e Ameaça. O que falta do online (plano em em [docs/V0_3_ONLINE.md](docs/V0_3_ONLINE.md)):

- [x] 33 skins em 5 raridades e loja de trajes (Blender)
- [x] Emotes Z X C V com pose e ícone
- [x] Dojo com custo crescente e faixas
- [x] Ligar o Supabase (schema, URL e chave) e a aba "Esta semana" (projeto `kizunarush`, 15/12/2026)
- [x] Ranking separado por mapa e por Ameaça (filtros na tela de ranking)
- [ ] Modo Travessia: 2 a 4 jogadores escoltam a Lanterna do Kizuna do Portão A ao Portão B
- [ ] `Game` com vários jogadores, câmera do grupo e reviver o amigo
- [ ] Lobby por código de sala e rede (Supabase Realtime; a conexão de teste já funcionou)
- [ ] Chat global na partida (com filtro, limite de mensagens e silenciar)

## Semana 5 · Novos heróis

- [ ] Kenji Arimura, arqueiro de kyūdō
- [ ] Hina Mizushiro, miko com cura e barreira
- [ ] Sistema de desbloqueio de heróis por conquistas
- [ ] Especial único do Kenji: Chuva de Flechas
- [ ] Especial único da Hina: Sino Sagrado
- [x] Tela de herói com história e estatísticas
- [ ] Balanceamento dos cinco heróis

## Semana 6 · Mapa 2: Caminho dos Mil Torii (Kyoto)

- [x] Estrutura de mapas a partir de dados (`MAPS` no config)
- [x] Tela de seleção de mapa
- [x] Cenário de Kyoto: torii em sequência e paleta vermelha
- [x] Regra especial: corredores entre os torii
- [x] Chefe Jorōgumo, que prende o herói com teias
- [x] Desbloqueio do mapa ao vencer em Asakusa
- [x] Recorde separado por mapa

## Semana 7 · Conquistas e missões

- [x] Sistema de conquistas com 20 objetivos
- [x] Missões diárias (3 por dia, renovam à meia-noite)
- [x] Recompensa em moedas por missão
- [x] Notificação de conquista durante a partida
- [x] Tela de conquistas
- [x] Estatísticas totais: abates, tempo jogado, partidas
- [x] Testes das regras de conquista

## Semana 8 · Celular de verdade

- [x] PWA: instalar na tela inicial e jogar offline
- [x] Vibração ao tomar dano (quando o aparelho permitir)
- [x] Modo retrato otimizado
- [x] Opção de joystick fixo no canto
- [x] Ajuste automático de qualidade para manter 60 FPS
- [x] Ícone e tela de abertura (ícone do app e manifesto para instalar na tela inicial)
- [ ] Teste em aparelhos Android e iOS

## Semana 9 · Mapa 3: Dōtonbori (Osaka)

- [ ] Cenário com canal, pontes e letreiros (cena do Blender pronta em `tools/blender/dotonbori.py`; falta renderizar. Prévia com `?dev`)
- [x] Regra especial: água deixa o herói mais lento (o kappa nada mais rápido; pontes livres)
- [x] Yokai Rokurokubi: ataca de longe com o pescoço (entrou antes, em Kyoto a partir de 4:40)
- [x] Chefe Ōmukade, centopeia que cerca o herói (modelo pronto em `tools/blender/yokai.py`; falta renderizar)
- [ ] Herói Gonta Ōyama, lutador de sumō
- [x] Música de fundo gerada por código
- [ ] Balanceamento do mapa (primeiro ajuste em 02/01: uns 32% de vitórias na simulação)

## Semana 10 · Arte e polimento

- [x] Suporte a sprites dos heróis no jogo (8 direções, parado e correr) e guia de arte
- [x] Sprites originais, renderizados dos modelos 3D, para os três primeiros heróis (Akari, Daichi, Yumi)
- [x] Sprites dos yokais (Hitodama, Kappa, Karakasa, Oni e Gashadokuro)
- [x] Animação de andar e de tomar dano (o corpo achata e inclina por um instante no golpe)
- [x] Partículas de pétalas reagindo aos golpes
- [x] Tela de vitória com resumo da build
- [x] Opção de daltonismo (formas além das cores)
- [x] Revisão de acessibilidade dos menus (abas pelo teclado, diálogos com título, foco no título da tela que abre)

## Semana 11 · Qualidade de código

- [ ] Testes unitários com Vitest para game.js e weapons.js
- [x] Testes rodando no GitHub Actions a cada push e pull request
- [x] ESLint com verificação no GitHub Actions
- [x] Prettier com verificação no GitHub Actions
- [ ] Deploy automático no GitHub Pages pelo Actions
- [x] Documentação de arquitetura com diagrama ([docs/ARQUITETURA.md](docs/ARQUITETURA.md))
- [ ] Refatorar renderer em camadas
- [x] Medir desempenho com 300 yokais e registrar no README
- [x] Guia "como criar uma arma nova"

## Semana 12 · Temporada 1

- [x] Modo Desafio: partida com regras da semana (cartão no menu, seis regras que giram toda segunda)
- [ ] Herói Nao Fujiwara, mecânica de Akihabara com drones
- [ ] Mapa Parque dos Cervos (Nara)
- [x] Cores de aura desbloqueáveis no Dojo (uma por faixa, só visual)
- [x] Página de notas de atualização dentro do jogo (botão Novidades no menu)
- [ ] Vídeo curto de gameplay no README
- [ ] Lançamento da v1.0 com tag e release no GitHub

## Depois

Sapporo e Okinawa, modo cooperativo local, editor de builds, tradução completa para inglês e japonês.
