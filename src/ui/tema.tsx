'use client';
import { useEffect, useState } from 'react';
import { Icone } from './icone';

/** Aplica o tema salvo antes da página aparecer, para não piscar. */
export const SCRIPT_TEMA = `try{var t=localStorage.getItem('cashwear-tema');if(t)document.documentElement.dataset.theme=t}catch(e){}`;
export function BotaoTema({ classe = 'iq' }: { classe?: string }) {
  const [escuro, setEscuro] = useState(false);
  useEffect(() => { const t = document.documentElement.dataset.theme; setEscuro(t ? t === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches); }, []);
  const troca = () => { const t = escuro ? 'light' : 'dark'; document.documentElement.dataset.theme = t; try { localStorage.setItem('cashwear-tema', t); } catch { /* vale só nesta visita */ } setEscuro(!escuro); };
  const r = escuro ? 'Usar modo claro' : 'Usar modo escuro';
  return <button type="button" className={classe} onClick={troca} aria-label={r} title={r}><Icone n={escuro ? 'sol' : 'lua'} /></button>;
}
