'use client';
// Partes em 3D. O código pesado só é baixado quando a cena vai aparecer na tela.
import { useEffect, useRef, useState } from 'react';
import { FONTES, foto, type ConfigLoja, type Produto } from '@/lib/modelos';
import { real } from '@/lib/regras';
import { Icone } from '@/ui/icone';
import { lojaEscura } from './paleta';
import type { Giro as CenaGiro, Palco as CenaPalco } from '@/3d/cenas';

export const parado = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
let webgl: boolean | undefined;
export const temWebGL = () => (webgl ??= (() => { try { const c = document.createElement('canvas').getContext('webgl2'); c?.getExtension('WEBGL_lose_context')?.loseContext(); return !!c; } catch { return false; } })());
/** Espera o elemento chegar perto da tela e a página terminar o essencial. */
export function aoAparecer(el: Element, f: () => void) {
  const io = new IntersectionObserver(e => { if (e[0].isIntersecting) { io.disconnect(); ('requestIdleCallback' in window ? window.requestIdleCallback(f, { timeout: 1200 }) : setTimeout(f, 200)); } }, { rootMargin: '200px' });
  io.observe(el); return () => io.disconnect();
}

export function Giro({ produto: p, vivo }: { produto: Produto; vivo: boolean }) {
  const el = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!vivo || !p.peca3d || !el.current || !temWebGL()) return;
    let fim = false, cena: CenaGiro | undefined; const alvo = el.current;
    const solta = aoAparecer(alvo, async () => { try { const m = await import('@/3d/cenas'); if (fim) return; const c = await m.montarGiro(alvo, { peca: p.peca3d!, cor: p.cores[0].hex, cores: p.cores.map(x => x.hex), estampa: p.estampa3d, parado: parado() }); if (fim) c.destruir(); else cena = c; } catch (e) { console.warn('3D indisponível', e); } });
    return () => { fim = true; solta(); cena?.destruir(); };
  }, [vivo, p]);
  return <div className="lj-3d" ref={el}><img src={foto(p)} alt={p.nome} /></div>;
}

export function Palco({ lista, config, titulo, botao, base, vivo }: { lista: Produto[]; config: ConfigLoja; titulo: string; botao: string; base: string; vivo: boolean }) {
  const el = useRef<HTMLDivElement>(null), cena = useRef<CenaPalco | null>(null), [ind, setInd] = useState(0), [cor, setCor] = useState(0), p = lista[ind] || lista[0], fonte = (FONTES[config.fonte] || FONTES.onest).familia;
  const com3d = lista.filter(x => x.peca3d), chave = com3d.map(x => x.id).join();
  useEffect(() => {
    if (!vivo || !chave || !el.current || !temWebGL()) return;
    let fim = false; const alvo = el.current;
    const solta = aoAparecer(alvo, async () => {
      try {
        const m = await import('@/3d/cenas'); if (fim) return;
        const c = await m.montarPalco(alvo, { lista: com3d.map(x => ({ id: x.id, nome: x.nome, peca: x.peca3d!, cores: x.cores, estampa: x.estampa3d })), fonte, escuro: lojaEscura(config), parado: parado(), aoTrocar: x => { setInd(lista.findIndex(y => y.id === x.id)); setCor(0); } });
        if (fim) c.destruir(); else cena.current = c;
      } catch (e) { console.warn('3D indisponível', e); }
    });
    return () => { fim = true; solta(); cena.current?.destruir(); cena.current = null; };
  }, [vivo, chave, fonte, config.tema]); // eslint-disable-line
  if (!p) return null;
  const ir = (d: 1 | -1) => { if (cena.current) cena.current.ir(d); else { setInd(i => (i + d + lista.length) % lista.length); setCor(0); } };
  return (
    <div className="lj-podio" ref={el}>
      <div className="lj-salao" aria-hidden="true"><i /></div><img src={foto(p, cor)} alt={p.nome} /><h1 className="so-leitor">{titulo}</h1>
      <div className="lj-podio-t"><h2 data-p="nome">{p.nome}</h2><p data-p="preco">{real(p.preco)}</p><a className="lj-bt" href={`${base}/produto/${p.slug}`}>{botao}</a></div>
      <div className="lj-podio-c"><div className="lj-cores">{p.cores.map((c, i) => <button key={c.nome} onClick={() => { setCor(i); cena.current?.cor(i); }} aria-pressed={i === cor} aria-label={c.nome} style={{ '--c': c.hex } as React.CSSProperties} />)}</div></div>
      {lista.length > 1 && <div className="lj-podio-n"><button onClick={() => ir(-1)} aria-label="Peça anterior"><Icone n="esq" /></button><button onClick={() => ir(1)} aria-label="Próxima peça"><Icone n="dir" /></button></div>}
    </div>
  );
}

export function Contagem({ fim }: { fim: string }) {
  const [s, setS] = useState<number | null>(null);
  useEffect(() => { const f = () => setS(Math.max(0, Math.round((Date.parse(fim) - Date.now()) / 1000))); f(); const t = setInterval(f, 1000); return () => clearInterval(t); }, [fim]);
  if (s === 0) return null;
  const v = s === null ? ['--', '--', '--', '--'] : [Math.floor(s / 86400), Math.floor(s / 3600) % 24, Math.floor(s / 60) % 60, s % 60].map(n => String(n).padStart(2, '0'));
  return <div className="lj-conta" role="timer" aria-label="Tempo que falta">{['dias', 'horas', 'min', 'seg'].map((t, i) => <span key={t}><b>{v[i]}</b>{t}</span>)}</div>;
}
export function FormNovidades({ loja, vivo }: { loja: string; vivo: boolean }) {
  const [st, setSt] = useState<'' | 'indo' | 'ok' | 'erro'>('');
  if (st === 'ok') return <p role="status"><Icone n="certo" />E-mail cadastrado.</p>;
  return (
    <form onSubmit={async e => { e.preventDefault(); if (!vivo) return; const email = new FormData(e.currentTarget).get('email'); setSt('indo'); const r = await fetch('/api/loja/novidades', { method: 'POST', body: JSON.stringify({ loja, email }) }).catch(() => null); setSt(r?.ok ? 'ok' : 'erro'); }}>
      <label className="so-leitor" htmlFor="news">E-mail</label><input id="news" name="email" type="email" placeholder="seu@email.com" required autoComplete="email" /><button className="lj-bt" disabled={st === 'indo'}>Cadastrar</button>
      {st === 'erro' && <p role="alert">Não deu para cadastrar agora. Tente de novo.</p>}
    </form>
  );
}
