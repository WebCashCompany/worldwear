import { slugInvalido } from '@/lib/regras';
import { banco } from '@/servidor/banco';
import { hostBase } from '@/servidor/config';

/** O Caddy pergunta aqui antes de emitir um certificado. Só responde sim para lojas que existem. */
export async function GET(req: Request) {
  const d = (new URL(req.url).searchParams.get('domain') || '').toLowerCase(), base = hostBase().replace(/:\d+$/, ''), sim = new Response('ok'), nao = new Response('não', { status: 404 });
  if (d === base || d === `www.${base}`) return sim;
  if (d.endsWith(`.${base}`)) { const s = d.slice(0, -base.length - 1); if (!/^[a-z0-9]{3,30}$/.test(s) || slugInvalido(s)) return nao; return (await banco().from('lojas').select('id').eq('slug', s).maybeSingle()).data ? sim : nao; }
  return (await banco().from('dominios').select('id').eq('nome', d.replace(/^www\./, '')).in('status', ['dns', 'ativo']).maybeSingle()).data ? sim : nao;
}
