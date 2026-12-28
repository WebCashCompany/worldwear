import { erros, esquemaCompra } from '@/lib/esquemas';
import { pixCopiaECola } from '@/lib/pix';
import { corpoJson, freio, lojaAtiva, paraFrete, resposta, sacolaAtual } from '@/servidor/api';
import { banco } from '@/servidor/banco';
import { Aviso, config } from '@/servidor/config';
import { ufDoCep } from '@/servidor/frete';
import { opcoesFrete, segredo } from '@/servidor/frete';
import { comEnderecoPublico } from '@/servidor/imagens';
import { esquecerCatalogo, produtosDaLoja } from '@/servidor/loja';
import { criarCheckout, criarPix } from '@/servidor/mercadopago';
import { avisar, lojaDoPedido, type Pedido } from '@/servidor/pedidos';

const PRAZO = { pix: 60, cartao: 180, pix_chave: 48 * 60 }; // minutos
export async function POST(req: Request) {
  const c = await corpoJson(req), v = esquemaCompra.safeParse(c); if (!v.success) return resposta({ erro: 'Confira os campos marcados.', campos: erros(v.error) }, 400);
  if (!(await freio(req, 'pedido', 12, 900))) return resposta({ erro: 'Muitos pedidos seguidos. Espere alguns minutos.' }, 429);
  const d = v.data, loja = await lojaAtiva(d.loja); if (!loja) return resposta({ erro: 'A loja está fora do ar.' }, 404);
  const r = loja.recebimento, pode = d.pagamento === 'pix_chave' ? !!r.pix_chave && !r.mercadopago : !!r.mercadopago; if (!pode) return resposta({ erro: 'Esta forma de pagamento não está disponível. Atualize a página.' }, 409);
  const produtos = await produtosDaLoja(loja.id, true), cep = d.endereco?.cep || '';
  const { opcoes } = await opcoesFrete(loja, cep, paraFrete(produtos, d.itens)), envio = opcoes.find(o => o.id === d.envio); if (!envio) return resposta({ erro: 'A entrega escolhida mudou. Escolha de novo.' }, 409);
  const endereco = d.endereco || { cep: String(c.cep || '').replace(/\D/g, '').slice(0, 8), rua: 'Retirada com a loja', numero: '', complemento: '', bairro: '', cidade: 'Retirada', uf: ufDoCep(cep) };
  const expira = new Date(Date.now() + PRAZO[d.pagamento] * 6e4);

  const { data, error } = await banco().rpc('criar_pedido', { p_loja: loja.id, p_itens: d.itens, p_cliente: d.cliente, p_endereco: endereco, p_envio: { nome: envio.nome, tipo: envio.tipo, servico: envio.servico, prazo: envio.prazo, custo: envio.custo, pacote: envio.pacote }, p_frete: envio.preco, p_pagamento: d.pagamento, p_expira: expira.toISOString() });
  if (error) {
    const m = error.message, itens = comEnderecoPublico(sacolaAtual(produtos, d.itens), await config());
    if (m.startsWith('ESTOQUE|')) { const [, nome, cor, tam, resta] = m.split('|'); return resposta({ erro: +resta ? `Só ${+resta > 1 ? `restam ${resta}` : 'resta 1'} de ${nome} (${cor}, ${tam}). Ajuste a sacola.` : `${nome} (${cor}, ${tam}) acabou de esgotar.`, itens }, 409); }
    if (m === 'INDISPONIVEL') return resposta({ erro: 'Uma das peças saiu da loja. Atualizamos a sua sacola.', itens }, 409);
    console.error('Pedido não criado:', m); return resposta({ erro: 'Não foi possível fechar o pedido. Tente de novo.' }, 500);
  }
  const p = data as Pedido, { url } = await lojaDoPedido(loja.id); esquecerCatalogo(loja.id);
  try {
    let pagar: string | undefined;
    if (d.pagamento === 'pix_chave') await banco().from('pedidos').update({ pix_copia: pixCopiaECola({ chave: r.pix_chave!, nome: r.pix_nome || loja.nome, cidade: r.pix_cidade || 'BRASIL', valor: p.total, id: `PED${p.numero}` }) }).eq('id', p.id);
    else {
      const token = await segredo(loja.id, 'mercadopago'); if (!token) throw new Aviso('O pagamento desta loja precisa ser ligado de novo. Avise a loja.');
      const m = { id: p.id, loja_id: loja.id, numero: p.numero, total: p.total, cliente: p.cliente, loja: loja.nome, expira, url: `${url}/pedido/${p.token}` };
      if (d.pagamento === 'pix') { const x = await criarPix(token, m); await banco().from('pedidos').update({ mp_id: x.id, pix_copia: x.copia }).eq('id', p.id); }
      else { const x = await criarCheckout(token, m); pagar = x.link; await banco().from('pedidos').update({ mp_link: x.link }).eq('id', p.id); }
    }
    avisar(p).catch(e => console.error(e));
    return resposta({ pedido: p.token, pagar });
  } catch (e) {
    await banco().rpc('mudar_pedido', { p_id: p.id, p_status: 'cancelado' }); esquecerCatalogo(loja.id); // devolve o estoque
    if (!(e instanceof Aviso)) console.error(e);
    return resposta({ erro: e instanceof Aviso ? e.message : 'O pagamento não respondeu. Nada foi cobrado. Tente de novo.' }, 502);
  }
}
