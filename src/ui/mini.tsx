'use client';
// Miniatura viva: desenha a loja no tamanho real e reduz para caber na moldura.
import { memo, useEffect, useRef, type ReactNode } from 'react';
import { REGRAS_EXEMPLO, exemplosDe, type ConfigLoja, type Produto } from '@/lib/modelos';
import { MolduraLoja, PaginaInicial, Rodape, type CtxLoja } from '@/loja/secoes';

export const Miniatura = memo(function Miniatura({ config, produtos, largura = 1280, children }: { config: ConfigLoja; produtos?: Produto[]; largura?: number; children?: ReactNode }) {
  const m = useRef<HTMLDivElement>(null), lona = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = m.current!, aj = () => { const w = el.clientWidth; if (!w) return; const base = w < 520 && largura > 900 && el.clientHeight > 300 ? 390 : largura; lona.current!.style.width = `${base}px`; lona.current!.style.transform = `scale(${w / base})`; };
    const ro = new ResizeObserver(aj); ro.observe(el); aj(); return () => ro.disconnect();
  }, [largura]);
  const c: CtxLoja = { id: 'exemplo', config, produtos: produtos || exemplosDe(config), regras: REGRAS_EXEMPLO, base: '', modo: 'mini', cartao: true };
  return <div className="moldura" ref={m}><div className="lona" ref={lona} aria-hidden="true" inert style={{ width: largura }}><MolduraLoja config={config} modo="mini"><PaginaInicial c={c} /><Rodape c={c} /></MolduraLoja></div>{children}</div>;
});
