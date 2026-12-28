import { FONTES, MODELOS, type ConfigLoja } from '@/lib/modelos';
import { contraste, hex, rgb, sobre } from '@/lib/regras';
import type { CSSProperties } from 'react';

/** Cores da loja. No escuro, clareia a cor escolhida até dar para ler. */
export function paleta(l: Pick<ConfigLoja, 'modelo' | 'cor'>, escuro: boolean) {
  const m = MODELOS[l.modelo] || MODELOS.essencial, p = { ...m[escuro ? 'escuro' : 'claro'] };
  if (l.cor) {
    p.cor = l.cor;
    if (escuro && contraste(p.cor, p.fundo) < 3) { let c = rgb(p.cor); for (let i = 0; i < 12 && contraste(hex(c[0], c[1], c[2]), p.fundo) < 3.2; i++) c = c.map(v => v + (255 - v) * 0.14); p.cor = hex(c[0], c[1], c[2]); }
  }
  return { ...p, sobre: sobre(p.cor) };
}
/** Variáveis de estilo. O modo automático usa light-dark(), sem JavaScript e sem piscar. */
export function estiloLoja(l: ConfigLoja) {
  const c = paleta(l, false), e = paleta(l, true), f = FONTES[l.fonte] || FONTES.onest;
  const v = (k: keyof typeof c) => (l.tema === 'auto' ? `light-dark(${c[k]},${e[k]})` : l.tema === 'escuro' ? e[k] : c[k]);
  return { '--fundo': v('fundo'), '--sup': v('sup'), '--texto': v('texto'), '--cor': v('cor'), '--sobre': v('sobre'), '--r': `${l.canto}px`, '--tit': f.familia, '--tit-peso': f.estilo.fontWeight, '--tit-espaco': f.estilo.letterSpacing, '--tit-largura': f.estilo.fontStretch || '100%', colorScheme: l.tema === 'auto' ? 'light dark' : l.tema === 'escuro' ? 'dark' : 'light' } as CSSProperties;
}
export const lojaEscura = (l: Pick<ConfigLoja, 'tema'>) => l.tema === 'escuro' || (l.tema === 'auto' && typeof matchMedia !== 'undefined' && matchMedia('(prefers-color-scheme: dark)').matches);
