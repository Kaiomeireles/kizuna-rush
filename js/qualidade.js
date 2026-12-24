// Ajuste automático de qualidade: se o aparelho não aguenta 60 quadros, o jogo desenha menos
// (resolução e partículas de fundo) até ficar leve. Quando sobra folga por um tempo, volta a subir.
// Não mexe em nada das regras: só no que é enfeite.

/** Níveis do mais bonito ao mais leve. `dpr` é o teto de pixels por ponto; `particles` é a fração de pétalas, chuva e vagalumes. */
export const QUALITY_LEVELS = [
  { id: 'alta', dpr: 2, particles: 1 },
  { id: 'media', dpr: 1.5, particles: 0.6 },
  { id: 'baixa', dpr: 1, particles: 0.3 },
];

export const QUALITY_RULES = {
  slowFrame: 1 / 50, // média acima de 20 ms por quadro conta como pesado
  fastFrame: 1 / 58, // média abaixo de ~17 ms conta como folgado
  downAfter: 2, // segundos pesados seguidos para baixar um nível
  upAfter: 10, // segundos folgados seguidos para tentar subir
  smoothing: 0.08, // peso de cada quadro novo na média
  ignoreAbove: 0.25, // quadros maiores que isso são aba em segundo plano ou travada, não peso do jogo
};

export class QualityGovernor {
  constructor(level = 0) {
    this.level = level;
    this.average = 1 / 60;
    this.slowFor = 0;
    this.fastFor = 0;
    this.drops = QUALITY_LEVELS.map(() => 0); // quantas vezes cada nível já pesou nesta sessão
  }

  get current() {
    return QUALITY_LEVELS[this.level];
  }

  /**
   * Conta um quadro de `seconds`. Devolve o nível novo quando ele muda, ou null.
   * Depois de mudar, a contagem recomeça: cada degrau precisa provar de novo.
   */
  sample(seconds) {
    if (!(seconds > 0) || seconds > QUALITY_RULES.ignoreAbove) return null;
    this.average += (seconds - this.average) * QUALITY_RULES.smoothing;
    if (this.average > QUALITY_RULES.slowFrame) {
      this.slowFor += seconds;
      this.fastFor = 0;
    } else if (this.average < QUALITY_RULES.fastFrame) {
      this.fastFor += seconds;
      this.slowFor = 0;
    } else {
      this.slowFor = 0;
      this.fastFor = 0;
    }
    if (this.slowFor >= QUALITY_RULES.downAfter && this.level < QUALITY_LEVELS.length - 1) return this.change(this.level + 1);
    if (this.fastFor >= this.upWait() && this.level > 0) return this.change(this.level - 1);
    return null;
  }

  /** Um nível que já pesou espera o dobro a cada vez antes de voltar (até 2 minutos): evita ficar subindo e descendo. */
  upWait() {
    return Math.min(120, QUALITY_RULES.upAfter * 2 ** Math.max(0, this.drops[this.level - 1] - 1));
  }

  change(level) {
    if (level > this.level) this.drops[this.level]++;
    this.level = level;
    this.slowFor = 0;
    this.fastFor = 0;
    this.average = 1 / 60;
    return this.current;
  }
}
