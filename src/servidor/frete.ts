import 'server-only';
import { createHash } from 'node:crypto';
import { banco, certo } from './banco';
import { decifrar, unico } from './config';
import { cotar, type Pacote } from './superfrete';
import type { Loja } from './sessao';

export type OpcaoFrete = { id: string; tipo: 'superfrete' | 'proprio' | 'retirada'; nome: string; preco: number; custo: number; prazo: number; servico?: number; pacote?: Pacote };
export type ItemFrete = { preco: number; peso: number; comprimento: number; largura: number; altura: number; qtd: number };

// Faixas de CEP por estado (tabela dos Correios), pelos 3 primeiros números
const FAIXAS: [number, number, string][] = [[10, 199, 'SP'], [200, 289, 'RJ'], [290, 299, 'ES'], [300, 399, 'MG'], [400, 489, 'BA'], [490, 499, 'SE'], [500, 569, 'PE'], [570, 579, 'AL'], [580, 589, 'PB'], [590, 599, 'RN'], [600, 639, 'CE'], [640, 649, 'PI'], [650, 659, 'MA'], [660, 688, 'PA'], [689, 689, 'AP'], [690, 692, 'AM'], [693, 693, 'RR'], [694, 698, 'AM'], [699, 699, 'AC'], [700, 727, 'DF'], [728, 729, 'GO'], [730, 736, 'DF'], [737, 767, 'GO'], [768, 769, 'RO'], [770, 779, 'TO'], [780, 788, 'MT'], [789, 789, 'RO'], [790, 799, 'MS'], [800, 879, 'PR'], [880, 899, 'SC'], [900, 999, 'RS']];
export const ufDoCep = (cep: string) => { const n = +cep.slice(0, 3); return FAIXAS.find(([a, b]) => n >= a && n <= b)?.[2] || ''; };

export async function segredo(loja: string, qual: 'superfrete' | 'mercadopago') {
  const { data } = await banco().from('lojas_segredos').select(qual).eq('loja_id', loja).maybeSingle();
  return decifrar((data as Record<string, string> | null)?.[qual]);
}
const guardadas = unico('fretes', () => new Map<string, { t: number; v: Awaited<ReturnType<typeof cotar>> }>());

/** Opções de entrega para um CEP. O preço é sempre calculado aqui, nunca aceito da tela. */
export async function opcoesFrete(loja: Loja, cep: string, itens: ItemFrete[]): Promise<{ opcoes: OpcaoFrete[]; falhou: boolean }> {
  const subtotal = itens.reduce((a, i) => a + i.preco * i.qtd, 0), uf = ufDoCep(cep), op: OpcaoFrete[] = []; let falhou = false;
  const token = loja.recebimento.superfrete ? await segredo(loja.id, 'superfrete') : null;
  if (token && loja.frete.servicos.length) {
    const lista = itens.map(i => ({ quantity: i.qtd, height: i.altura, width: i.largura, length: i.comprimento, weight: i.peso / 1000 }));
    const { cep: de } = await certo(banco().from('lojistas').select('cep').eq('id', loja.lojista_id).single());
    const k = createHash('sha1').update(JSON.stringify([loja.id, de, cep, loja.frete.servicos, lista])).digest('hex'), g = guardadas.get(k);
    try {
      const c = g && Date.now() - g.t < 6e5 ? g.v : await cotar(token, de, cep, loja.frete.servicos, lista);
      if (guardadas.size > 3000) guardadas.clear(); guardadas.set(k, { t: g?.v === c ? g.t : Date.now(), v: c });
      op.push(...c.map(s => ({ id: `sf-${s.servico}`, tipo: 'superfrete' as const, nome: s.nome, preco: s.preco, custo: s.preco, prazo: s.prazo, servico: s.servico, pacote: s.pacote })));
    } catch (e) { falhou = true; console.error('Cálculo de frete falhou:', (e as Error).message); }
  }
  loja.frete.proprios.forEach((f, i) => { if (!f.ufs.length || f.ufs.includes(uf)) op.push({ id: `p-${i}`, tipo: 'proprio', nome: f.nome, preco: f.preco, custo: f.preco, prazo: f.prazo }); });
  op.sort((a, b) => a.preco - b.preco || a.prazo - b.prazo);
  if (op[0] && loja.regras.gratis && subtotal >= loja.regras.gratis) op[0].preco = 0; // vale para a opção mais barata
  if (loja.frete.retirada) op.push({ id: 'retirada', tipo: 'retirada', nome: 'Retirar com a loja', preco: 0, custo: 0, prazo: 0 });
  return { opcoes: op, falhou };
}
