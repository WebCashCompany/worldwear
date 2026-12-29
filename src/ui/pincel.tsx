'use client';
// Correção do recorte à mão: a pessoa pinta o que fica, apaga o que sobra ou contorna a peça inteira.
import { useEffect, useRef, useState } from 'react';
import type { Recorte } from '@/lib/modelos';
import { avisar } from './avisos';
import { Icone } from './icone';
import { recortarFoto } from './recorte';

type Modo = 'apagar' | 'pintar' | 'contorno';
const MODOS: [Modo, string, string][] = [['apagar', 'Apagar', 'Passe sobre o que sobrou do fundo.'], ['pintar', 'Trazer de volta', 'Passe sobre a parte da peça que sumiu.'], ['contorno', 'Contornar', 'Dê a volta na peça e solte. O que ficar dentro volta.']];
const abre = (src: string) => new Promise<HTMLImageElement>((ok, mau) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => mau(new Error('A foto não abriu. Tente de novo.')); i.src = src; });
const tela = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')!] as const; };

export function Pincel({ foto, recorte, fundo, fechar }: { foto: string; recorte: Recorte | null; fundo: string; fechar: (r?: Recorte) => void }) {
  const dlg = useRef<HTMLDialogElement>(null), cv = useRef<HTMLCanvasElement>(null), caixa = useRef<HTMLDivElement>(null), [modo, setModo] = useState<Modo>(recorte ? 'apagar' : 'contorno'), [tam, setTam] = useState(28), [pronto, setPronto] = useState(false), [indo, setIndo] = useState(false), [passos, setPassos] = useState(0), [zoom, setZoom] = useState(1);
  const e = useRef({ modo, tam, w: 0, h: 0, zoom: 1, x: 0, y: 0, foto: null as HTMLImageElement | null, m: null as null | ReturnType<typeof tela>, veu: null as null | ReturnType<typeof tela>, volta: [] as ImageData[], traco: [] as [number, number][], dedos: new Map<number, [number, number]>(), pinca: null as null | { d: number; z: number; cx: number; cy: number; x: number; y: number }, quadro: 0 }).current;
  e.modo = modo; e.tam = tam;
  const desenha = () => { if (e.quadro) return; e.quadro = requestAnimationFrame(() => {
    e.quadro = 0; const c = cv.current?.getContext('2d'); if (!c || !e.foto || !e.m || !e.veu) return; const [, v] = e.veu; c.drawImage(e.foto, 0, 0, e.w, e.h);
    v.globalCompositeOperation = 'source-over'; v.clearRect(0, 0, e.w, e.h); v.globalAlpha = 0.82; v.fillStyle = fundo; v.fillRect(0, 0, e.w, e.h); v.globalAlpha = 1; v.globalCompositeOperation = 'destination-out'; v.drawImage(e.m[0], 0, 0); c.drawImage(e.veu[0], 0, 0);
    if (e.modo === 'contorno' && e.traco.length > 1) { for (const [cor, l] of [['#fff', 6], ['#17151a', 2.5]] as const) { c.strokeStyle = cor; c.lineWidth = (l * e.w) / (cv.current!.getBoundingClientRect().width || e.w); c.lineJoin = 'round'; c.beginPath(); e.traco.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke(); } }
  }); };
  const encaixa = () => { const c = caixa.current, t = cv.current; if (!c || !t || !e.w) return; const k = Math.min(c.clientWidth / e.w, c.clientHeight / e.h), w = e.w * k, h = e.h * k, mx = Math.max(0, (w * e.zoom - c.clientWidth) / 2), my = Math.max(0, (h * e.zoom - c.clientHeight) / 2); e.x = Math.max(-mx, Math.min(mx, e.x)); e.y = Math.max(-my, Math.min(my, e.y)); t.style.width = `${w}px`; t.style.height = `${h}px`; t.style.transform = `translate(-50%,-50%) translate(${e.x}px,${e.y}px) scale(${e.zoom})`; };
  const amplia = (z: number) => { e.zoom = Math.max(1, Math.min(6, z)); if (e.zoom === 1) e.x = e.y = 0; setZoom(e.zoom); encaixa(); };
  useEffect(() => {
    dlg.current?.showModal(); let vivo = true;
    (async () => { try {
      const [f, r] = await Promise.all([abre(foto), recorte ? abre(recorte.src) : null]); if (!vivo) return; const k = Math.min(1, 1400 / Math.max(f.naturalWidth, f.naturalHeight)); e.w = Math.round(f.naturalWidth * k); e.h = Math.round(f.naturalHeight * k); e.foto = f; e.m = tela(e.w, e.h); e.veu = tela(e.w, e.h);
      if (r && recorte) { const [x, y, w, h] = recorte.caixa; e.m[1].drawImage(r, x * e.w, y * e.h, w * e.w, h * e.h); e.m[1].globalCompositeOperation = 'source-in'; e.m[1].fillStyle = '#fff'; e.m[1].fillRect(0, 0, e.w, e.h); e.m[1].globalCompositeOperation = 'source-over'; }
      cv.current!.width = e.w; cv.current!.height = e.h; encaixa(); desenha(); setPronto(true);
    } catch (x) { avisar((x as Error).message, 'alerta'); fechar(); } })();
    const ro = new ResizeObserver(encaixa); ro.observe(caixa.current!); return () => { vivo = false; ro.disconnect(); cancelAnimationFrame(e.quadro); };
  }, []); // eslint-disable-line
  const ponto = (ev: React.PointerEvent): [number, number] => { const r = cv.current!.getBoundingClientRect(); return [((ev.clientX - r.left) / r.width) * e.w, ((ev.clientY - r.top) / r.height) * e.h]; };
  const guarda = () => { e.volta.push(e.m![1].getImageData(0, 0, e.w, e.h)); if (e.volta.length > 8) e.volta.shift(); setPassos(e.volta.length); };
  const desfaz = () => { const i = e.volta.pop(); if (!i) return; e.m![1].putImageData(i, 0, 0); setPassos(e.volta.length); desenha(); };
  const risca = (a: [number, number], b: [number, number]) => { const c = e.m![1], r = (e.tam * e.w) / cv.current!.getBoundingClientRect().width; c.save(); c.globalCompositeOperation = e.modo === 'apagar' ? 'destination-out' : 'source-over'; c.strokeStyle = c.shadowColor = '#fff'; c.lineCap = 'round'; c.lineWidth = r * 0.86; c.shadowBlur = r * 0.12; c.beginPath(); c.moveTo(...a); c.lineTo(b[0] + 0.01, b[1]); c.stroke(); c.restore(); };
  const desce = (ev: React.PointerEvent) => {
    if (!pronto || indo || ev.button) return; ev.currentTarget.setPointerCapture(ev.pointerId); e.dedos.set(ev.pointerId, [ev.clientX, ev.clientY]);
    if (e.dedos.size === 2) { const [a, b] = [...e.dedos.values()]; if (e.traco.length) { if (e.modo !== 'contorno') desfaz(); e.traco = []; } e.pinca = { d: Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, z: e.zoom, cx: (a[0] + b[0]) / 2, cy: (a[1] + b[1]) / 2, x: e.x, y: e.y }; return desenha(); }
    if (e.dedos.size > 2) return; const p = ponto(ev); e.traco = [p]; if (e.modo !== 'contorno') { guarda(); risca(p, p); } desenha();
  };
  const move = (ev: React.PointerEvent) => {
    if (!e.dedos.has(ev.pointerId)) return; e.dedos.set(ev.pointerId, [ev.clientX, ev.clientY]);
    if (e.pinca) { if (e.dedos.size < 2) return; const [a, b] = [...e.dedos.values()], q = e.pinca; e.x = q.x + (a[0] + b[0]) / 2 - q.cx; e.y = q.y + (a[1] + b[1]) / 2 - q.cy; return amplia((q.z * Math.hypot(a[0] - b[0], a[1] - b[1])) / q.d); }
    if (!e.traco.length) return; const p = ponto(ev); if (e.modo !== 'contorno') risca(e.traco.at(-1)!, p); e.traco.push(p); desenha();
  };
  const sobe = (ev: React.PointerEvent) => {
    if (!e.dedos.delete(ev.pointerId)) return; if (e.pinca) { if (!e.dedos.size) e.pinca = null; return; }
    if (e.modo === 'contorno' && e.traco.length > 8) { guarda(); const c = e.m![1]; c.fillStyle = '#fff'; c.beginPath(); e.traco.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.fill(); setModo('apagar'); }
    e.traco = []; desenha();
  };
  const salvar = async () => {
    setIndo(true); try { const [c, x] = tela(e.w, e.h); x.fillStyle = '#000'; x.fillRect(0, 0, e.w, e.h); x.drawImage(e.m![0], 0, 0); const b = await new Promise<Blob | null>(ok => c.toBlob(ok, 'image/png')); if (!b) throw new Error('Não foi possível salvar o contorno. Tente de novo.'); fechar(await recortarFoto(foto, b)); }
    catch (x) { avisar((x as Error).message, 'alerta'); setIndo(false); }
  };
  return (
    <dialog className="pincel" ref={dlg} aria-labelledby="pin-t" onCancel={ev => { ev.preventDefault(); ev.stopPropagation(); if (!indo) fechar(); }} onKeyDown={ev => { if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 'z') { ev.preventDefault(); desfaz(); } }}>
      <header><h2 id="pin-t">Ajustar o recorte</h2><button type="button" className="iq" onClick={() => fechar()} disabled={indo} aria-label="Fechar"><Icone n="fecha" /></button></header>
      <div className="pin-c" ref={caixa} onWheel={ev => { if (ev.ctrlKey || ev.metaKey || zoom > 1) amplia(e.zoom * (ev.deltaY < 0 ? 1.15 : 0.87)); }}><canvas ref={cv} onPointerDown={desce} onPointerMove={move} onPointerUp={sobe} onPointerCancel={sobe} aria-label="Foto da peça. A parte colorida é o que sai." role="img" />{!pronto && <p>Abrindo a foto…</p>}</div>
      <div className="pin-f"><div className="seg" role="group" aria-label="Ferramenta">{MODOS.map(([k, t]) => <button key={k} type="button" aria-pressed={modo === k} onClick={() => setModo(k)}>{t}</button>)}</div><p>{MODOS.find(m => m[0] === modo)![2]}</p>
        <div className="pin-a"><label className={modo === 'contorno' ? 'some' : ''}><span>Tamanho do pincel</span><input type="range" min={6} max={90} value={tam} onChange={ev => setTam(+ev.target.value)} /></label><button type="button" className="iq" onClick={desfaz} disabled={!passos} aria-label="Desfazer" title="Desfazer"><Icone n="desfaz" /></button><button type="button" className="bt p vaz" onClick={() => amplia(zoom >= 4 ? 1 : zoom * 1.6)}>{zoom >= 4 ? 'Ver inteira' : 'Aproximar'}</button></div></div>
      <footer><button type="button" className="bt vaz" onClick={() => fechar()} disabled={indo}>Cancelar</button><button type="button" className="bt verm" onClick={salvar} disabled={!pronto || indo || (!recorte && !passos)}>{indo ? 'Salvando…' : 'Usar este recorte'}</button></footer>
    </dialog>
  );
}
