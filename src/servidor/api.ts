import 'server-only';
import type { z } from 'zod';
import { chaveEstoque, foto, type Produto } from '@/lib/modelos';
import { digitos } from '@/lib/regras';
import type { ItemSacola } from '@/loja/sacola';
import { banco } from './banco';
import type { ItemFrete } from './frete';
import { limitar, type Loja } from './sessao';

export const resposta = (corpo: object, status = 200) => Response.json(corpo, { status, headers: { 'cache-control': 'no-store' } });
export async function corpoJson(r: Request): Promise<any> { try { const t = await r.text(); return t.length < 60_000 ? JSON.parse(t) : null; } catch { return null; } } // eslint-disable-line
export const ipDe = (r: Request) => (r.headers.get('x-forwarded-for') || '').split(',')[0].trim() || '0.0.0.0';
export const freio = (r: Request, acao: string, max: number, s: number) => limitar(acao, ipDe(r), max, s);
export const ehUuid = (v: unknown): v is string => typeof v === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(v);
export async function lojaAtiva(id: unknown) { if (!ehUuid(id)) return null; const { data } = await banco().from('lojas').select('*').eq('id', id).eq('status', 'ativa').maybeSingle(); return data as Loja | null; }
export const cepDe = (v: unknown) => { const c = digitos(String(v ?? '')); return c.length === 8 ? c : null; };

export function paraFrete(produtos: Produto[], itens: { produto_id: string; qtd: number }[]): ItemFrete[] {
  return itens.flatMap(i => { const p = produtos.find(x => x.id === i.produto_id); return p ? [{ preco: p.preco, peso: p.peso, comprimento: p.comprimento, largura: p.largura, altura: p.altura, qtd: i.qtd }] : []; });
}
/** Refaz a sacola com o preço e o estoque de agora. */
export function sacolaAtual(produtos: Produto[], itens: { produto_id: string; cor: string; tam: string; qtd: number }[]): ItemSacola[] {
  return itens.flatMap(i => {
    const p = produtos.find(x => x.id === i.produto_id), c = p?.cores.findIndex(x => x.nome === i.cor) ?? -1, max = p?.estoque[chaveEstoque(i.cor, i.tam)] || 0;
    return p && c >= 0 && max > 0 ? [{ produto_id: p.id, slug: p.slug, nome: p.nome, cor: i.cor, tam: i.tam, foto: foto(p, c), preco: p.preco, qtd: Math.min(i.qtd, max), max }] : [];
  });
}
export type Valida<T extends z.ZodType> = z.output<T>;
