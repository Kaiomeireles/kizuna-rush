// Vibração do aparelho em momentos de impacto. Só funciona onde o navegador
// oferece `navigator.vibrate` (Android, na maioria); no resto não faz nada.

/** Duração da vibração ao tomar dano, em milissegundos. */
export const HURT_BUZZ_MS = 35;
/** Intervalo mínimo entre duas vibrações de dano, para não virar um zumbido contínuo. */
export const HURT_COOLDOWN_MS = 250;

/**
 * Cria o controle de vibração.
 * @param {{ vibrate?: (pattern: number | number[]) => boolean }} [device] normalmente o `navigator`
 * @param {() => number} [now] relógio em milissegundos (trocável nos testes)
 */
export function createHaptics(device, now = () => Date.now()) {
  const canVibrate = typeof device?.vibrate === 'function';
  let lastHurt = -Infinity;

  return {
    supported: canVibrate,
    /** Toque curto ao tomar dano. Devolve true quando pediu a vibração ao aparelho. */
    hurt() {
      if (!canVibrate) return false;
      const t = now();
      if (t - lastHurt < HURT_COOLDOWN_MS) return false;
      lastHurt = t;
      try {
        device.vibrate(HURT_BUZZ_MS);
      } catch {
        return false; // alguns navegadores recusam vibrar sem toque recente na tela
      }
      return true;
    },
  };
}
