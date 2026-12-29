// Capa viva: letras em vetor que incham e apertam, e a quebra do nome em linhas.
import LETRAS from './letras.json';
import { semAcento } from './regras';

type Letra = { c: string; l: number[]; p: number[][] };
const T = LETRAS as unknown as Record<string, Letra>, ESPACO: Letra = { c: '', l: [150, 230, 320], p: [[], [], []] };
/** Texto que a fonte sabe desenhar. O que ela não conhece perde o acento ou sai. */
export const paraLetras = (t: string) => [...t.toUpperCase()].map(c => (c === ' ' || T[c] ? c : T[semAcento(c).toUpperCase()] ? semAcento(c).toUpperCase() : '')).join('').replace(/\s+/g, ' ').trim();
const letra = (c: string) => (c === ' ' ? ESPACO : T[c]);
/** Valor entre as três larguras desenhadas: fina, normal e larga. */
const entre = (a: number[], g: number) => (g < 0.5 ? a[0] + (a[1] - a[0]) * g * 2 : a[1] + (a[2] - a[1]) * (g * 2 - 1));

export const TOPO = -675; // altura das maiúsculas, em unidades do desenho
/** Quanto acentos e cedilha passam da altura das maiúsculas. */
export const sobras = (linha: string) => { let y0 = TOPO, y1 = 0; for (const c of linha) for (let i = 1, p = letra(c).p[1]; i < p.length; i += 2) { if (p[i] < y0) y0 = p[i]; if (p[i] > y1) y1 = p[i]; } return { y0, y1 }; };
/** Largura total com o engorde de cada letra: 0 fina, 1 larga. */
export const larguraDe = (linha: string, g: number[]) => [...linha].reduce((s, c, i) => s + entre(letra(c).l, g[i]), 0);
/** Desenho da linha inteira em um caminho só, pronto para o SVG. */
export function caminho(linha: string, g: number[]) {
  let x = 0, d = '';
  [...linha].forEach((ch, n) => {
    const { c, l, p } = letra(ch), v = g[n], a = v < 0.5 ? p[0] : p[1], b = v < 0.5 ? p[1] : p[2], k = v < 0.5 ? v * 2 : v * 2 - 1; let i = 0;
    const pt = () => { const X = a[i] + (b[i] - a[i]) * k + x, Y = a[i + 1] + (b[i + 1] - a[i + 1]) * k; i += 2; return `${X.toFixed(1)} ${Y.toFixed(1)}`; };
    for (const op of c) d += op === 'Z' ? 'Z' : op === 'Q' ? `Q${pt()} ${pt()}` : op + pt();
    x += entre(l, v);
  });
  return d;
}
/** Distribui o engorde pedido (0 a 1 por letra) sem mudar a largura da linha. */
export function equilibrar(linha: string, pedido: number[], largura: number) {
  let a = -2, b = 2, g = pedido; for (let q = 0; q < 14; q++) { const m = (a + b) / 2; g = pedido.map(v => Math.min(1, Math.max(0, v + m))); if (larguraDe(linha, g) > largura) b = m; else a = m; } return g;
}
/** Quebra o nome em linhas parecidas. Prefere os espaços; só corta palavra quando ela é comprida demais. */
export function linhas(texto: string, porLinha: number, max = 4): string[] {
  const t = paraLetras(texto); if (!t) return [];
  const partes = t.split(' ').flatMap(p => { const n = p.length <= porLinha * (t.includes(' ') ? 2 : 1.3) ? 1 : Math.ceil(p.length / porLinha), k = Math.ceil(p.length / n); return Array.from({ length: n }, (_, i) => ({ t: p.slice(i * k, i * k + k), junta: i > 0 })); });
  const une = (a: typeof partes) => a.map((x, i) => (i && !x.junta ? ' ' : '') + x.t).join(''), alvo = Math.min(max, partes.length, Math.max(1, Math.ceil(t.length / porLinha))); let melhor = [t], nota = Infinity;
  const tenta = (i: number, l: string[]) => {
    if (l.length === alvo || i === partes.length) { if (i < partes.length) return; const n = l.map(x => x.length), v = Math.max(...n) * 2 + Math.max(...n) - Math.min(...n); if (v < nota) { nota = v; melhor = l; } return; }
    for (let j = i + 1; j <= partes.length; j++) tenta(j, [...l, une(partes.slice(i, j))]);
  };
  tenta(0, []); return melhor;
}
