// Decide o que cada endereço abre: o site da Cashwear, uma loja em nome.cashwear.com.br ou um domínio próprio.
import { NextResponse, type NextRequest } from 'next/server';
import { createServerClient } from '@supabase/ssr';

const base = () => new URL(process.env.ENDERECO || 'http://localhost:3000');
/** No computador, sem as chaves, mostra o que fazer em vez de uma tela de erro. Abre sozinha quando elas chegam. */
function faltaPreparar() {
  if (process.env.NODE_ENV === 'production') return null; const f = ['SUPABASE_URL', 'SUPABASE_CHAVE_PUBLICA', 'SUPABASE_CHAVE_SECRETA', 'CHAVE_SEGREDOS'].filter(k => !process.env[k]); if (!f.length) return null;
  return new NextResponse(`<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta http-equiv="refresh" content="4"><title>Falta um passo</title><style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#ffbad2;color:#3a0717;font:18px/1.55 system-ui,sans-serif}main{max-width:560px;padding:32px 24px}h1{font-size:34px;line-height:1.1;margin:0 0 14px}pre{background:#3a0717;color:#fff;padding:16px 18px;border-radius:8px;font-size:19px;margin:18px 0}small{font-size:15px;opacity:.8}</style><main><h1>Falta um passo para rodar aqui</h1><p>O sistema ainda não tem as chaves do banco neste computador. No terminal, dentro da pasta do projeto, rode:</p><pre>npm run preparar</pre><p>Esta página abre sozinha quando terminar.</p><small>Faltando no .env.local: ${f.join(', ')}</small></main></html>`, { status: 503, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' } });
}
const porCaminho = () => process.env.LOJAS_POR_CAMINHO === '1';

export async function proxy(req: NextRequest) {
  const aviso = faltaPreparar(); if (aviso) return aviso;
  const b = base(), host = (req.headers.get('host') || b.host).toLowerCase(), nome = host.replace(/:\d+$/, ''), raiz = b.hostname, url = req.nextUrl, caminho = url.pathname;
  const cab = new Headers(req.headers); cab.delete('x-cw-base'); cab.delete('x-cw-caminho');
  const loja = (chave: string, resto: string, prefixo: string) => {
    if (!/^[a-z0-9.-]{3,253}$/.test(chave)) return new NextResponse(null, { status: 404 });
    cab.set('x-cw-base', prefixo); cab.set('x-cw-caminho', resto + url.search);
    const n = url.clone(); resto = { '/sitemap.xml': '/mapa-do-site', '/robots.txt': '/regras-de-busca' }[resto] || resto; n.pathname = `/loja/${chave}${resto === '/' ? '' : resto}`;
    return NextResponse.rewrite(n, { request: { headers: cab } });
  };
  if (caminho.startsWith('/api/') || caminho.startsWith('/imagens/')) return NextResponse.next({ request: { headers: cab } });
  if (nome === `www.${raiz}`) return NextResponse.redirect(new URL(caminho + url.search, b), 308);
  if (nome !== raiz && nome.endsWith(`.${raiz}`)) return loja(nome.slice(0, -raiz.length - 1), caminho, '');
  const nosso = nome === raiz || nome === process.env.SERVIDOR_IP || nome === '127.0.0.1';
  if (!nosso) return nome.startsWith('www.') ? NextResponse.redirect(`https://${nome.slice(4)}${caminho}${url.search}`, 308) : loja(nome, caminho, '');

  const m = caminho.match(/^\/loja\/([^/]+)(\/.*)?$/);
  if (m) {
    if (m[1].includes('.')) return new NextResponse(null, { status: 404 });
    return porCaminho() ? loja(m[1], m[2] || '/', `/loja/${m[1]}`) : NextResponse.redirect(`${b.protocol}//${m[1]}.${b.host}${m[2] || '/'}${url.search}`, 308);
  }
  // Área logada: renova a sessão antes de vencer
  let res = NextResponse.next({ request: { headers: cab } });
  if (req.cookies.getAll().some(c => c.name.startsWith('cw-sessao'))) {
    const s = createServerClient(process.env.SUPABASE_URL!, process.env.SUPABASE_CHAVE_PUBLICA!, {
      cookieOptions: { name: 'cw-sessao', httpOnly: true, sameSite: 'lax', secure: b.protocol === 'https:', path: '/' },
      cookies: { getAll: () => req.cookies.getAll(), setAll: l => { l.forEach(({ name, value }) => req.cookies.set(name, value)); cab.set('cookie', req.cookies.toString()); res = NextResponse.next({ request: { headers: cab } }); l.forEach(({ name, value, options }) => res.cookies.set(name, value, options)); } },
    });
    await s.auth.getClaims().catch(() => null);
  }
  return res;
}
export const config = { matcher: ['/((?!_next/|fotos/|fontes/|pecas/|favicon.ico|icone.svg).*)'] };
