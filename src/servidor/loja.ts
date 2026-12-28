import 'server-only';
import { cache } from 'react';
import { headers } from 'next/headers';
import { notFound, permanentRedirect } from 'next/navigation';
import { chaveEstoque, type Produto } from '@/lib/modelos';
import type { CtxLoja, InfoRodape } from '@/loja/secoes';
import { banco, certo } from './banco';
import { config, urlLoja, unico } from './config';
import { documentoDe, enderecoDe } from './contrato';
import { comEnderecoPublico } from './imagens';
import type { Dominio, Lojista, Loja } from './sessao';

type LinhaProduto = Omit<Produto, 'estoque'> & { estoques: { cor: string; tam: string; qtd: number }[] };
export function paraProduto({ estoques, ...p }: LinhaProduto): Produto {
  const estoque: Record<string, number> = {};
  for (const c of p.cores) for (const t of p.tamanhos) estoque[chaveEstoque(c.nome, t)] = 0;
  for (const e of estoques) if (chaveEstoque(e.cor, e.tam) in estoque) estoque[chaveEstoque(e.cor, e.tam)] = e.qtd;
  return { ...p, estoque };
}
const COLUNAS = 'id,slug,nome,categoria,descricao,preco,preco_antigo,peso,comprimento,largura,altura,nome_cor,nome_tam,tamanhos,cores,peca3d,estampa3d,ativo,estoques(cor,tam,qtd)';
export async function produtosDaLoja(loja: string, soAtivos: boolean) {
  const l: Produto[] = [];
  for (let de = 0; de < 5000; de += 1000) {
    let q = banco().from('produtos').select(COLUNAS).eq('loja_id', loja).order('criado_em', { ascending: false }).order('id').range(de, de + 999);
    if (soAtivos) q = q.eq('ativo', true);
    const p = await certo(q) as unknown as LinhaProduto[]; l.push(...p.map(paraProduto)); if (p.length < 1000) break;
  }
  return l;
}
// Catálogo guardado por poucos segundos. Quem garante estoque e preço é o banco, na hora da compra.
const guardados = unico('catalogos', () => new Map<string, { t: number; v: Promise<Produto[]> }>());
export const esquecerCatalogo = (loja: string) => guardados.delete(loja);
function catalogo(loja: string) {
  const g = guardados.get(loja); if (g && Date.now() - g.t < 15_000) return g.v;
  if (guardados.size > 300) guardados.clear();
  const v = produtosDaLoja(loja, true); v.catch(() => guardados.delete(loja)); guardados.set(loja, { t: Date.now(), v }); return v;
}

/** Acha a loja pelo nome no endereço ou pelo domínio próprio. */
export const acharLoja = cache(async (chave: string) => {
  const b = banco(), campos = '*, lojistas(nome,tipo,cpf,cnpj,razao,cep,rua,numero,complemento,bairro,cidade,uf,email), dominios(nome,status)';
  let id: string | undefined;
  if (chave.includes('.')) { const { data } = await b.from('dominios').select('loja_id').eq('nome', chave).eq('status', 'ativo').maybeSingle(); if (!data) return null; id = data.loja_id; }
  const q = b.from('lojas').select(campos), { data, error } = await (id ? q.eq('id', id) : q.eq('slug', chave)).maybeSingle();
  if (error) throw new Error(error.message);
  return data as unknown as (Loja & { lojistas: Lojista; dominios: Dominio | null }) | null;
});
export const podeVender = (l: Loja) => !!(l.recebimento.mercadopago || l.recebimento.pix_chave);

/** Monta o que as páginas da loja usam. Devolve null se o endereço não é de nenhuma loja publicada. */
export const dadosLoja = cache(async (chave: string) => {
  const l = await acharLoja(decodeURIComponent(chave)); if (!l || !l.publicado || ['cadastro', 'aguardando', 'cancelada'].includes(l.status)) return null;
  const c = await config(), d = l.lojistas, base = (await headers()).get('x-cw-base') ?? `/loja/${l.slug}`;
  const ctx: CtxLoja = comEnderecoPublico({ id: l.id, config: l.publicado, produtos: l.status === 'ativa' ? await catalogo(l.id) : [], regras: l.regras, base, modo: 'real' as const, cartao: !!l.recebimento.mercadopago }, c);
  const info: InfoRodape = { titular: (d.tipo === 'cnpj' && d.razao) || d.nome, documento: documentoDe(d), endereco: enderecoDe(d), email: l.contato.email || d.email, whatsapp: l.contato.whatsapp, instagram: l.contato.instagram };
  return { loja: l, ctx, info, vende: podeVender(l), url: urlLoja(l.slug, l.dominios) };
});
/** Para as páginas: loja inexistente ou fora do ar responde "não encontrada", e o domínio próprio vira o endereço principal. */
export async function abrirLoja(chave: string) {
  const d = await dadosLoja(chave); if (!d || d.loja.status !== 'ativa') notFound();
  if (!chave.includes('.') && !d.ctx.base && d.loja.dominios?.status === 'ativo') permanentRedirect(d.url + ((await headers()).get('x-cw-caminho') || '/'));
  return d;
}
