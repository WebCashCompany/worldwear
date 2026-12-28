import { dadosLoja } from '@/servidor/loja';
export async function GET(_: Request, { params }: { params: Promise<{ loja: string }> }) {
  const d = await dadosLoja((await params).loja);
  return new Response(d?.loja.status === 'ativa' ? `User-agent: *\nDisallow: /comprar\nDisallow: /pedido/\nSitemap: ${d.url}/sitemap.xml\n` : 'User-agent: *\nDisallow: /\n', { headers: { 'content-type': 'text/plain' } });
}
