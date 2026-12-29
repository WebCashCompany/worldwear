// De onde vêm as cores da Capa viva: escolha do lojista, cores da loja ou combinação automática com a peça.
import { MODELOS, foto, type ConfigLoja, type Cor, type Produto, type Recorte, type Secao } from '@/lib/modelos';
import { sobre } from '@/lib/regras';
import { tinta, tonsDe, type Tons } from '@/lib/tons';
import type { CSSProperties } from 'react';

export type PecaViva = { id: string; nome: string; preco?: number; antigo?: number | null; href?: string; foto: string; recorte?: { src: string; r: number; pe: boolean } | null; campo: string; letra: string; tinta: string };
export const tonsCss = (p: Pick<PecaViva, 'campo' | 'letra' | 'tinta'>) => ({ '--campo': p.campo, '--letra': p.letra, '--tinta': p.tinta }) as CSSProperties;

export const capaViva = (c: Pick<ConfigLoja, 'secoes'>) => c.secoes.find(s => s.tipo === 'capa' && s.variante === 'viva');
/** A loja usa o recorte em algum lugar? */
export const usaRecorte = (c: Pick<ConfigLoja, 'secoes'>) => c.secoes.some(s => s.variante === 'viva' || s.estilo === 'viva');
/** Recorte que vale: o da foto que ainda está na peça. */
export const recorteDe = (c?: Pick<Cor, 'fotos' | 'recorte'>): Recorte | null => (c?.recorte && c.fotos.includes(c.recorte.de) ? c.recorte : null);
export const corComRecorte = (p: Pick<Produto, 'cores'>) => p.cores.find(c => recorteDe(c)) || p.cores[0];

export function tonsPeca(config: ConfigLoja, p: Pick<Produto, 'id' | 'cores'>, cor: Pick<Cor, 'hex' | 'fotos' | 'recorte'> = corComRecorte(p), usados?: string[]): Tons & { tinta: string } {
  const s = capaViva(config), daLoja = config.cor || (MODELOS[config.modelo] || MODELOS.essencial).cor, t = s?.cores === 'loja' ? { campo: daLoja, letra: sobre(daLoja) } : s?.tons?.[p.id] || tonsDe(recorteDe(cor)?.tom || cor?.hex || '#808080', p.id, usados);
  return { ...t, tinta: tinta(t.campo) };
}
/** Peças da capa: as escolhidas ou, sem escolha, as mais novas com recorte bom primeiro. */
export function pecasDaCapa(s: Secao, config: ConfigLoja, produtos: Produto[]) {
  const l = (s.lista || []).map(id => produtos.find(p => p.id === id)).filter((p): p is Produto => !!p); if (l.length) return l.slice(0, 8);
  const nota = (p: Produto) => { const r = recorteDe(corComRecorte(p)); return r ? (r.corta ? 1 : 0) : 2; }; return produtos.map((p, i) => [nota(p) * 1e4 + i, p] as const).sort((a, b) => a[0] - b[0]).slice(0, 6).map(x => x[1]);
}
export function montarPecas(s: Secao, config: ConfigLoja, produtos: Produto[], base: string): PecaViva[] {
  let antes: string[] = []; return pecasDaCapa(s, config, produtos).map(p => {
    const c = corComRecorte(p), r = recorteDe(c), t = tonsPeca(config, p, c, antes); antes = [...antes, t.campo].slice(-3);
    return { id: p.id, nome: p.nome, preco: p.preco, antigo: p.preco_antigo, href: `${base}/produto/${p.slug}`, foto: c?.fotos[0] || foto(p), recorte: r && { src: r.src, r: r.r, pe: r.pe }, ...t };
  });
}
