'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef } from 'react';
import { Icone, type NomeIcone } from '@/ui/icone';

const ITENS: [string, string, NomeIcone][] = [['/painel', 'Início', 'casa'], ['/painel/pedidos', 'Pedidos', 'caixa'], ['/painel/produtos', 'Produtos', 'etiqueta'], ['/editor', 'Aparência', 'pincel'], ['/painel/clientes', 'Clientes', 'pessoas'], ['/painel/frete', 'Frete e pagamento', 'camiao'], ['/painel/dados', 'Dados da loja', 'loja'], ['/painel/dominio', 'Domínio', 'globo'], ['/painel/assinatura', 'Assinatura', 'recibo']];
export function Menu({ enviar }: { enviar: number }) {
  const r = usePathname(), n = useRef<HTMLElement>(null);
  useEffect(() => { const a = n.current?.querySelector<HTMLElement>('[aria-current]'), l = n.current?.parentElement; if (a && l && l.scrollWidth > l.clientWidth) l.scrollLeft = a.offsetLeft - l.clientWidth / 2 + a.offsetWidth / 2; }, [r]);
  return <nav aria-label="Painel" ref={n}>{ITENS.map(([h, t, i]) => <Link key={h} href={h} aria-current={(h === '/painel' ? r === h : r.startsWith(h)) ? 'page' : undefined}><Icone n={i} />{t}{h === '/painel/pedidos' && enviar > 0 && <b aria-label={`${enviar} para enviar`}>{enviar}</b>}</Link>)}</nav>;
}
