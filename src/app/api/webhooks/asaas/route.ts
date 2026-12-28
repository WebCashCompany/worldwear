import { corpoJson, resposta } from '@/servidor/api';
import { conferirCobranca } from '@/servidor/cobrancas';
import { config, iguais } from '@/servidor/config';

export async function POST(req: Request) {
  const t = (await config()).asaas_webhook; if (!t || !iguais(req.headers.get('asaas-access-token') || '', t)) return resposta({}, 401);
  const c = await corpoJson(req), id = String(c?.payment?.id || ''); if (!/^PAYMENT_(RECEIVED|CONFIRMED)/.test(String(c?.event)) || !/^[\w-]{4,40}$/.test(id)) return resposta({ ok: true });
  try { await conferirCobranca(id); return resposta({ ok: true }); } catch (e) { console.error('Aviso do Asaas:', (e as Error).message); return resposta({}, 500); }
}
