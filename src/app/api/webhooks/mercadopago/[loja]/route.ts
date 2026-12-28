import { corpoJson, ehUuid, resposta } from '@/servidor/api';
import { avisoMP } from '@/servidor/pedidos';

/** O aviso só diz qual pagamento olhar. Quem confirma é a consulta ao Mercado Pago com o token da loja. */
export async function POST(req: Request, { params }: { params: Promise<{ loja: string }> }) {
  const { loja } = await params, u = new URL(req.url), c = await corpoJson(req); if (!ehUuid(loja)) return resposta({}, 404);
  const tipo = c?.type || u.searchParams.get('type') || u.searchParams.get('topic'), id = String(c?.data?.id || u.searchParams.get('data.id') || (tipo === 'payment' ? u.searchParams.get('id') : '') || '');
  if (tipo !== 'payment' || !/^\d{1,20}$/.test(id)) return resposta({ ok: true });
  try { await avisoMP(loja, id); return resposta({ ok: true }); } catch (e) { console.error('Aviso do Mercado Pago:', (e as Error).message); return resposta({}, 500); } // com erro, eles tentam de novo
}
