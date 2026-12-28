import { z } from 'zod';
import { cepDe, corpoJson, freio, lojaAtiva, paraFrete, resposta } from '@/servidor/api';
import { buscarCep } from '@/servidor/externos';
import { opcoesFrete } from '@/servidor/frete';
import { produtosDaLoja } from '@/servidor/loja';

const esquema = z.array(z.object({ produto_id: z.uuid(), qtd: z.number().int().min(1).max(99) })).min(1).max(50);
export async function POST(req: Request) {
  const c = await corpoJson(req), cep = cepDe(c?.cep), itens = esquema.safeParse(c?.itens); if (!cep || !itens.success) return resposta({ erro: 'Confira o CEP.' }, 400);
  if (!(await freio(req, 'frete', 40, 300))) return resposta({ erro: 'Muitas consultas seguidas. Espere um minuto e tente de novo.' }, 429);
  const loja = await lojaAtiva(c.loja); if (!loja) return resposta({ erro: 'Loja fora do ar.' }, 404);
  const [produtos, endereco] = await Promise.all([produtosDaLoja(loja.id, true), c.endereco ? buscarCep(cep) : null]), l = paraFrete(produtos, itens.data);
  if (!l.length) return resposta({ erro: 'Esta peça saiu da loja.' }, 404);
  const { opcoes, falhou } = await opcoesFrete(loja, cep, l);
  if (!opcoes.length && falhou) return resposta({ erro: 'O cálculo de frete está fora do ar. Tente de novo em instantes.' }, 503);
  return resposta({ opcoes: opcoes.map(({ id, nome, preco, prazo, tipo }) => ({ id, nome, preco, prazo, tipo })), endereco });
}
