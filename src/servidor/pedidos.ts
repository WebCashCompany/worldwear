import 'server-only';
import { banco, certo } from './banco';
import { urlLoja, unico } from './config';
import { esquecerCatalogo } from './loja';
import { enviarEmail, h } from './email';
import { segredo } from './frete';
import { aprovadoMP, pagamentoMP, type PagamentoMP } from './mercadopago';
import { real, type StatusPedido } from '@/lib/regras';
import type { Dominio, Loja } from './sessao';

export type ItemPedido = { produto_id: string; nome: string; cor: string; tam: string; qtd: number; preco: number; foto: string | null };
export type Pedido = {
  id: string; loja_id: string; numero: number; token: string; status: StatusPedido;
  cliente: { nome: string; email: string; telefone: string; cpf: string }; endereco: { cep: string; rua: string; numero: string; complemento: string; bairro: string; cidade: string; uf: string };
  itens: ItemPedido[]; subtotal: number; desconto: number; frete: number; total: number;
  envio: { nome: string; tipo: 'superfrete' | 'proprio' | 'retirada'; servico?: number; prazo: number; custo: number; pacote?: { height: number; width: number; length: number; weight: number } };
  pagamento: 'pix' | 'cartao' | 'pix_chave'; mp_id: string | null; mp_link: string | null; pix_copia: string | null; expira_em: string | null;
  etiqueta_id: string | null; etiqueta_url: string | null; rastreio: string | null; aviso: string | null;
  criado_em: string; pago_em: string | null; enviado_em: string | null; entregue_em: string | null; cancelado_em: string | null;
};
export const FORMAS = { pix: 'Pix', cartao: 'Cartão', pix_chave: 'Pix, conferido pela loja' };
export const urlRastreio = (c: string) => (/^[A-Z]{2}\d{9}BR$/i.test(c) ? `https://rastreamento.correios.com.br/app/index.php?objetos=${c}` : `https://www.google.com/search?q=${encodeURIComponent('rastrear ' + c)}`);

export async function lojaDoPedido(id: string) {
  const [l, d] = await Promise.all([certo(banco().from('lojas').select('*, lojistas(email)').eq('id', id).single()), banco().from('dominios').select('nome,status').eq('loja_id', id).maybeSingle()]);
  const loja = l as unknown as Loja & { lojistas: { email: string } };
  return { loja, url: urlLoja(loja.slug, d.data as Dominio | null), emailLojista: loja.lojistas.email };
}

/** Muda a situação e avisa quem precisa saber. Devolve null quando nada mudou. */
export async function mudarPedido(id: string, status: StatusPedido) {
  const l = await certo(banco().rpc('mudar_pedido', { p_id: id, p_status: status })) as unknown as Pedido[];
  const p = l[0]; if (!p) return null;
  if (status === 'cancelado') esquecerCatalogo(p.loja_id); // o estoque voltou
  await avisar(p).catch(e => console.error('Aviso do pedido falhou:', e));
  return p;
}
export async function avisar(p: Pedido) {
  const { loja, url, emailLojista } = await lojaDoPedido(p.loja_id), marca = { marca: loja.nome, nomeRemetente: loja.nome, responder: loja.contato.email || emailLojista, cor: loja.publicado?.cor || '#3a0717' };
  const ver = { texto: 'Acompanhar pedido', url: `${url}/pedido/${p.token}` }, itens = p.itens.map(i => `${i.qtd} x ${h(i.nome)} (${h(i.cor)}, ${h(i.tam)})`).join('<br>'), nome = h(p.cliente.nome.split(' ')[0]);
  const para = (assunto: string, linhas: string[]) => enviarEmail({ para: p.cliente.email, assunto, linhas, botao: ver, ...marca });
  if (p.status === 'aguardando') await para(`Pedido ${p.numero} recebido`, [`Olá, ${nome}. Recebemos o seu pedido e estamos aguardando o pagamento de <b>${real(p.total)}</b>.`, itens]);
  if (p.status === 'pago') await Promise.all([
    para(`Pagamento confirmado, pedido ${p.numero}`, [`Olá, ${nome}. O pagamento caiu e a loja já vai preparar o seu pedido.`, itens]),
    enviarEmail({ para: emailLojista, assunto: `Venda nova: pedido ${p.numero}, ${real(p.total)}`, linhas: [`${h(p.cliente.nome)}, de ${h(p.endereco.cidade)}/${h(p.endereco.uf)}, pagou ${real(p.total)}.`, itens, ...(p.aviso ? [`<b>Atenção:</b> ${h(p.aviso)}`] : [])], botao: { texto: 'Abrir pedidos', url: `${process.env.ENDERECO || ''}/painel/pedidos/${p.numero}` } }),
  ]);
  if (p.status === 'enviado') await para(p.envio.tipo === 'retirada' ? `Pedido ${p.numero} pronto para retirar` : `Pedido ${p.numero} enviado`, [p.envio.tipo === 'retirada' ? `Olá, ${nome}. O seu pedido está pronto. Combine a retirada com a loja.` : `Olá, ${nome}. O seu pedido saiu para entrega por ${h(p.envio.nome)}.`, ...(p.rastreio ? [`Código de rastreio: <b>${h(p.rastreio)}</b>`] : [])]);
  if (p.status === 'cancelado') await para(`Pedido ${p.numero} cancelado`, [`Olá, ${nome}. O pedido foi cancelado.`, p.pago_em ? 'Se você já pagou, a loja vai devolver o valor. Responda a este e-mail se precisar.' : 'Ele não foi pago dentro do prazo ou a loja cancelou. Se ainda quiser as peças, é só fazer um novo pedido.']);
}

