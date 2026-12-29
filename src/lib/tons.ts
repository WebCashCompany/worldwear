// Combinações de cor da Capa viva: o fundo que faz a peça saltar e a letra gigante por cima dele.
import { contraste, hex, rgb } from './regras';

export type Tons = { campo: string; letra: string };
/** Pares escolhidos à mão: fundo e letra gigante. */
export const PARES: [string, Tons][] = [
  ['Vermelho e branco', { campo: '#d90f2b', letra: '#ffffff' }], ['Céu e sol', { campo: '#7cc6fb', letra: '#ffcb1f' }], ['Laranja e areia', { campo: '#ff6a3a', letra: '#ffe3d3' }], ['Verde e rosa', { campo: '#08b886', letra: '#ffa5cb' }],
  ['Azul e pêssego', { campo: '#2036ff', letra: '#ffb877' }], ['Rosa e vermelho', { campo: '#ff9fc5', letra: '#dd0a35' }], ['Amarelo e azul', { campo: '#ffcf26', letra: '#2440e8' }], ['Lilás e roxo', { campo: '#bfa8ff', letra: '#5316b8' }],
  ['Vinho e rosa', { campo: '#5b0a24', letra: '#ff9dbf' }], ['Mata e limão', { campo: '#0d5140', letra: '#f2ea6b' }], ['Petróleo e coral', { campo: '#0a4f66', letra: '#ff7d63' }], ['Gelo e preto', { campo: '#ecebee', letra: '#17151a' }], ['Preto e branco', { campo: '#17151a', letra: '#ffffff' }], ['Creme e verde', { campo: '#fff0c2', letra: '#08996f' }],
];
/** Cor dos textos pequenos sobre o fundo: branco ou um tom bem escuro do próprio fundo, o que der para ler melhor. */
export function tinta(campo: string) { const [r, g, b] = rgb(campo), e = hex(r * 0.13, g * 0.13, b * 0.13); return contraste('#ffffff', campo) >= 4.5 ? '#ffffff' : contraste(e, campo) >= contraste('#ffffff', campo) ? e : '#ffffff'; }
const lab = (h: string) => { const [r, g, b] = rgb(h).map(v => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }), f = (l: number, m: number, s: number) => Math.cbrt(l * r + m * g + s * b), L = f(0.4122, 0.5363, 0.0515), M = f(0.2119, 0.6807, 0.1074), S = f(0.0883, 0.2817, 0.63); return [0.2105 * L + 0.7936 * M - 0.0041 * S, 1.978 * L - 2.4286 * M + 0.4506 * S, 0.0259 * L + 0.7828 * M - 0.8087 * S]; };
const longe = (a: string, b: string) => { const x = lab(a), y = lab(b); return Math.hypot((x[0] - y[0]) * 0.9, (x[1] - y[1]) * 1.6, (x[2] - y[2]) * 1.6); };
/** Fundo que faz a peça saltar. A mesma peça recebe sempre a mesma cor; `usados` evita repetir na sequência. */
export function tonsDe(tom: string, semente: string, usados: string[] = []): Tons {
  const l = PARES.map(p => p[1]).filter(p => longe(p.campo, tom) > 0.2 && contraste(p.campo, tom) > 1.35).sort((a, b) => longe(b.campo, tom) + longe(b.letra, tom) * 0.35 - longe(a.campo, tom) - longe(a.letra, tom) * 0.35).slice(0, 8), n = l.length || 1;
  let h = 2166136261; for (const c of semente) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; h = (h ^ (h >>> 15)) >>> 0; for (let i = 0; i < n; i++) { const p = l[(h + i) % n]; if (p && !usados.includes(p.campo)) return p; }
  return l[h % n] || PARES[0][1];
}
