import type { Metadata } from 'next';
import { usaRecorte } from '@/loja/tons';
import { produtosDaLoja } from '@/servidor/loja';
import { exigirLoja } from '@/servidor/sessao';
import { Lista } from './lista';

export const metadata: Metadata = { title: 'Produtos' };
export default async function Produtos({ searchParams }: { searchParams: Promise<{ novo?: string }> }) {
  const { loja } = await exigirLoja();
  return <Lista produtos={await produtosDaLoja(loja.id, false)} viva={[loja.rascunho, loja.publicado].some(c => c && usaRecorte(c))} novo={!!(await searchParams).novo && loja.status !== 'cancelada'} />;
}
