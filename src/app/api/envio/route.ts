import { ENDERECO, Aviso } from '@/servidor/config';
import { resposta } from '@/servidor/api';
import { guardarImagem } from '@/servidor/imagens';
import { bancoDaSessao } from '@/servidor/banco';
import { limitar, usuario } from '@/servidor/sessao';

export async function POST(req: Request) {
  const o = req.headers.get('origin'); if (o && new URL(o).host !== new URL(ENDERECO()).host && new URL(o).host !== req.headers.get('host')) return resposta({ erro: 'Origem não permitida.' }, 403);
  const u = await usuario(); if (!u) return resposta({ erro: 'Entre de novo para enviar fotos.' }, 401);
  const { data: loja } = await (await bancoDaSessao()).from('lojas').select('id,status').eq('lojista_id', u.id).maybeSingle();
  if (!loja || ['cadastro', 'cancelada'].includes(loja.status)) return resposta({ erro: 'Termine o primeiro acesso antes de enviar fotos.' }, 403);
  if (Number(req.headers.get('content-length') || 0) > 17 * 1024 * 1024) return resposta({ erro: 'A foto passa de 15 MB. Escolha uma menor.' }, 413);
  if (!(await limitar('envio', loja.id, 300, 3600))) return resposta({ erro: 'Muitas fotos em pouco tempo. Espere alguns minutos.' }, 429);
  const f = await req.formData().catch(() => null), a = f?.get('arquivo'); if (!(a instanceof File) || !a.size) return resposta({ erro: 'Escolha uma foto.' }, 400);
  try { return resposta({ url: await guardarImagem(loja.id, a, f!.get('uso') === 'logo' ? 'logo' : 'foto') }); }
  catch (e) { if (!(e instanceof Aviso)) console.error(e); return resposta({ erro: e instanceof Aviso ? e.message : 'Não foi possível guardar a foto. Tente de novo.' }, 422); }
}
