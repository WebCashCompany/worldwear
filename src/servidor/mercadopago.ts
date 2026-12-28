import 'server-only';
import { Aviso, ENDERECO, pedir } from './config';

const URL_BASE = () => process.env.MERCADOPAGO_URL || 'https://api.mercadopago.com';
const chamar = (token: string, metodo: 'GET' | 'POST', caminho: string, corpo?: unknown, unica?: string) =>
  pedir(URL_BASE() + caminho, { method: metodo, body: corpo ? JSON.stringify(corpo) : undefined, headers: { Authorization: `Bearer ${token}`, 'content-type': 'application/json', ...(unica && { 'X-Idempotency-Key': unica }) } });
const dataMP = (d: Date) => new Date(d.getTime() - 3 * 36e5).toISOString().replace('Z', '-03:00');
/** O Mercado Pago só aceita avisos em endereço público com https. */
const avisoUrl = (loja: string) => (ENDERECO().startsWith('https://') ? `${ENDERECO()}/api/webhooks/mercadopago/${loja}` : undefined);

export async function contaMP(token: string): Promise<string> {
  if (!/^(APP_USR|TEST)-/.test(token)) throw new Aviso('O Access Token começa com APP_USR. Confira se copiou o campo certo.');
  const r = await chamar(token, 'GET', '/users/me').catch(() => null);
  if (!r) throw new Aviso('O Mercado Pago não respondeu. Tente de novo em instantes.');
  if (!r.ok) throw new Aviso('O Mercado Pago recusou este token. Confira e cole de novo.');
  if (r.corpo?.site_id && r.corpo.site_id !== 'MLB') throw new Aviso('Esta conta do Mercado Pago não é do Brasil.');
  return r.corpo?.nickname || r.corpo?.email || 'Conta conectada';
}

export type PedidoMP = { id: string; loja_id: string; numero: number; total: number; cliente: { nome: string; email: string; cpf: string }; loja: string; expira: Date; url: string };
export async function criarPix(token: string, p: PedidoMP) {
  const [nome, ...resto] = p.cliente.nome.split(/\s+/);
  const r = await chamar(token, 'POST', '/v1/payments', {
    transaction_amount: p.total / 100, description: `Pedido ${p.numero}, ${p.loja}`, payment_method_id: 'pix', external_reference: p.id,
    notification_url: avisoUrl(p.loja_id), date_of_expiration: dataMP(p.expira),
    payer: { email: p.cliente.email, first_name: nome, last_name: resto.join(' '), identification: { type: 'CPF', number: p.cliente.cpf } },
  }, `${p.id}-pix`);
  const copia = r.corpo?.point_of_interaction?.transaction_data?.qr_code;
  if (!r.ok || !copia) { console.error('Mercado Pago recusou o Pix', r.status, r.corpo?.message); throw new Aviso('O pagamento por Pix não está disponível agora. Tente de novo ou escolha outra forma.'); }
  return { id: String(r.corpo.id), copia: String(copia) };
}
/** Cartão: a pessoa digita os dados na página do próprio Mercado Pago. */
export async function criarCheckout(token: string, p: PedidoMP) {
  const r = await chamar(token, 'POST', '/checkout/preferences', {
    items: [{ id: String(p.numero), title: `Pedido ${p.numero}, ${p.loja}`.slice(0, 120), quantity: 1, currency_id: 'BRL', unit_price: p.total / 100 }],
    payer: { name: p.cliente.nome, email: p.cliente.email, identification: { type: 'CPF', number: p.cliente.cpf } },
    external_reference: p.id, notification_url: avisoUrl(p.loja_id), statement_descriptor: p.loja.slice(0, 13),
    back_urls: { success: p.url, pending: p.url, failure: p.url }, ...(p.url.startsWith('https://') && { auto_return: 'approved' }),
    payment_methods: { excluded_payment_types: [{ id: 'ticket' }, { id: 'atm' }, { id: 'bank_transfer' }], installments: 6 },
    expires: true, expiration_date_to: dataMP(p.expira),
  }, `${p.id}-cartao`);
  const link = r.corpo?.init_point;
  if (!r.ok || typeof link !== 'string' || !link.startsWith('http')) { console.error('Mercado Pago recusou o checkout', r.status, r.corpo?.message); throw new Aviso('O pagamento com cartão não está disponível agora. Tente de novo ou escolha Pix.'); }
  return { link };
}
export type PagamentoMP = { id: string; status: string; valor: number; referencia: string; devolvido: number };
const ler = (c: any): PagamentoMP => ({ id: String(c.id), status: String(c.status), valor: Math.round(Number(c.transaction_amount) * 100), referencia: String(c.external_reference || ''), devolvido: Math.round(Number(c.transaction_amount_refunded || 0) * 100) }); // eslint-disable-line
export async function pagamentoMP(token: string, id: string) { const r = await chamar(token, 'GET', `/v1/payments/${encodeURIComponent(id)}`); return r.ok && r.corpo?.id ? ler(r.corpo) : null; }
/** Procura um pagamento aprovado do pedido, para o caso de o aviso não ter chegado. */
export async function aprovadoMP(token: string, pedido: string) {
  const r = await chamar(token, 'GET', `/v1/payments/search?sort=date_created&criteria=desc&external_reference=${encodeURIComponent(pedido)}`);
  const l = Array.isArray(r.corpo?.results) ? r.corpo.results.map(ler) as PagamentoMP[] : [];
  return l.find(p => p.status === 'approved') || null;
}
