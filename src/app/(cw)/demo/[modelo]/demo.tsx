'use client';
import Link from 'next/link';
import { useMemo } from 'react';
import { MODELOS, REGRAS_EXEMPLO, exemplosDe, novaConfig } from '@/lib/modelos';
import { MolduraLoja, PaginaInicial, Rodape, type CtxLoja } from '@/loja/secoes';
import { avisar } from '@/ui/avisos';

/** Loja de exemplo, só para olhar: os links avisam em vez de levar a lugar nenhum. */
export function Demo({ modelo, nome }: { modelo: string; nome: string }) {
  const config = useMemo(() => novaConfig(modelo, nome), [modelo, nome]), c: CtxLoja = { id: 'exemplo', config, produtos: exemplosDe(config), regras: REGRAS_EXEMPLO, base: '', modo: 'editor', cartao: true };
  const barra = (e: React.SyntheticEvent) => { const a = e.target as HTMLElement; if (a.closest('.lj-podio-n,.lj-cores,.lj-v-n') || (e.type === 'click' && !a.closest('a,button'))) return; e.preventDefault(); e.stopPropagation(); avisar('Esta é uma loja de exemplo. Crie a sua para vender.'); };
  return <><div onClickCapture={barra} onSubmitCapture={barra}><MolduraLoja config={config} modo="real"><PaginaInicial c={{ ...c }} /><Rodape c={c} /></MolduraLoja></div><div className="demo-b"><span>Modelo {MODELOS[modelo].nome}, com peças de exemplo</span><Link className="bt p" href="/criar-conta">Criar a minha</Link><Link className="volta" href="/#modelos">Voltar</Link></div></>;
}
