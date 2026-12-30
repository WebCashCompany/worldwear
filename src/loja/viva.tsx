'use client';
// Capa viva: o nome da loja em letras gigantes que incham com o dedo, atrás da peça recortada.
import Link from 'next/link';
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { real } from '@/lib/regras';
import { caminho, equilibrar, larguraDe, linhas, sobras } from '@/lib/viva';
import { Icone } from '@/ui/icone';
import type { PecaViva } from './tons';

const pequena = (s: string) => s.replace(/-g\.webp$/, '-p.webp'), DUAS = [[11, 3], [5, 4]] as const; // letras por linha: tela larga e celular

function Letras({ palavra }: { palavra: string }) {
  return <>{DUAS.map(([n, max], k) => <div key={k} className={`lj-v-l ${k ? 'fina' : 'larga'}`} data-l={k} aria-hidden="true">{linhas(palavra, n, max).map((l, i) => { const g = Array(l.length).fill(0.2), { y0, y1 } = sobras(l); return <svg key={`${l}${i}`} data-t={l} viewBox={`0 ${y0} ${larguraDe(l, g).toFixed(0)} ${y1 - y0}`} preserveAspectRatio="none"><path d={caminho(l, g)} /></svg>; })}</div>)}</>;
}

/** Palco da capa. Sem `ficha`, mostra nome, preço e botão da peça da vez. */
export function Viva({ palavra, pecas, botao = 'Comprar', vivo, passeio, real: naLoja, ficha, titulo }: { passeio?: boolean; palavra: string; pecas: PecaViva[]; botao?: string; vivo: boolean; real?: boolean; ficha?: ReactNode; titulo?: ReactNode }) {
  const el = useRef<HTMLDivElement>(null), motor = useRef<Motor | null>(null), [ind, setInd] = useState(0), [tocou, setTocou] = useState(false), p = pecas[ind] || pecas[0], chave = JSON.stringify(pecas);
  useEffect(() => { if (!vivo || !el.current) return; const m = criarMotor(el.current, pecas, i => setInd(i), () => setTocou(true), passeio); motor.current = m; return () => { m.destruir(); motor.current = null; }; }, [vivo, chave]); // eslint-disable-line
  useEffect(() => { motor.current?.reler(); }, [palavra]);
  const ir = (i: number, s?: 1 | -1) => (motor.current ? motor.current.ir(i, s) : setInd((i + pecas.length) % pecas.length));
  if (!p) return null;
  const Elo = naLoja ? Link : 'a', elo = { href: p.href || '#', ...(naLoja && { prefetch: false }) };
  return (
    <div className={`lj-viva ${ficha ? 'propria' : ''}`} ref={el}>
      <i className="lj-v-campo" /><i className="lj-v-campo nova" />
      <div className="lj-v-cena"><Letras palavra={palavra} />
        <div className="lj-v-m">{pecas.map((x, i) => <img key={x.id} src={i ? undefined : x.recorte?.src || x.foto} data-src={x.recorte?.src || x.foto} alt={i === ind ? x.nome : ''} className={x.recorte ? (x.recorte.pe ? 'rec-pe' : 'rec-solta') : 'rec-foto'} style={{ '--r': x.recorte?.r || 0.75, visibility: i ? 'hidden' : undefined } as CSSProperties} draggable={false} fetchPriority={i ? undefined : 'high'} decoding="async" />)}</div></div>
      {titulo || <h1 className="so-leitor">{palavra}</h1>}
      <div className="lj-v-pe">{ficha || <div className="lj-v-f" aria-live={tocou ? 'polite' : 'off'}><h2><Elo {...elo}>{p.nome}</Elo></h2>{p.preco !== undefined && <p>{p.antigo ? <s>{real(p.antigo)}</s> : null} {real(p.preco)}</p>}<Elo {...elo} className="lj-v-bt">{botao}</Elo></div>}
        {pecas.length > 1 && <div className="lj-v-n"><div className="lj-v-minis" role="group" aria-label="Peças da capa">{pecas.map((x, i) => <button key={x.id} type="button" onClick={() => ir(i)} aria-pressed={i === ind} aria-label={x.nome} style={{ background: x.campo }}><img src={x.recorte ? pequena(x.recorte.src) : pequena(x.foto)} className={x.recorte ? '' : 'rec-foto'} alt="" loading="lazy" decoding="async" /></button>)}</div>
          <button type="button" onClick={() => ir(ind - 1, -1)} aria-label="Peça anterior"><Icone n="esq" /></button><button type="button" onClick={() => ir(ind + 1, 1)} aria-label="Próxima peça"><Icone n="dir" /></button></div>}</div>
    </div>
  );
}

/* ---------- movimento ----------
   Com as animações do aparelho desligadas (calmo), nada se mexe sozinho nem desliza: as letras só respondem à pessoa e a peça troca com um esmaecer. */
