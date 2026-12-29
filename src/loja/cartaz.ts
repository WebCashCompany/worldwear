import 'server-only';
import type { ConfigLoja, Produto } from '@/lib/modelos';
import { caminho, equilibrar, larguraDe, linhas, sobras } from '@/lib/viva';
import type { CartazProduto } from './produto';
import { recorteDe, tonsPeca, usaRecorte } from './tons';

/** Cartaz da página do produto. Só existe em loja que usa recorte e para cores já recortadas. */
export function cartazDe(config: ConfigLoja, p: Produto): CartazProduto | undefined {
  if (!usaRecorte(config) || !p.cores.some(c => recorteDe(c))) return undefined;
  return { linhas: linhas(p.nome, 8, 4).map(l => { const base = Array.from({ length: l.length }, (_, i) => 0.25 + 0.2 * Math.cos((i / Math.max(1, l.length - 1)) * Math.PI * 2)), g = equilibrar(l, base, larguraDe(l, Array(l.length).fill(0.3))), { y0, y1 } = sobras(l); return { d: caminho(l, g), vb: `0 ${y0} ${larguraDe(l, g).toFixed(1)} ${y1 - y0}` }; }),
    cores: p.cores.map(c => { const r = recorteDe(c); return r ? { ...tonsPeca(config, p, c), recorte: r } : null; }) };
}
