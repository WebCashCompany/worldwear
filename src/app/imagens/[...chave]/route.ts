import { ler } from '@/servidor/imagens';

export async function GET(_: Request, { params }: { params: Promise<{ chave: string[] }> }) {
  const chave = (await params).chave.join('/'); if (!/^lojas\/[0-9a-f-]{36}\/[0-9a-f-]{36}-[gp]\.webp$/.test(chave)) return new Response(null, { status: 404 });
  const d = await ler(chave); if (!d) return new Response(null, { status: 404 });
  return new Response(d, { headers: { 'content-type': 'image/webp', 'cache-control': 'public, max-age=31536000, immutable', 'x-content-type-options': 'nosniff' } });
}
