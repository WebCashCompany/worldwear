'use client';
import { useRouter } from 'next/navigation';
import { useRef, useState } from 'react';
import { real } from '@/lib/regras';
import { useAcao } from '@/ui/avisos';
import { Area, Campo } from '@/ui/campo';
import { encerrar } from '../acoes';

export function Encerrar({ nome, valor, desiste }: { nome: string; valor: number; desiste: boolean }) {
  const r = useRouter(), d = useRef<HTMLDialogElement>(null), [n, setN] = useState(''), [m, setM] = useState(''), [er, setEr] = useState(''), [rodando, rodar] = useAcao();
  return (
    <><p style={{ marginTop: 14 }}><button className="link" onClick={() => d.current?.showModal()}>Encerrar contrato</button></p>
      <dialog className="caixa" ref={d} aria-label="Encerrar contrato"><form noValidate onSubmit={async e => { e.preventDefault(); const x = await rodar(() => encerrar(n, m), { ok: 'Contrato encerrado', calado: true }); if (x?.ok) { d.current?.close(); r.refresh(); } else if (x) setEr(x.erro); }} style={{ display: 'grid', gap: 14 }}>
        <h2>Encerrar o contrato de {nome}?</h2><p>A loja sai do ar agora. {desiste ? 'Você está nos 7 dias de desistência: não paga nada e recebe de volta o que pagou.' : valor ? `Será criada uma cobrança de ${real(valor)}, a parte do desconto que falta devolver.` : 'Não há valor a devolver.'} Você tem 30 dias para baixar os seus dados.</p>
        <Area rotulo="O que faltou? (opcional)" value={m} onChange={e => setM(e.target.value)} maxLength={1000} /><Campo rotulo={`Digite ${nome} para confirmar`} value={n} onChange={e => { setN(e.target.value); setEr(''); }} erro={er} autoComplete="off" />
        <div className="acoes"><button type="button" className="bt vaz" onClick={() => d.current?.close()}>Continuar com a loja</button><button className="bt per" disabled={rodando}>Encerrar contrato</button></div></form></dialog></>
  );
}
