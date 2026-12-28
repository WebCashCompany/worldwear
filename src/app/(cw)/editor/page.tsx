import type { Metadata } from 'next';
import { DOMINIO } from '@/lib/regras';
import { banco } from '@/servidor/banco';
import { urlLoja } from '@/servidor/config';
import { produtosDaLoja } from '@/servidor/loja';
import { exigirLoja, type Dominio } from '@/servidor/sessao';
import { Editor } from './editor';

export const metadata: Metadata = { title: 'Aparência', robots: { index: false } };
export default async function PaginaEditor() {
  const { loja } = await exigirLoja(), [produtos, d] = await Promise.all([produtosDaLoja(loja.id, true), banco().from('dominios').select('nome,status').eq('loja_id', loja.id).maybeSingle()]);
  return <Editor inicial={loja.rascunho} publicada={loja.publicado} produtos={produtos} regras={loja.regras} id={loja.id} status={loja.status} url={urlLoja(loja.slug, d.data as Dominio | null)} endereco={`${loja.slug}.${DOMINIO}`} />;
}
