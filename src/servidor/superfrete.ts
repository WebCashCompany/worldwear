import 'server-only';
import { Aviso, config, pedir } from './config';
import type { Lojista } from './sessao';

const URL_BASE = () => process.env.SUPERFRETE_URL || 'https://api.superfrete.com';
export const SERVICOS: Record<string, string> = { '1': 'PAC', '2': 'SEDEX', '17': 'Mini Envios', '3': 'Jadlog', '31': 'Loggi' };
export type Pacote = { height: number; width: number; length: number; weight: number };

async function chamar(token: string, metodo: 'GET' | 'POST', caminho: string, corpo?: unknown) {
  const c = await config();
  return pedir(URL_BASE() + caminho, {
    method: metodo, body: corpo ? JSON.stringify(corpo) : undefined,
    headers: { Authorization: `Bearer ${token}`, 'User-Agent': `Cashwear 1.0 (${c.contato_tecnico || c.empresa_email || 'contato@cashwear.com.br'})`, accept: 'application/json', 'content-type': 'application/json' },
  });
}
const mensagem = (c: any): string => { // eslint-disable-line
  const e = c?.message || c?.error || c?.errors;
  return (typeof e === 'string' ? e : e ? Object.values(e).flat().join(' ') : '').slice(0, 240);
};

export async function testarToken(token: string): Promise<string> {
  const r = await chamar(token, 'GET', '/api/v0/user').catch(() => null);
  if (!r) throw new Aviso('O SuperFrete não respondeu. Tente de novo em instantes.');
  if (r.status === 401 || r.status === 403) throw new Aviso('O SuperFrete recusou este token. Gere outro no painel deles e cole aqui.');
  if (!r.ok) throw new Aviso('O SuperFrete respondeu com erro. Tente de novo em instantes.');
  return [r.corpo?.firstname, r.corpo?.lastname].filter(Boolean).join(' ') || r.corpo?.email || 'Conta conectada';
}

export type Cotacao = { servico: number; nome: string; preco: number; prazo: number; pacote: Pacote };
export async function cotar(token: string, de: string, para: string, servicos: string[], produtos: { quantity: number; height: number; width: number; length: number; weight: number }[]): Promise<Cotacao[]> {
  const r = await chamar(token, 'POST', '/api/v0/calculator', { from: { postal_code: de }, to: { postal_code: para }, services: servicos.join(','), options: { own_hand: false, receipt: false, insurance_value: 0, use_insurance_value: false }, products: produtos });
  if (!r.ok || !Array.isArray(r.corpo)) throw new Aviso(mensagem(r.corpo) || 'O SuperFrete não respondeu ao cálculo.');
  return r.corpo.filter((s: any) => !s.has_error && !s.error && Number(s.price) > 0).map((s: any) => { // eslint-disable-line
    const p = s.packages?.[0] || {};
    return {
      servico: Number(s.id), nome: String(s.name || SERVICOS[s.id] || 'Entrega'), preco: Math.round(Number(s.price) * 100), prazo: Number(s.delivery_range?.max ?? s.delivery_time) || 0,
      pacote: { height: Number(p.dimensions?.height) || produtos[0].height, width: Number(p.dimensions?.width) || produtos[0].width, length: Number(p.dimensions?.length) || produtos[0].length, weight: Number(p.weight) || produtos.reduce((a, x) => a + x.weight * x.quantity, 0) },
    };
  });
}

type Envio = { numero: number; cliente: { nome: string; email: string; telefone: string; cpf: string }; endereco: { cep: string; rua: string; numero: string; complemento?: string; bairro: string; cidade: string; uf: string }; itens: { nome: string; cor: string; tam: string; qtd: number; preco: number }[]; servico: number; pacote: Pacote; loja: string; url: string };
/** Passo 1: coloca o envio na conta da lojista. Ainda não cobra. */
export async function criarEnvio(token: string, de: Lojista, e: Envio) {
  const r = await chamar(token, 'POST', '/api/v0/cart', {
    from: { name: (de.tipo === 'cnpj' && de.razao) || de.nome, address: de.rua, number: de.numero, complement: de.complemento || '', district: de.bairro, city: de.cidade, state_abbr: de.uf, postal_code: de.cep },
    to: { name: e.cliente.nome, address: e.endereco.rua, number: e.endereco.numero, complement: e.endereco.complemento || '', district: e.endereco.bairro, city: e.endereco.cidade, state_abbr: e.endereco.uf, postal_code: e.endereco.cep, email: e.cliente.email, document: e.cliente.cpf, phone: e.cliente.telefone },
    service: e.servico, volumes: e.pacote,
    products: e.itens.map(i => ({ name: `${i.nome} ${i.cor} ${i.tam}`.slice(0, 100), quantity: String(i.qtd), unitary_value: (i.preco / 100).toFixed(2) })),
    options: { insurance_value: 0, receipt: false, own_hand: false, non_commercial: true, tags: [{ tag: `Pedido ${e.numero}`, url: e.url }] }, platform: 'Cashwear',
  });
  if (!r.ok || !r.corpo?.id) throw new Aviso(`O SuperFrete não aceitou o envio. ${mensagem(r.corpo)}`.trim());
  return { id: String(r.corpo.id), preco: Math.round(Number(r.corpo.price) * 100) };
}
/** Passo 2: paga com o saldo da lojista e libera a etiqueta. */
export async function pagarEnvio(token: string, id: string) {
  const r = await chamar(token, 'POST', '/api/v0/checkout', { orders: [id] });
  if (!r.ok || r.corpo?.success === false) {
    const m = mensagem(r.corpo);
    throw new Aviso(/saldo|balance|insuf/i.test(m) || r.status === 402 ? 'Falta saldo na sua conta do SuperFrete. Recarregue lá com Pix e tente de novo.' : `O SuperFrete não liberou a etiqueta. ${m}`.trim());
  }
  return { rastreio: (r.corpo?.purchase?.orders?.[0]?.tracking as string) || null };
}
export async function linkEtiqueta(token: string, id: string) {
  const r = await chamar(token, 'POST', '/api/v0/tag/print', { orders: [id] });
  return typeof r.corpo?.url === 'string' && r.corpo.url.startsWith('https://') ? (r.corpo.url as string) : null;
}
export async function situacaoEnvio(token: string, id: string) {
  const r = await chamar(token, 'GET', `/api/v0/order/info/${encodeURIComponent(id)}`);
  return r.ok ? { status: String(r.corpo?.status || ''), rastreio: (r.corpo?.tracking as string) || null } : null;
}
export async function cancelarEnvio(token: string, id: string) {
  const r = await chamar(token, 'POST', '/api/v0/order/cancel', { order: { id, description: 'Cancelado pela loja' } });
  if (!r.ok) throw new Aviso(`O SuperFrete não cancelou a etiqueta. ${mensagem(r.corpo)}`.trim());
}
