import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Cartao, Elo, Topo } from '@/loja/secoes';
import { PaginaProduto } from '@/loja/produto';
import { cartazDe } from '@/loja/cartaz';
import { usaRecorte } from '@/loja/tons';
import { foto, totalEstoque } from '@/lib/modelos';
import { Icone } from '@/ui/icone';
import { abrirLoja } from '@/servidor/loja';

type P = { params: Promise<{ loja: string; slug: string }> };
async function achar(params: P['params']) { const { loja, slug } = await params, d = await abrirLoja(loja), p = d.ctx.produtos.find(x => x.slug === slug); if (!p) notFound(); return { d, p }; }
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { p } = await achar(params), descricao = p.descricao.slice(0, 160) || p.nome;
  return { title: p.nome, description: descricao, alternates: { canonical: `/produto/${p.slug}` }, openGraph: { title: p.nome, description: descricao, images: [foto(p)] } };
}
export default async function Produto({ params }: P) {
  const { d, p } = await achar(params), c = d.ctx, mais = c.produtos.filter(x => x.id !== p.id && x.categoria === p.categoria).concat(c.produtos.filter(x => x.id !== p.id && x.categoria !== p.categoria)).slice(0, 4), estilo = usaRecorte(c.config) ? 'viva' : 'simples';
  const dados = { '@context': 'https://schema.org', '@type': 'Product', name: p.nome, description: p.descricao, category: p.categoria, image: p.cores.flatMap(x => x.fotos).slice(0, 6).map(f => new URL(f, d.url).href), offers: { '@type': 'Offer', price: (p.preco / 100).toFixed(2), priceCurrency: 'BRL', url: `${d.url}/produto/${p.slug}`, availability: `https://schema.org/${totalEstoque(p) ? 'InStock' : 'OutOfStock'}` } };
  return (
    <><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(dados).replace(/</g, '\\u003c') }} />
      <Topo c={c} /><main>
        <PaginaProduto p={p} loja={c.id} regras={c.regras} cartao={!!c.cartao} vende={d.vende} whatsapp={d.info.whatsapp} cartaz={cartazDe(c.config, p)} volta={<Elo c={c} href="/produtos" className="lj-volta"><Icone n="esq" t={16} />Todas as peças</Elo>} />
        {mais.length > 0 && <section className="lj-dentro"><h2>Veja também</h2><div className={`lj-grade ${estilo}`}>{mais.map(x => <Cartao key={x.id} p={x} estilo={estilo} c={c} />)}</div></section>}
      </main></>
  );
}
