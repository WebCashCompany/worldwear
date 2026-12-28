'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { avisar, useAcao } from '@/ui/avisos';
import { Campo } from '@/ui/campo';
import { assinar } from './acoes';

export function Assinar({ nome, selo }: { nome: string; selo: string }) {
  const r = useRouter(), [li, setLi] = useState(false), [ass, setAss] = useState(''), [er, setEr] = useState<Record<string, string>>({}), [rodando, rodar] = useAcao();
  const envia = async (e: React.FormEvent) => {
    e.preventDefault(); if (!li) { setEr({ aceito: 'Marque para continuar.' }); return document.getElementById('li')?.focus(); }
    const x = await rodar(() => assinar(ass, li, selo), { calado: true }); if (x?.ok) { avisar('Contrato assinado'); r.replace('/primeiro-acesso'); r.refresh(); } else if (x) { setEr(x.campos || { geral: x.erro }); if (x.campos?.nome) document.getElementById('ass')?.focus(); }
  };
  return (
    <form onSubmit={envia} noValidate>
      <label className="aceite"><input type="checkbox" id="li" checked={li} onChange={e => { setLi(e.target.checked); setEr({}); }} aria-invalid={!!er.aceito} /><span>Li o contrato e concordo com o prazo, os valores, a multa por atraso e a regra de saída antes de 12 meses.{er.aceito && <b className="t-mau"> {er.aceito}</b>}</span></label>
      <div style={{ maxWidth: 420, marginTop: 18 }}><Campo id="ass" rotulo="Digite seu nome completo para assinar" autoComplete="off" value={ass} onChange={e => { setAss(e.target.value); setEr({}); }} dica={nome} erro={er.nome} /></div>
      {er.geral && <p className="t-mau" role="alert" style={{ marginTop: 14 }}>{er.geral}</p>}
      <div className="pe-f"><button className="bt" disabled={rodando}>{rodando ? 'Assinando…' : 'Assinar contrato'}</button><button type="button" className="bt vaz" onClick={() => r.push('/primeiro-acesso?etapa=loja')}>Voltar</button></div>
    </form>
  );
}
