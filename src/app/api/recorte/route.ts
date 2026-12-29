import { ENDERECO, Aviso } from '@/servidor/config';
import { resposta } from '@/servidor/api';
import { recortar } from '@/servidor/recorte';
import { bancoDaSessao } from '@/servidor/banco';
import { limitar, usuario } from '@/servidor/sessao';

/** Tira o fundo de uma foto da loja. Se vier `mascara`, usa o contorno feito à mão. */
export async function POST(req: Request) {
  const o = req.headers.get('origin'); if (o && new URL(o).host !== new URL(ENDERECO()).host && new URL(o).host !== req.headers.get('host')) return resposta({ erro: 'Origem não permitida.' }, 403);
  const u = await usuario(); if (!u) return resposta({ erro: 'Entre de novo para recortar fotos.' }, 401);
  const { data: loja } = await (await bancoDaSessao()).from('lojas').select('id,status').eq('lojista_id', u.id).maybeSingle();
  if (!loja || ['cadastro', 'cancelada'].includes(loja.status)) return resposta({ erro: 'Termine o primeiro acesso antes de recortar fotos.' }, 403);
  if (Number(req.headers.get('content-length') || 0) > 5 * 1024 * 1024) return resposta({ erro: 'O contorno ficou grande demais. Tente de novo.' }, 413);
  if (!(await limitar('recorte', loja.id, 200, 3600))) return resposta({ erro: 'Muitos recortes em pouco tempo. Espere alguns minutos.' }, 429);
  const f = await req.formData().catch(() => null), foto = f?.get('foto'), m = f?.get('mascara'); if (typeof foto !== 'string') return resposta({ erro: 'Escolha uma foto.' }, 400);
  try { return resposta({ recorte: await recortar(loja.id, foto, m instanceof File && m.size ? Buffer.from(await m.arrayBuffer()) : undefined) }); }
  catch (e) { if (!(e instanceof Aviso)) console.error(e); return resposta({ erro: e instanceof Aviso ? e.message : 'Não foi possível tirar o fundo agora. Tente de novo.' }, 422); }
}
