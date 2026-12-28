import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import '@/css/fontes.css';
import '@/css/loja.css';
import { MolduraLoja, Rodape } from '@/loja/secoes';
import { paleta } from '@/loja/paleta';
import { ProvedorSacola } from '@/loja/sacola';
import { dadosLoja } from '@/servidor/loja';

type P = { params: Promise<{ loja: string }> };
export const dynamic = 'force-dynamic'; // sempre com as configurações e os dados do momento
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const d = await dadosLoja((await params).loja); if (!d) return { title: 'Loja não encontrada', robots: { index: false } };
  const capa = d.ctx.config.secoes.find(s => s.tipo === 'capa'), desc = capa?.texto || `Loja oficial ${d.loja.nome}. Compre com entrega para todo o Brasil.`;
  return { metadataBase: new URL(d.url), title: { default: d.loja.nome, template: `%s | ${d.loja.nome}` }, description: desc, openGraph: { siteName: d.loja.nome, locale: 'pt_BR', type: 'website', images: capa?.imagem ? [capa.imagem] : undefined }, icons: d.ctx.config.logo ? [{ url: d.ctx.config.logo }] : undefined };
}
export async function generateViewport({ params }: P): Promise<Viewport> {
  const d = await dadosLoja((await params).loja); return d ? { themeColor: paleta(d.ctx.config, d.ctx.config.tema === 'escuro').fundo } : {};
}
export default async function Raiz({ children, params }: P & { children: ReactNode }) {
  const d = await dadosLoja((await params).loja);
  return (
    <html lang="pt-BR">
      <body style={{ margin: 0 }}>
        {!d ? children : (
          <MolduraLoja config={d.ctx.config} modo="real">
            {d.loja.status !== 'ativa' ? <main className="lj-branco" style={{ minHeight: '80vh' }}><h1>{d.loja.nome}</h1><p>A loja está em pausa. Volte em breve.</p>{d.info.whatsapp && <p><a href={`https://wa.me/55${d.info.whatsapp}`}>Falar com a loja no WhatsApp</a></p>}</main>
              : <ProvedorSacola loja={d.loja.id} base={d.ctx.base} gratis={d.ctx.regras.gratis} aberta={d.vende}>{children}<Rodape c={d.ctx} info={d.info} /></ProvedorSacola>}
          </MolduraLoja>)}
      </body>
    </html>
  );
}
