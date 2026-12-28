import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { banco } from '@/servidor/banco';
import { ehAdmin, exigirUsuario } from '@/servidor/sessao';
import { Ativar } from './ativar';

export const metadata: Metadata = { title: 'Ativar administração' };
export default async function PaginaAtivar() {
  await exigirUsuario(); if (await ehAdmin()) redirect('/admin'); const { count } = await banco().from('admins').select('user_id', { count: 'exact', head: true });
  return <div className="tx"><h1 className="dis">Administração</h1>{count ? <p>Esta área é só da equipe Cashwear. <Link href="/painel">Ir para o meu painel</Link></p> : <Ativar />}</div>;
}
