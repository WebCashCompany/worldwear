import 'server-only';
import { banco, certo } from './banco';
import { rotinaCobrancas } from './cobrancas';
import { cancelarVencidos } from './pedidos';

const pegar = async (nome: string, s: number) => (await certo(banco().rpc('pegar_rotina', { p_nome: nome, p_segundos: s }))) as unknown as boolean;
/** Chamado a cada minuto pelo próprio servidor. O banco garante que nada rode duas vezes. */
export async function rodarRotinas(forcar = false) {
  const r: Record<string, unknown> = {};
  if (forcar || (await pegar('pedidos', 110))) r.vencidos = await cancelarVencidos();
  if (forcar || (await pegar('cobrancas', 3500))) r.cobrancas = await rotinaCobrancas();
  if (forcar || (await pegar('limpeza', 86000))) await banco().from('limites').delete().lt('ate', new Date().toISOString());
  return r;
}
