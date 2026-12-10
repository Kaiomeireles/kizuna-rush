# Documento de Design do Jogo (GDD)

> Kizuna Rush 絆ラッシュ · versão do documento: 0.1 (dezembro de 2026)

## 1. Visão em uma frase

Um roguelite de sobrevivência no navegador em que estudantes com poderes defendem Neo-Tóquio de uma invasão de yokais, com partidas de até 10 minutos, progressão rápida e um ranking semanal.

## 2. Pilares

| Pilar | O que significa na prática |
| --- | --- |
| **Uma mão, qualquer tela** | O herói ataca sozinho; o jogador só se move. Funciona igual no celular (joystick virtual) e no computador (WASD). |
| **Sempre subindo** | Algo melhora a cada 20 a 40 segundos: nível, arma nova, passiva, moeda para o Dojo. |
| **Partida curta, vontade de mais uma** | No máximo 10 minutos. Perder ainda rende moedas para melhorias permanentes. |
| **Cultura japonesa original** | Folclore, cidades e nomes japoneses reais. Nenhum personagem, nome ou visual de anime ou jogo existente. |
| **Código que se explica** | HTML, CSS e JavaScript puro, sem framework, com dados separados da lógica. |

## 3. Loop de jogo

```
 Menu ──► Escolhe herói ──► Partida (até 10 min) ──► Resultado ──► Dojo (gasta moedas) ──┐
   ▲                          │                                                          │
   │                          ├─ derrota yokais ► orbes de espírito ► sobe de nível      │
   │                          │      └─ escolhe 1 de 3 melhorias                         │
   │                          └─ enche a barra Kizuna ► golpe especial                   │
   └──────────────────────────────────────────────────────────────────────────────────────┘
```

### Dentro da partida

1. Yokais surgem num anel logo fora da tela e andam até o herói.
2. As armas disparam sozinhas, cada uma com sua recarga.
3. Yokais derrotados soltam **orbes de espírito** (XP) e às vezes **moedas**.
4. Ao subir de nível, o jogo pausa e oferece **3 cartas**: arma nova, nível de arma ou passiva.
5. Cada abate enche a barra **Kizuna**. Cheia, o jogador solta o golpe especial do herói (Espaço ou botão na tela).
6. Aos 5:00 e aos 9:00 surge um **chefe**.
7. Sobreviver até 10:00 é vitória, com bônus de moedas e pontuação.

### Fora da partida

- **Dojo:** melhorias permanentes compradas com moedas (vida, dano, velocidade, alcance de coleta, sorte e regeneração).
- **Ranking:** melhores pontuações. Hoje local; no futuro, online e semanal.

## 4. Controles

| Ação | Computador | Celular |
| --- | --- | --- |
| Mover | WASD ou setas | Arrastar o dedo em qualquer ponto |
| Especial Kizuna | Espaço | Botão redondo no canto |
| Pausar | P ou Esc | Botão II |

## 5. Dificuldade

- O intervalo entre levas cai de 1,0 s para 0,16 s ao longo da partida.
- O tamanho da leva cresce 1 a cada 75 s.
- A vida dos yokais comuns cresce até 3,2x no minuto 10.
- Novos tipos entram por fases (ver [PERSONAGENS.md](PERSONAGENS.md)).
- Limite de 320 yokais vivos para manter 60 FPS no celular.

## 6. Pontuação

```
pontos = segundos sobrevividos × 10 + abates + nível × 50 + (vitória ? 2000 : 0)
```

O tempo pesa mais para premiar sobrevivência, não só farm de abates.

## 7. Direção de arte

- **Clima:** Neo-Tóquio à noite, neon rosa e dourado sobre roxo escuro, pétalas de sakura caindo.
- **Formas simples:** personagens são círculos com um kanji que representa cada um (忍 ninja, 侍 samurai, 鬼 oni). Fácil de ler mesmo com 300 inimigos na tela.
- **Cores com função:** cada yokai tem uma cor própria; dano em branco, moedas em dourado, cura em verde.
- **Feedback forte:** tremida de tela, faíscas, números de dano e anúncio em tela cheia para especiais e chefes.

Paleta base:

| Nome | Hex | Uso |
| --- | --- | --- |
| Noite | `#0d0a1a` | fundo |
| Sakura neon | `#ff4d8d` | Akari, botões principais |
| Ouro | `#ffb020` | Daichi, moedas |
| Violeta | `#7c5cff` | Yumi, XP |
| Ciano | `#5ad1ff` | Hitodama, orbes |

## 8. Fora do escopo (por enquanto)

- Multijogador em tempo real.
- Monetização de qualquer tipo.
- Contas de usuário (o ranking online vai usar só um apelido).
