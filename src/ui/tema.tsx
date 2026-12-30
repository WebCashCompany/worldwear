'use client';
import { useEffect, useLayoutEffect, useState } from 'react';
import { Icone } from './icone';

const SCRIPT = `try{var t=localStorage.getItem('cashwear-tema');if(t)document.documentElement.dataset.theme=t}catch(e){}`;
const naTela = typeof window !== 'undefined', useAntesDePintar = naTela ? useLayoutEffect : useEffect;
/** Aplica o tema salvo antes da página aparecer, para não piscar. O script só vale no HTML do servidor; no navegador ele vira texto comum, como o Next recomenda. */
export function Tema() {
  useAntesDePintar(() => { try { const t = localStorage.getItem('cashwear-tema'); if (t) document.documentElement.dataset.theme = t; } catch { /* sem tema salvo */ } }, []);
  return <script type={naTela ? 'text/plain' : 'text/javascript'} suppressHydrationWarning dangerouslySetInnerHTML={{ __html: SCRIPT }} />;
}
export function BotaoTema({ classe = 'iq' }: { classe?: string }) {
  const [escuro, setEscuro] = useState(false);
  useEffect(() => { const t = document.documentElement.dataset.theme; setEscuro(t ? t === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches); }, []);
  const troca = () => { const t = escuro ? 'light' : 'dark'; document.documentElement.dataset.theme = t; try { localStorage.setItem('cashwear-tema', t); } catch { /* vale só nesta visita */ } setEscuro(!escuro); };
  const r = escuro ? 'Usar modo claro' : 'Usar modo escuro';
  return <button type="button" className={classe} onClick={troca} aria-label={r} title={r}><Icone n={escuro ? 'sol' : 'lua'} /></button>;
}
