// Novidades dentro do jogo: um resumo curto de cada atualização, do mais novo para o mais antigo.
// As notas completas (com os números de balanceamento) ficam no PATCH_NOTES.md do GitHub.
//
// Atualização nova? Coloque uma entrada no topo com `id` na forma AAAA-MM-DD. Quem ainda não viu
// essa data ganha um ponto no botão Novidades do menu.

export const NEWS_URL = 'https://github.com/Kaiomeireles/kizuna-rush/blob/main/PATCH_NOTES.md';

export const NEWS = [
  {
    id: '2026-12-31',
    title: 'Avisos no modo daltonismo',
    items: [
      'Com Cores: daltonismo, a linha do Tengu e da Rokurokubi, a borda de vida baixa e o clarão de golpe ficam laranja.',
      'Feliz ano novo! O balanço do primeiro mês está na retrospectiva, no GitHub do jogo.',
    ],
  },
  {
    id: '2026-12-30',
    title: 'Rokurokubi em Kyoto',
    items: [
      'Yokai novo a partir de 4:40 em Kyoto: para, mostra uma linha de aviso e estica o pescoço em linha reta.',
      'Saia de lado da linha tracejada e o golpe passa reto.',
    ],
  },
  {
    id: '2026-12-29',
    title: 'Cores de aura',
    items: [
      'No Dojo, escolha a cor do anel embaixo do herói. Cada faixa nova abre uma cor, até o carmim da Faixa Preta.',
      'Na partida de desafio, um selo no HUD e as regras da semana na pausa.',
    ],
  },
  {
    id: '2026-12-28',
    title: 'Desafio da semana',
    items: [
      'Cartão novo embaixo dos mapas: uma partida em Asakusa com uma regra que troca toda segunda.',
      'Seis regras, como Lâmina de Vidro (metade da vida, mais dano) e Jejum do Templo (sem cura).',
      'A primeira vitória de cada semana paga +200 moedas.',
    ],
  },
  {
    id: '2026-12-27',
    title: 'Novidades dentro do jogo',
    items: ['Esta página: o que mudou em cada atualização, sem sair do jogo.'],
  },
  {
    id: '2026-12-26',
    title: 'Chefe de Asakusa mais justo',
    items: [
      'O último Gashadokuro de Asakusa (9:10) tem menos vida: 1,2x em vez de 1,4x.',
      'Herói e yokais achatam e inclinam por um instante quando apanham.',
      'As abas da Enciclopédia e do Ranking trocam com as setas do teclado.',
    ],
  },
  {
    id: '2026-12-25',
    title: 'Celular em pé',
    items: ['Com o celular em pé, a câmera se afasta para mostrar mais da arena dos lados.'],
  },
  {
    id: '2026-12-24',
    title: 'Jorōgumo chega a Kyoto',
    items: [
      'Chefe nova em Kyoto: a aranha joga teias que deixam o herói lento e uma rede que prende.',
      'Se o aparelho não aguenta o ritmo, o jogo baixa a qualidade sozinho e sobe de novo quando sobra folga.',
    ],
  },
  {
    id: '2026-12-23',
    title: 'Corredores dos torii',
    items: [
      'Em Kyoto, entre as pernas dos torii, o herói corre mais rápido e os yokais andam mais devagar.',
      'Botão Cores no menu, com uma paleta para daltonismo.',
      'Abates e críticos empurram as pétalas que caem pela tela.',
    ],
  },
  {
    id: '2026-12-22',
    title: 'Ficha do herói e jogo sem internet',
    items: [
      'Aba Heróis na Enciclopédia, com a história e os números de cada herói.',
      'Depois da primeira visita, o jogo abre mesmo sem internet.',
    ],
  },
  {
    id: '2026-12-21',
    title: 'Conquistas',
    items: ['20 conquistas permanentes que pagam moedas, com aviso no alto da tela na hora em que saem.'],
  },
  {
    id: '2026-12-20',
    title: 'Missões e Corrente de Ryūjin',
    items: [
      'Três missões por dia, iguais para todos, que renovam à meia-noite.',
      'Passiva nova, a Armadura de Bambu, e a evolução da Kusarigama: a Corrente de Ryūjin.',
    ],
  },
  {
    id: '2026-12-15',
    title: 'Tengu: trajes, emotes e ranking do mundo',
    items: ['33 trajes no Guarda-roupa e quatro emotes (Z X C V).', 'Ranking do mundo todo, separado por mapa e por Ameaça.'],
  },
];

/** Quantas atualizações saíram depois da última que a pessoa abriu. */
export function unseenNews(save, news = NEWS) {
  const seen = save.newsSeen ?? '';
  return news.filter((entry) => entry.id > seen).length;
}

/** Marca tudo como visto (guarda a data da mais nova). */
export function markNewsSeen(save, news = NEWS) {
  if (news.length) save.newsSeen = news[0].id;
}

/** "26 de dezembro de 2026" a partir de "2026-12-26", sem depender do fuso do aparelho. */
export function newsDate(id) {
  const [year, month, day] = id.split('-').map(Number);
  const months = [
    'janeiro',
    'fevereiro',
    'março',
    'abril',
    'maio',
    'junho',
    'julho',
    'agosto',
    'setembro',
    'outubro',
    'novembro',
    'dezembro',
  ];
  return `${day} de ${months[month - 1]} de ${year}`;
}
