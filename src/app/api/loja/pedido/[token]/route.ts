import { ehUuid, freio, resposta } from '@/servidor/api';
import { banco } from '@/servidor/banco';
import { conferirPagamento, type Pedido } from '@/servidor/pedidos';

export async function GET(req: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params; if (!ehUuid(token) || !(await freio(req, 'estado', 120, 300))) return resposta({}, 404);
  const { data } = await banco().from('pedidos').select('*').eq('token', token).maybeSingle(); if (!data) return resposta({}, 404);
  const p = data as Pedido, pago = await conferirPagamento(p).catch(() => false);
  return resposta({ status: pago ? 'pago' : p.status });
}
