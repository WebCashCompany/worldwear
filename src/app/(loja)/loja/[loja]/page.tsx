import type { Metadata } from 'next';
import { PaginaInicial } from '@/loja/secoes';
import { abrirLoja } from '@/servidor/loja';

export const metadata: Metadata = { alternates: { canonical: '/' } };
export default async function Inicio({ params }: { params: Promise<{ loja: string }> }) {
  return <PaginaInicial c={(await abrirLoja((await params).loja)).ctx} />;
}
