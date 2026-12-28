import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { MODELOS } from '@/lib/modelos';
import { Demo } from './demo';

type P = { params: Promise<{ modelo: string }>; searchParams: Promise<{ nome?: string }> };
export async function generateMetadata({ params }: P): Promise<Metadata> { return { title: `Modelo ${MODELOS[(await params).modelo]?.nome || ''}` }; }
export default async function PaginaDemo({ params, searchParams }: P) {
  const { modelo } = await params; if (!Object.hasOwn(MODELOS, modelo) || modelo === 'zero') notFound();
  return <Demo modelo={modelo} nome={String((await searchParams).nome || 'Brumodas').slice(0, 24)} />;
}
