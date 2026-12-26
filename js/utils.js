// Funções matemáticas pequenas usadas em todo o jogo.

export const TAU = Math.PI * 2;

export const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

/** Interpola de a até b conforme t (0 a 1). */
export const lerp = (a, b, t) => a + (b - a) * clamp(t, 0, 1);

export const rand = (min, max) => min + Math.random() * (max - min);

export const randInt = (min, max) => Math.floor(rand(min, max + 1));

export const pick = (list) => list[Math.floor(Math.random() * list.length)];

/** Distância ao quadrado: evita Math.sqrt nas checagens de colisão. */
export const dist2 = (a, b) => {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return dx * dx + dy * dy;
};

export const angleTo = (from, to) => Math.atan2(to.y - from.y, to.x - from.x);

/** Diferença entre dois ângulos no intervalo [-PI, PI]. */
export const angleDiff = (a, b) => {
  let d = (a - b) % TAU;
  if (d > Math.PI) d -= TAU;
  if (d < -Math.PI) d += TAU;
  return d;
};

/** Tempo jogado no total: "42 min" ou "3h 05min". */
export const formatPlayTime = (seconds) => {
  const minutes = Math.floor(Math.max(0, seconds) / 60);
  if (minutes < 60) return `${minutes} min`;
  return `${Math.floor(minutes / 60)}h ${String(minutes % 60).padStart(2, '0')}min`;
};

export const formatTime = (seconds) => {
  const s = Math.max(0, Math.floor(seconds));
  const mm = String(Math.floor(s / 60)).padStart(2, '0');
  const ss = String(s % 60).padStart(2, '0');
  return `${mm}:${ss}`;
};

/** Embaralha uma cópia da lista (Fisher-Yates). */
export const shuffle = (list) => {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
};

/** Remove itens marcados como mortos sem criar um array novo. */
export const compact = (list) => {
  let write = 0;
  for (let read = 0; read < list.length; read++) {
    if (!list[read].dead) list[write++] = list[read];
  }
  list.length = write;
  return list;
};

/**
 * Modo retrato: numa tela estreita (celular em pé) a câmera se afasta para mostrar pelo menos
 * `minWidth` pontos de mundo na largura; sem isso, um yokai que nasce de lado chega em menos de 1 s.
 * Telas largas ficam com 1. O piso evita deixar tudo pequeno demais em aparelhos muito estreitos.
 */
export const VIEW = { minWidth: 640, minZoom: 0.55 };
export function viewZoom(width) {
  if (!(width > 0)) return 1;
  return Math.min(1, Math.max(VIEW.minZoom, width / VIEW.minWidth));
}

/** Quanto tempo o herói e um yokai ficam brancos (e com a pose de golpe) depois de apanhar. */
export const HURT_TIME = 0.15;
export const HIT_FLASH = 0.08;

/**
 * Pose de quem levou um golpe: achata e alarga o corpo por um instante e inclina um pouco,
 * voltando ao normal até `timer` chegar a 0. `timer` é o tempo que falta, `duration` o total.
 * `strength` 1 para o herói, menos para yokais (e menos ainda para chefes, que são grandes).
 */
export function hurtPose(timer, duration, strength = 1) {
  if (!(timer > 0) || !(duration > 0)) return null;
  const k = Math.min(1, timer / duration); // 1 no golpe, 0 no fim
  const s = Math.sin(k * Math.PI) * strength;
  return { scaleX: 1 + 0.18 * s, scaleY: 1 - 0.16 * s, tilt: 0.14 * s * (k > 0.5 ? 1 : -1) };
}

/**
 * Teclado numa fileira de abas: setas andam (dando a volta), Home e End vão para a primeira e a última.
 * Devolve o índice da próxima aba ou -1 se a tecla não mexe nas abas.
 */
export function nextTabIndex(current, count, key) {
  if (count <= 0) return -1;
  if (key === 'ArrowRight' || key === 'ArrowDown') return (current + 1) % count;
  if (key === 'ArrowLeft' || key === 'ArrowUp') return (current - 1 + count) % count;
  if (key === 'Home') return 0;
  if (key === 'End') return count - 1;
  return -1;
}
