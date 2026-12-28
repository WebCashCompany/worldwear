import 'server-only';
import { config, pedir } from './config';
import type { Lojista } from './sessao';

async function chamar(metodo: 'GET' | 'POST' | 'DELETE', caminho: string, corpo?: unknown) {
  const chave = (await config()).asaas_chave; if (!chave) return null;
  const base = process.env.ASAAS_URL || (chave.includes('_hmlg_') ? 'https://api-sandbox.asaas.com' : 'https://api.asaas.com');
  return pedir(`${base}/v3${caminho}`, { method: metodo, body: corpo ? JSON.stringify(corpo) : undefined, headers: { access_token: chave, 'content-type': 'application/json', 'User-Agent': 'Cashwear/1.0' } });
}
export const asaasLigado = async () => !!(await config()).asaas_chave;
export async function testarAsaas() { const r = await chamar('GET', '/customers?limit=1').catch(() => null); return !!r?.ok; }

async function cliente(l: Lojista) {
  const achado = await chamar('GET', `/customers?externalReference=${l.id}&limit=1`);
  const id = achado?.corpo?.data?.[0]?.id; if (id) return id as string;
  const r = await chamar('POST', '/customers', { name: (l.tipo === 'cnpj' && l.razao) || l.nome, cpfCnpj: (l.tipo === 'cnpj' && l.cnpj) || l.cpf, email: l.email, mobilePhone: l.telefone, address: l.rua, addressNumber: l.numero, complement: l.complemento || undefined, province: l.bairro, postalCode: l.cep, externalReference: l.id, notificationDisabled: true });
  if (!r?.ok || !r.corpo?.id) throw new Error(`Asaas não criou o cliente: ${r?.corpo?.errors?.[0]?.description || r?.status}`);
  return r.corpo.id as string;
}
export async function criarCobranca(l: Lojista, c: { id: string; valor: number; vencimento: string; descricao: string }, regra: { multaAtraso: number; jurosMes: number }) {
  const existente = (await chamar('GET', `/payments?externalReference=${c.id}&limit=1`))?.corpo?.data?.[0];
  const r = existente ? { ok: true, status: 200, corpo: existente } : await chamar('POST', '/payments', {
    customer: await cliente(l), billingType: 'UNDEFINED', value: c.valor / 100, dueDate: c.vencimento, description: `Cashwear, ${c.descricao}`, externalReference: c.id,
    fine: { value: regra.multaAtraso, type: 'PERCENTAGE' }, interest: { value: regra.jurosMes },
  });
  if (!r?.ok || !r.corpo?.id) throw new Error(`Asaas não criou a cobrança: ${r?.corpo?.errors?.[0]?.description || r?.status}`);
  return { id: r.corpo.id as string, link: (r.corpo.invoiceUrl as string) || null };
}
/** O código Pix do Asaas muda com multa e juros, então é pedido na hora de mostrar. */
export async function pixAsaas(id: string) { const r = await chamar('GET', `/payments/${encodeURIComponent(id)}/pixQrCode`).catch(() => null); return (r?.ok && (r.corpo?.payload as string)) || null; }
export async function cobrancaAsaas(id: string) {
  const r = await chamar('GET', `/payments/${encodeURIComponent(id)}`).catch(() => null);
  return r?.ok ? { status: String(r.corpo.status), valor: Math.round(Number(r.corpo.value) * 100), referencia: String(r.corpo.externalReference || ''), forma: String(r.corpo.billingType || '') } : null;
}
export const PAGO_ASAAS = ['RECEIVED', 'CONFIRMED', 'RECEIVED_IN_CASH'];
export async function cancelarCobranca(id: string) { await chamar('DELETE', `/payments/${encodeURIComponent(id)}`).catch(() => null); }
