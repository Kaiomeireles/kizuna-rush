// Filtro de apelidos e mensagens: o ranking e o chat são públicos, então palavrões ficam de fora.
// Não é perfeito (nenhum filtro é), mas pega as formas comuns: letras trocadas por números, acentos e espaços.

// Termos escritos sem acento e em minúsculas. A lista é curta de propósito: melhor poucos falsos positivos.
const BLOQUEADOS = [
  'porra',
  'caralho',
  'cacete',
  'merda',
  'bosta',
  'puta',
  'puto',
  'viado',
  'buceta',
  'piroca',
  'punheta',
  'foder',
  'fodase',
  'foda-se',
  'cuzao',
  'arrombado',
  'otario',
  'babaca',
  'vagabundo',
  'desgraca',
  'fuck',
  'shit',
  'bitch',
  'asshole',
  'dick',
  'cunt',
  'nigger',
  'faggot',
  'retard',
  'nazi',
  'hitler',
];

const LEET = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', '@': 'a', $: 's', '!': 'i' };

/** Minúsculas, sem acento, letras trocadas por números desfeitas e sem espaços ou pontos no meio. */
export function normalizar(texto) {
  return String(texto ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[0134579@$!]/g, (c) => LEET[c] ?? c)
    .replace(/[^a-z]/g, '')
    .replace(/(.)\1{2,}/g, '$1$1'); // "puuuuta" vira "puuta"
}

const colapsar = (t) => t.replace(/(.)\1+/g, '$1'); // "caralhooo" -> "caralho"

/** Pedaços do texto já normalizados; letras soltas seguidas ("p u t a") viram um pedaço só. */
function pedacos(texto) {
  const base = String(texto ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[0134579@$!]/g, (c) => LEET[c] ?? c);
  const brutos = base.split(/[^a-z]+/).filter(Boolean);
  const saida = [];
  let soltas = '';
  for (const parte of [...brutos, '']) {
    if (parte.length === 1) {
      soltas += parte;
      continue;
    }
    if (soltas.length > 1) saida.push(soltas);
    soltas = '';
    if (parte) saida.push(parte);
  }
  return saida;
}

/**
 * True se o texto tem algum termo bloqueado, mesmo disfarçado.
 * Termos longos valem em qualquer parte do texto; os curtos (até 5 letras) só como palavra inteira,
 * para "computador" não ser barrado por conter "puta".
 */
export function temPalavrao(texto) {
  const partes = pedacos(texto).map(colapsar);
  const junto = colapsar(normalizar(texto));
  return BLOQUEADOS.some((termo) => {
    const t = colapsar(normalizar(termo));
    if (t.length >= 6) return junto.includes(t);
    return partes.some((p) => p === t || p === `${t}s`);
  });
}

/** Apelido pronto para o ranking: sem palavrão, sem espaços sobrando, no máximo 16 letras. */
export function apelidoLimpo(nome) {
  const nomeCurto = String(nome ?? '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 16);
  if (!nomeCurto || temPalavrao(nomeCurto)) return 'Anônimo';
  return nomeCurto;
}