type Motor = { ir: (i: number, s?: 1 | -1) => void; reler: () => void; destruir: () => void };
type Linha = { svg: SVGSVGElement; path: SVGPathElement; t: string; y0: number; alt: number; ew: number; eh: number };
function criarMotor(el: HTMLDivElement, pecas: PecaViva[], aoTrocar: (i: number) => void, aoTocar: () => void, passeio?: boolean): Motor {
  const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches, dedo = matchMedia('(pointer: coarse)').matches, cena = el.querySelector<HTMLElement>('.lj-v-cena')!, alvo = el.closest<HTMLElement>('.lj-v1') || el, [fundo, nova] = [...el.querySelectorAll<HTMLElement>('.lj-v-campo')], n = pecas.length;
  const fotos = [...el.querySelectorAll<HTMLImageElement>('.lj-v-m img')].map((m, i) => ({ m, x: i ? 2 : 0, para: 0, ativa: !i })), limpa = new AbortController(), o = { signal: limpa.signal, passive: true };
  let ls: Linha[] = [], W = 1, H = 1, i = 0, mx = 0.5, my = 0.5, sx = 0.5, sy = 0.5, onda = 9, lado = 1, puxa = 0, pega: { x: number; y: number; id: number; vai: boolean } | null = null, quadro = 0, antes = 0, ate = 0, mexeu = -9e9, visivel = false, solta = 0, volta = 0, dadas = 0, pulo = false;

  const carrega = (k: number) => { const f = fotos[(k + n) % n]?.m; if (f && !f.getAttribute('src')) f.src = f.dataset.src!; };
  const mede = () => { W = cena.clientWidth || 1; H = cena.clientHeight || 1; for (const l of ls) { const r = l.svg.getBoundingClientRect(); l.ew = r.width; l.eh = r.height; } acorda(1200); };
  const reler = () => { ls = [...el.querySelectorAll<SVGSVGElement>('.lj-v-l svg')].map(svg => { const t = svg.dataset.t!, s = sobras(t); return { svg, path: svg.firstElementChild as SVGPathElement, t, y0: s.y0, alt: s.y1 - s.y0, ew: 0, eh: 0 }; }); mede(); };
  /** Só desenha enquanto há o que mover. Parado, não gasta bateria. */
  const acorda = (ms: number) => { ate = Math.max(ate, performance.now() + ms); if (!quadro && visivel) { antes = performance.now(); quadro = requestAnimationFrame(passo); } };

  function passo(t: number) {
    quadro = 0; const dt = Math.min(0.05, (t - antes) / 1000); if (dedo && !pega && onda > 2 && (pulo = !pulo)) { quadro = requestAnimationFrame(passo); return; } antes = t; // no celular parado, metade dos quadros
    const k = 1 - Math.exp(-dt * 6), sozinho = t - mexeu > 2600; if (sozinho && calmo) { mx = my = 0.5; } else if (sozinho) { const resta = Math.min(1, Math.max(0, (ate - t) / 1500)); mx = 0.5 + Math.sin(t * 0.00055) * 0.42 * resta; my = 0.5 + Math.sin(t * 0.0004) * 0.2 * resta; }
    const solto = calmo ? 0 : 1, dx = (mx - sx) * k, dy = (my - sy) * k; sx += dx; sy += dy; onda += dt * 1.5; let anda = Math.abs(dx) + Math.abs(dy) > 0.0002 || onda < 1.6 || !!pega;
    for (const l of ls) {
      if (!l.ew || !l.eh) continue; const m = l.t.length, fina = larguraDe(l.t, Array(m).fill(0)), larga = larguraDe(l.t, Array(m).fill(1)), quer = Math.min(larga * 0.92, Math.max(fina * 1.28, (l.ew * l.alt) / l.eh));
      const g = equilibrar(l.t, Array.from({ length: m }, (_, j) => { const c = (j + 0.5) / m, q = lado > 0 ? 1.25 - onda : onda - 0.25; return Math.exp(-(((c - sx) / 0.17) ** 2)) * 0.62 + Math.exp(-(((c - q) / 0.14) ** 2)) * 1; }), quer);
      l.svg.setAttribute('viewBox', `0 ${l.y0} ${larguraDe(l.t, g).toFixed(1)} ${l.alt}`); l.path.setAttribute('d', caminho(l.t, g));
    }
    for (const f of fotos) {
      const p = f.ativa ? f.para + puxa * 0.6 : f.para, d = (p - f.x) * (1 - Math.exp(-dt * (f.ativa ? 5.2 : 4.2))); f.x += d; if (Math.abs(d) > 0.0004) anda = true;
      if (!f.ativa && Math.abs(f.x) > 1.05) { f.m.style.visibility = 'hidden'; continue; }
      f.m.style.transform = `translate3d(calc(-50% + ${(f.x * W + (sx - 0.5) * W * 0.03 * solto).toFixed(1)}px),${((sy - 0.5) * 10 * solto).toFixed(1)}px,0) rotate(${(f.x * 5).toFixed(2)}deg)`;
    }
    if (visivel && (anda || t < ate)) quadro = requestAnimationFrame(passo);
  }
  const pinta = (p: PecaViva) => { alvo.style.setProperty('--letra', p.letra); alvo.style.setProperty('--tinta', p.tinta); alvo.style.setProperty('--campo', p.campo); };
  const ir = (q: number, s?: 1 | -1) => {
    q = (q + n) % n; if (q === i) return; const v = s || ((q - i + n) % n <= n / 2 ? 1 : -1), de = pecas[i], p = pecas[q], f = fotos[q]; carrega(q); carrega(q + v);
    for (const y of fotos) { y.ativa = false; y.para = -v * 1.2; } f.ativa = true; f.para = 0; f.x = calmo ? 0 : v * 1.2; f.m.style.visibility = 'visible'; i = q;
    if (calmo) { for (const y of fotos) if (y !== f) { y.x = 2; y.m.style.visibility = 'hidden'; } f.m.style.transform = ''; f.m.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 320, easing: 'ease-out' }); fundo.animate([{ background: de.campo }, { background: p.campo }], { duration: 320 }); fundo.style.background = p.campo; }
    else { fundo.style.background = de.campo; nova.style.background = p.campo; nova.getAnimations().forEach(a => a.cancel()); const c = v > 0 ? '100%' : '0%', a = nova.animate([{ clipPath: `circle(0% at ${c} 65%)` }, { clipPath: `circle(150% at ${c} 65%)` }], { duration: 900, easing: 'cubic-bezier(.65,0,.2,1)', fill: 'forwards' }); a.onfinish = () => { fundo.style.background = p.campo; a.cancel(); }; }
    onda = 0; lado = v; acorda(2600);
    pinta(p); aoTrocar(q);
  };

  // Uma volta sozinha pelas peças. Para de vez no primeiro toque, clique ou tecla da pessoa.
  const segue = (ms: number) => { clearTimeout(volta); if (passeio && !calmo && n > 1 && dadas < n) volta = window.setTimeout(() => { const f = fotos[(i + 1) % n].m; if (!visivel || document.hidden || !(f.complete && f.naturalWidth)) { carrega(i + 1); return segue(900); } dadas++; ir(i + 1, 1); segue(4600); }, ms); };
  const pare = () => { if (dadas <= n) { dadas = n + 1; clearTimeout(volta); aoTocar(); } }; for (const t of ['pointerdown', 'keydown', 'focusin'] as const) el.addEventListener(t, pare, o); el.querySelector('.lj-v-pe')?.addEventListener('pointerenter', pare, o); segue(4200);

  const io = new IntersectionObserver(([e]) => { visivel = e.isIntersecting; alvo.classList.toggle('passou', !visivel && e.boundingClientRect.top < 0); if (visivel) acorda(calmo ? 1 : 9000); else { cancelAnimationFrame(quadro); quadro = 0; } });
  const rolou = new IntersectionObserver(([e]) => alvo.classList.toggle('rolou', !e.isIntersecting && e.boundingClientRect.top < 0), { rootMargin: '0px' }), marca = document.createElement('i'); marca.className = 'lj-v-marca'; el.prepend(marca);
  const ro = new ResizeObserver(mede); pinta(pecas[0]); fundo.style.background = pecas[0].campo;
  if (n > 1) solta = window.setTimeout(() => { carrega(1); carrega(-1); }, 1500);
  el.addEventListener('pointermove', e => { const r = cena.getBoundingClientRect(); mx = (e.clientX - r.left) / r.width; my = (e.clientY - r.top) / r.height; mexeu = performance.now(); if (pega) { const d = e.clientX - pega.x; if (!pega.vai && Math.abs(d) > 8 && Math.abs(d) > Math.abs(e.clientY - pega.y)) { pega.vai = true; cena.setPointerCapture?.(pega.id); } if (pega.vai && !calmo) puxa = d / r.width; } acorda(3200); }, o);
  el.addEventListener('pointerleave', () => { if (!pega) mexeu = performance.now() - 2000; }, o);
  let x0 = 0, y0 = 0; cena.addEventListener('pointerdown', e => { if (e.button) return; x0 = e.clientX; y0 = e.clientY; pega = { x: e.clientX, y: e.clientY, id: e.pointerId, vai: false }; }, o);
  const larga = (e: PointerEvent) => { if (!pega) return; const d = (e.clientX - x0) / W; pega = null; puxa = 0; if (n > 1 && e.type === 'pointerup' && Math.abs(d) > 0.09 && Math.abs(e.clientX - x0) > Math.abs(e.clientY - y0)) ir(i + (d < 0 ? 1 : -1), d < 0 ? 1 : -1); acorda(1500); };
  addEventListener('pointerup', larga, o); addEventListener('pointercancel', larga, o);
  ro.observe(cena); io.observe(el); rolou.observe(marca); reler();
  return { ir, reler, destruir: () => { limpa.abort(); cancelAnimationFrame(quadro); quadro = -1; clearTimeout(solta); clearTimeout(volta); io.disconnect(); ro.disconnect(); rolou.disconnect(); marca.remove(); alvo.classList.remove('passou', 'rolou'); } };
}
