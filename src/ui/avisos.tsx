'use client';
// Avisos rápidos, confirmação antes de algo sem volta e chamada de ações do servidor.
import { useCallback, useEffect, useRef, useState } from 'react';
import type { Resposta } from '@/servidor/sessao';
import { Icone, type NomeIcone } from './icone';

type Aviso = { n: number; texto: string; ic: NomeIcone };
type Pergunta = { titulo: string; texto: string; acao: string; perigo?: boolean };
export const avisar = (texto: string, ic: NomeIcone = 'certo') => { dispatchEvent(new CustomEvent('cw-aviso', { detail: { texto, ic } })); };
export const confirmar = (p: Pergunta) => new Promise<boolean>(ok => { dispatchEvent(new CustomEvent('cw-pergunta', { detail: { p, ok } })); });

export function Avisos() {
  const [a, setA] = useState<Aviso | null>(null), [q, setQ] = useState<{ p: Pergunta; ok: (v: boolean) => void } | null>(null), pop = useRef<HTMLDivElement>(null), dlg = useRef<HTMLDialogElement>(null), resposta = useRef(false);
  useEffect(() => {
    let t: ReturnType<typeof setTimeout>, n = 0;
    const av = (e: Event) => { setA({ n: ++n, ...(e as CustomEvent).detail }); clearTimeout(t); t = setTimeout(() => setA(null), 4500); }, pe = (e: Event) => { resposta.current = false; setQ((e as CustomEvent).detail); };
    addEventListener('cw-aviso', av); addEventListener('cw-pergunta', pe); return () => { removeEventListener('cw-aviso', av); removeEventListener('cw-pergunta', pe); clearTimeout(t); };
  }, []);
  // popover fica acima até dos diálogos abertos
  useEffect(() => { const p = pop.current; if (!p?.showPopover) return; try { p.hidePopover(); } catch { /* já fechado */ } if (a) p.showPopover(); }, [a]);
  useEffect(() => { if (q) dlg.current?.showModal(); }, [q]);
  return (
    <>
      <div id="avisos" ref={pop} popover="manual" role="status" aria-live="polite">{a && <div className="torrada" key={a.n}><Icone n={a.ic} t={18} />{a.texto}</div>}</div>
      <dialog className="caixa" ref={dlg} aria-labelledby="perg-t" onClose={() => { q?.ok(resposta.current); setQ(null); }}>
        {q && <><h2 id="perg-t">{q.p.titulo}</h2><p>{q.p.texto}</p><div className="acoes"><button className="bt vaz" onClick={() => dlg.current?.close()}>Voltar</button><button className={`bt ${q.p.perigo ? 'per' : 'verm'}`} onClick={() => { resposta.current = true; dlg.current?.close(); }}>{q.p.acao}</button></div></>}
      </dialog>
    </>
  );
}

/** Roda uma ação do servidor mostrando o resultado. Devolve a resposta, ou null se a conexão falhou. */
export function useAcao() {
  const [rodando, setRodando] = useState(false);
  const rodar = useCallback(async <T extends object>(f: () => Promise<Resposta<T>>, op: { ok?: string; calado?: boolean } = {}): Promise<Resposta<T> | null> => {
    setRodando(true);
    try { const r = await f(); if (!r) return null; if (r.ok) { if (op.ok) avisar(op.ok); } else if (!op.calado) avisar(r.erro, 'alerta'); return r; }
    catch (e) { if ((e as { digest?: string })?.digest?.startsWith('NEXT_')) throw e; avisar('Não deu certo. Confira a internet e tente de novo.', 'alerta'); return null; }
    finally { setRodando(false); }
  }, []);
  return [rodando, rodar] as const;
}
