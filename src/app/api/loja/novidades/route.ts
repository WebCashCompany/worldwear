import { emailValido } from '@/lib/regras';
import { corpoJson, freio, lojaAtiva, resposta } from '@/servidor/api';
import { banco } from '@/servidor/banco';

export async function POST(req: Request) {
  const c = await corpoJson(req), email = String(c?.email || '').trim().toLowerCase(); if (!emailValido(email)) return resposta({ erro: 'Digite um e-mail válido.' }, 400);
  if (!(await freio(req, 'novidades', 8, 3600))) return resposta({ erro: 'Espere um pouco e tente de novo.' }, 429);
  const loja = await lojaAtiva(c.loja); if (!loja) return resposta({}, 404);
  await banco().from('assinantes').upsert({ loja_id: loja.id, email }, { onConflict: 'loja_id,email', ignoreDuplicates: true });
  return resposta({ ok: true });
}
