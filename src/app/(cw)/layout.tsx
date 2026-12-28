import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import '@/css/fontes.css';
import '@/css/base.css';
import '@/css/loja.css';
import '@/css/sistema.css';
import { Avisos } from '@/ui/avisos';
import { SCRIPT_TEMA } from '@/ui/tema';
import { ENDERECO } from '@/servidor/config';

export const dynamic = 'force-dynamic'; // sempre com as configurações e os dados do momento
export function generateMetadata(): Metadata {
  return { metadataBase: new URL(ENDERECO()), title: { default: 'Cashwear: sua loja virtual pronta para vender', template: '%s | Cashwear' }, description: 'Loja virtual personalizável, com peças em 3D, frete calculado e etiqueta pelo SuperFrete. Sem comissão por venda.', openGraph: { siteName: 'Cashwear', locale: 'pt_BR', type: 'website', images: ['/fotos/grupo-1.webp'] }, icons: '/icone.svg' };
}
export const viewport: Viewport = { themeColor: [{ media: '(prefers-color-scheme: light)', color: '#ffbad2' }, { media: '(prefers-color-scheme: dark)', color: '#1d050d' }] };
export default function Raiz({ children }: { children: ReactNode }) {
  return <html lang="pt-BR" suppressHydrationWarning><body><script dangerouslySetInnerHTML={{ __html: SCRIPT_TEMA }} />{children}<Avisos /></body></html>;
}
