import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { usuario } from '@/servidor/sessao';
import { Conta } from '../formularios';

export const metadata: Metadata = { title: 'Trocar a senha' };
export default async function Pagina() { if (await usuario()) redirect('/painel'); return <Conta modo="recuperar" />; }
