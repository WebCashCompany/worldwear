'use client';
// Partes vivas do site: o nome digitado vira a capa, aparece nas lojas de exemplo e na camiseta em 3D.
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { createContext, useContext, useDeferredValue, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { EXEMPLOS_VIVA, MODELOS, novaConfig } from '@/lib/modelos';
import { DOMINIO, slugInvalido, slugLoja } from '@/lib/regras';
import { parado, temWebGL } from '@/loja/tres';
import { montarPecas, tonsCss } from '@/loja/tons';
import { Viva } from '@/loja/viva';
import { Miniatura } from '@/ui/mini';
import type { Arara } from '@/3d/arara';

const Nome = createContext<{ nome: string; setNome: (n: string) => void }>({ nome: '', setNome: () => {} });
export function ProvedorNome({ children }: { children: ReactNode }) { const [nome, setNome] = useState(''); return <Nome.Provider value={useMemo(() => ({ nome, setNome }), [nome])}>{children}</Nome.Provider>; }
const EXEMPLO = 'Brumodas', usarNome = () => useDeferredValue(useContext(Nome).nome.trim() || EXEMPLO);

const PECAS = [
  { peca: 'camiseta', cor: '#fbf7f5', estampa: '#d9122a', cores: ['#d9122a', '#3a0717', '#fbf7f5'], giro: -0.12 }, { peca: 'vestido', cor: '#d9122a', cores: ['#3a0717', '#2b4bf2', '#d9122a'] }, { peca: 'jaqueta', cor: '#3a0717', cores: ['#5e6448', '#26222a', '#3a0717'], giro: 0.3 }, { peca: 'saia', cor: '#fbe3ea', cores: ['#d9122a', '#b7a3d6', '#fbe3ea'], giro: 0.2 },
  { peca: 'bolsa', cor: '#d9122a', estampa: '#ffffff', cores: ['#2b4bf2', '#3a0717', '#d9122a'], giro: -0.22 }, { peca: 'calca', cor: '#6d86ab', cores: ['#3a0717', '#d8c7ac', '#6d86ab'], giro: 0.25 }, { peca: 'moletom', cor: '#f7f1f3', estampa: '#3a0717', cores: ['#d9122a', '#a9a8ad', '#f7f1f3'], giro: -0.2 }, { peca: 'regata', cor: '#b7a3d6', cores: ['#fbf7f5', '#d9122a', '#b7a3d6'], giro: 0.3 }];
const CAPA = novaConfig('viva', EXEMPLO), NA_CAPA = montarPecas(CAPA.secoes[0], CAPA, EXEMPLOS_VIVA, '');
export function Abertura({ logado, children }: { logado: boolean; children: ReactNode }) {
  const r = useRouter(), { nome, setNome } = useContext(Nome), palavra = usarNome(), slug = slugLoja(nome.trim() || EXEMPLO), er = nome ? slugInvalido(slug) : '';
  const enviar = (e: React.FormEvent) => { e.preventDefault(); if (nome && er) return document.getElementById('nome-loja')?.focus(); try { if (nome.trim()) sessionStorage.setItem('cw-nome', nome.trim()); } catch { /* segue sem o nome */ } r.push(logado ? `/primeiro-acesso${nome.trim() ? `?nome=${encodeURIComponent(nome.trim())}` : ''}` : '/criar-conta'); };
  return (
    <div className="abre lj-v1" style={tonsCss(NA_CAPA[0])}>{children}<section aria-label="Comece pela sua marca"><Viva palavra={palavra} pecas={NA_CAPA} vivo passeio titulo={<span />} ficha={
      <div className="abre-t"><h1 className="dis">Digite o nome. Sua loja já tem capa.</h1>
        <form noValidate onSubmit={enviar}><label htmlFor="nome-loja" className="so-leitor">Nome da sua loja</label><div className="campo-loja"><input id="nome-loja" maxLength={24} autoComplete="off" placeholder="Nome da sua loja" value={nome} onChange={e => setNome(e.target.value)} aria-describedby="ender" /><button className="bt">Criar minha loja</button></div><p className="ender" id="ender" aria-live="polite">{er ? <b>{er}</b> : <>Seu endereço: <b>{slug}.{DOMINIO}</b></>}</p></form></div>} /></section></div>
  );
}
/** Arara com as peças em 3D. Só carrega quando a pessoa está chegando nela. */
export function Provador() {
  const nome = usarNome(), el = useRef<HTMLDivElement>(null), arara = useRef<Arara | null>(null), atual = useRef(nome), [pronta, setPronta] = useState(false);
  useEffect(() => { atual.current = nome; arara.current?.nomear(nome); }, [nome]);
  useEffect(() => {
    if (!temWebGL() || !el.current) return; let vivo = true;
    const inicia = async () => { try { const m = await import('@/3d/arara'); if (!vivo || !el.current) return; const a = await m.montarArara(el.current, { nome: atual.current, parado: parado(), pecas: PECAS.filter(p => innerWidth >= 700 || ['camiseta', 'vestido', 'bolsa', 'regata'].includes(p.peca)) }); if (!vivo) return a.destruir(); arara.current = a; a.nomear(atual.current); setPronta(true); } catch (e) { console.warn('Arara 3D indisponível', e); } };
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); inicia(); } }, { rootMargin: '500px 0px' }); io.observe(el.current);
    return () => { vivo = false; io.disconnect(); arara.current?.destruir(); arara.current = null; };
  }, []);
  return <div id="arara" ref={el}>{!pronta && <img className="foto-arara" src="/fotos/grupo-1.webp" alt="Jaqueta, vestido, camiseta e calça à venda" loading="lazy" />}</div>;
}
export function Modelos() {
  const n = usarNome(), [m, setM] = useState('viva'), c = useMemo(() => novaConfig(m, n), [m, n]), l = Object.entries(MODELOS).filter(([k]) => k !== 'zero');
  const tecla = (e: React.KeyboardEvent) => { const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key]; if (!d) return; e.preventDefault(); const k = l[(l.findIndex(x => x[0] === m) + d + l.length) % l.length][0]; setM(k); document.getElementById(`aba-${k}`)?.focus(); };
  return <div className="modelos"><div className="lista-m" role="tablist" aria-label="Modelos de loja" onKeyDown={tecla}>{l.map(([k, x]) => <button key={k} id={`aba-${k}`} role="tab" aria-selected={m === k} tabIndex={m === k ? 0 : -1} aria-controls="mold" onClick={() => setM(k)}><b>{x.nome}{x.trid && <small>3D</small>}</b><span>{x.frase}</span></button>)}</div><div id="mold" role="tabpanel" aria-labelledby={`aba-${m}`}><Miniatura config={c}><Link className="bt" href={`/demo/${m}?nome=${encodeURIComponent(n)}`}>Abrir esta loja</Link></Miniatura></div></div>;
}
const TONS = [['#b3245e', 'Pink'], ['#0b5d57', 'Verde petróleo'], ['#2b4bf2', 'Azul'], ['#c2410c', 'Laranja'], ['#4c2a85', 'Roxo'], ['#26222a', 'Preto']];
export function Pintar() {
  const n = usarNome(), [cor, setCor] = useState(TONS[0][0]), c = useMemo(() => ({ ...novaConfig('vitrine', n), cor }), [n, cor]);
  return <div className="miolo editar"><div><h2 className="dis t2">Mande o logo. A loja veste as cores dele.</h2><p>O editor lê o logo, sugere as cores e avisa quando um texto fica difícil de ler. Você muda fontes, seções e fotos vendo o resultado na hora.</p><div className="pintar" role="group" aria-label="Testar cores">{TONS.map(([k, t]) => <button key={k} onClick={() => setCor(k)} aria-pressed={cor === k} aria-label={t} style={{ '--c': k } as React.CSSProperties} />)}</div></div><Miniatura config={c} largura={1180} /></div>;
}
