import { corpoJson, ehUuid, freio, resposta } from '@/servidor/api';
import { banco } from '@/servidor/banco';

export async function POST(req: Request) {
  const c = await corpoJson(req), robo = /bot|crawl|spider|preview|lighthouse/i.test(req.headers.get('user-agent') || 'bot');
  if (ehUuid(c?.loja) && !robo && (await freio(req, 'visita', 30, 3600))) await banco().rpc('registrar_visita', { p_loja: c.loja });
  return resposta({});
}
