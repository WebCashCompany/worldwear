import { categorias } from '@/loja/secoes';
import { dadosLoja } from '@/servidor/loja';
export async function GET(_: Request, { params }: { params: Promise<{ loja: string }> }) {
  const d = await dadosLoja((await params).loja); if (!d || d.loja.status !== 'ativa') return new Response(null, { status: 404 });
  const l = ['/', '/produtos', '/trocas', ...categorias(d.ctx.produtos).map(c => `/produtos?categoria=${encodeURIComponent(c)}`), ...d.ctx.produtos.map(p => `/produto/${p.slug}`)];
  return new Response(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${l.map(u => `<url><loc>${(d.url + u).replace(/&/g, '&amp;')}</loc></url>`).join('')}</urlset>`, { headers: { 'content-type': 'application/xml' } });
}