const DESFEITO: Record<string, string> = {
  refunded: 'O pagamento foi devolvido ao cliente no Mercado Pago.',
  charged_back: 'O cliente contestou a compra e o valor foi retirado da sua conta do Mercado Pago.',
  in_mediation: 'O cliente abriu uma reclamação no Mercado Pago. Responda por lá antes de enviar.',
};
/** O dinheiro voltou ou está em disputa. Devolução total antes do envio cancela o pedido; nos outros casos, a loja decide. */
async function desfazer(p: Pedido, pg: PagamentoMP) {
  const aviso = DESFEITO[pg.status] || `Você devolveu ${real(pg.devolvido)} deste pedido no Mercado Pago.`; if (p.aviso === aviso) return false;
  await banco().from('pedidos').update({ aviso }).eq('id', p.id);
  if (pg.status === 'refunded' && ['pago', 'etiqueta'].includes(p.status)) await mudarPedido(p.id, 'cancelado');
  if (DESFEITO[pg.status]) { const { emailLojista } = await lojaDoPedido(p.loja_id); await enviarEmail({ para: emailLojista, assunto: `Atenção ao pedido ${p.numero}`, linhas: [aviso], botao: { texto: 'Abrir pedido', url: `${process.env.ENDERECO || ''}/painel/pedidos/${p.numero}` } }); }
  return true;
}
/** Confere no Mercado Pago (fonte da verdade) e confirma o pedido se o valor bater. */
async function aplicar(p: Pedido, pg: PagamentoMP) {
  if (pg.referencia !== p.id) return false;
  if (p.pago_em && p.mp_id === pg.id && (pg.devolvido > 0 || DESFEITO[pg.status])) return desfazer(p, pg);
  if (pg.status !== 'approved' || pg.devolvido > 0) return false;
  if (pg.valor < p.total) { await banco().from('pedidos').update({ aviso: `Pagamento de ${real(pg.valor)} é menor que o total do pedido.` }).eq('id', p.id); return false; }
  if (p.mp_id !== pg.id) await banco().from('pedidos').update({ mp_id: pg.id }).eq('id', p.id);
  if (!['aguardando', 'cancelado'].includes(p.status) || (p.status === 'cancelado' && p.pago_em)) return false;
  return !!(await mudarPedido(p.id, 'pago'));
}
export async function avisoMP(loja: string, pagamento: string) {
  const token = await segredo(loja, 'mercadopago'); if (!token) return;
  const pg = await pagamentoMP(token, pagamento); if (!pg || !/^[0-9a-f-]{36}$/.test(pg.referencia)) return;
  const { data } = await banco().from('pedidos').select('*').eq('id', pg.referencia).eq('loja_id', loja).maybeSingle();
  if (data) await aplicar(data as Pedido, pg);
}
/** Para quando o aviso do Mercado Pago não chega: consulta direta, no máximo a cada 8 segundos por pedido. */
const consultas = unico('consultas', () => new Map<string, number>());
export async function conferirPagamento(p: Pedido) {
  if (p.pagamento === 'pix_chave' || !(p.status === 'aguardando' || (p.status === 'cancelado' && !p.pago_em))) return false;
  if (Date.now() - (consultas.get(p.id) || 0) < 8000) return false;
  if (consultas.size > 5000) consultas.clear(); consultas.set(p.id, Date.now());
  const token = await segredo(p.loja_id, 'mercadopago'); if (!token) return false;
  const pg = p.mp_id ? await pagamentoMP(token, p.mp_id) : await aprovadoMP(token, p.id);
  return pg ? aplicar(p, pg) : false;
}
export async function cancelarVencidos() {
  const l = await certo(banco().from('pedidos').select('*').eq('status', 'aguardando').lt('expira_em', new Date().toISOString()).limit(200)) as Pedido[];
  for (const p of l) { try { if (!(await conferirPagamento(p))) await mudarPedido(p.id, 'cancelado'); } catch (e) { console.error('Pedido vencido', p.id, (e as Error).message); } }
  return l.length;
}
