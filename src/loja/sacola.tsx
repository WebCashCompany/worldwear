'use client';
// Sacola do comprador: fica no aparelho dele. Preço e estoque são conferidos de novo no servidor ao comprar.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { real } from '@/lib/regras';
import { Icone } from '@/ui/icone';

export type ItemSacola = { produto_id: string; slug: string; nome: string; cor: string; tam: string; foto: string; preco: number; qtd: number; max: number };
type Sacola = { itens: ItemSacola[]; pronta: boolean; total: number; quantos: number; adicionar(i: ItemSacola): string; mudar(n: number, qtd: number): void; trocar(l: ItemSacola[]): void; abrir(): void };
const vazia: Sacola = { itens: [], pronta: false, total: 0, quantos: 0, adicionar: () => '', mudar: () => {}, trocar: () => {}, abrir: () => {} };
const Ctx = createContext<Sacola>(vazia);
export const useSacola = () => useContext(Ctx);

export function ProvedorSacola({ loja, base, gratis, aberta, children }: { loja: string; base: string; gratis: number; aberta: boolean; children: ReactNode }) {
  const [itens, setItens] = useState<ItemSacola[]>([]), [pronta, setPronta] = useState(false), dlg = useRef<HTMLDialogElement>(null), router = useRouter(), rota = usePathname(), chave = `cw-sacola-${loja}`;
  const [vista, setVista] = useState(false);
  useEffect(() => { try { const l = JSON.parse(localStorage.getItem(chave) || '[]'); if (Array.isArray(l)) setItens(l); } catch { /* sem armazenamento */ } setPronta(true); }, [chave]);
  const gravar = useCallback((l: ItemSacola[]) => { setItens(l); try { localStorage.setItem(chave, JSON.stringify(l)); } catch { /* vale só nesta visita */ } }, [chave]);
  const abrir = useCallback(() => { dlg.current?.showModal(); requestAnimationFrame(() => setVista(true)); }, []);
  const fechar = useCallback(() => { setVista(false); dlg.current?.close(); }, []);
  useEffect(() => { fechar(); }, [rota, fechar]);
  useEffect(() => {
    try { const k = `cw-visita-${loja}`; if (sessionStorage.getItem(k)) return; sessionStorage.setItem(k, '1'); } catch { return; }
    fetch('/api/loja/visita', { method: 'POST', body: JSON.stringify({ loja }), keepalive: true }).catch(() => {});
  }, [loja]);
  const v = useMemo<Sacola>(() => ({
    itens, pronta, abrir, trocar: gravar, total: itens.reduce((a, i) => a + i.preco * i.qtd, 0), quantos: itens.reduce((a, i) => a + i.qtd, 0),
    adicionar(n) {
      const j = itens.findIndex(i => i.produto_id === n.produto_id && i.cor === n.cor && i.tam === n.tam), ja = itens[j]?.qtd || 0;
      if (ja >= n.max) return `Só há ${n.max} em estoque, e ${n.max > 1 ? 'todas já estão' : 'ela já está'} na sua sacola.`;
      gravar(j < 0 ? [...itens, n] : itens.map((i, x) => (x === j ? { ...n, qtd: ja + 1 } : i))); abrir(); return '';
    },
    mudar(n, qtd) { gravar(qtd < 1 ? itens.filter((_, x) => x !== n) : itens.map((i, x) => (x === n ? { ...i, qtd: Math.min(qtd, i.max) } : i))); },
  }), [itens, pronta, abrir, gravar]);
  const falta = gratis - v.total;
  return (
    <Ctx.Provider value={v}>
      {children}
      <dialog ref={dlg} className={`lj-cobre ${vista ? 'abre' : ''}`} aria-label="Sacola" onClose={() => setVista(false)} onClick={e => e.target === e.currentTarget && fechar()}>
        <div className="lj-gav">
          <header><h2>Sacola</h2><button onClick={fechar} aria-label="Fechar sacola"><Icone n="fecha" /></button></header>
          {!itens.length ? <div className="lj-feito"><Icone n="sacola" t={44} /><h3>Sua sacola está vazia</h3><button className="lj-bt" onClick={fechar}>Escolher peças</button></div> : <>
            <ul className="lj-itens">{itens.map((i, n) => (
              <li key={i.produto_id + i.cor + i.tam}><img src={i.foto} alt="" /><div><b>{i.nome}</b><span>{i.cor}, {i.tam}</span>
                <div className="lj-qt"><button aria-label={`Diminuir ${i.nome}`} onClick={() => v.mudar(n, i.qtd - 1)}>{i.qtd > 1 ? '−' : <Icone n="lixo" t={16} />}</button><span>{i.qtd}</span><button aria-label={`Aumentar ${i.nome}`} disabled={i.qtd >= i.max} onClick={() => v.mudar(n, i.qtd + 1)}>+</button></div></div><b>{real(i.preco * i.qtd)}</b></li>))}</ul>
            <div className="lj-res">
              {gratis > 0 && <p className="lj-gratis">{falta > 0 ? `Faltam ${real(falta)} para o frete grátis` : 'Você ganhou o frete econômico'}<i style={{ '--v': `${Math.min(100, (v.total / gratis) * 100)}%` } as React.CSSProperties} /></p>}
              <p className="lj-tot">Peças <b>{real(v.total)}</b></p>
              {aberta ? <button className="lj-bt cheio" onClick={() => router.push(`${base}/comprar`)}>Ir para a entrega</button> : <p>Esta loja ainda está ligando a forma de pagamento. Fale com ela para comprar.</p>}
            </div></>}
        </div>
      </dialog>
    </Ctx.Provider>
  );
}
export function BotaoSacola() {
  const s = useSacola();
  return <button className="lj-sac" onClick={s.abrir} aria-label={s.quantos ? `Sacola com ${s.quantos} ${s.quantos > 1 ? 'itens' : 'item'}` : 'Sacola'}><Icone n="sacola" t={22} /><b>{s.quantos || ''}</b></button>;
}
