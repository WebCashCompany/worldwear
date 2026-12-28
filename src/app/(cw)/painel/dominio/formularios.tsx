'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { avisar, confirmar, useAcao } from '@/ui/avisos';
import { Campo } from '@/ui/campo';
import { pedirDominio, removerDominio, verificarDominio } from '../acoes';

export function PedirDominio({ tipo, sugestao = '' }: { tipo: 'proprio' | 'novo'; sugestao?: string }) {
  const r = useRouter(), [v, setV] = useState(sugestao), [er, setEr] = useState(''), [rodando, rodar] = useAcao();
  return <form noValidate className="cp" style={{ maxWidth: 420, marginTop: 14 }} onSubmit={async e => { e.preventDefault(); if (!v.trim()) return setEr('Digite o domínio.'); const x = await rodar(() => pedirDominio(v, tipo), { calado: true }); if (x?.ok) r.refresh(); else if (x) setEr(x.erro); }}><Campo rotulo={tipo === 'novo' ? 'Nome que você quer' : 'Seu domínio'} placeholder="sualoja.com.br" autoComplete="off" autoCapitalize="none" spellCheck={false} value={v} onChange={e => { setV(e.target.value); setEr(''); }} erro={er} /><p style={{ marginTop: 8 }}><button className="bt" disabled={rodando}>{rodando ? 'Conferindo…' : tipo === 'novo' ? 'Ver se está livre e pedir' : 'Ligar domínio'}</button></p></form>;
}
export function VerificarDominio() {
  const r = useRouter(), [rodando, rodar] = useAcao();
  return <button className="bt" disabled={rodando} onClick={async () => { const x = await rodar(verificarDominio); if (x?.ok) { avisar(x.pronto ? (x.faltaWww ? 'Domínio no ar. Falta apontar o www.' : 'Domínio no ar') : 'O domínio ainda não aponta para a loja', x.pronto ? 'certo' : 'alerta'); r.refresh(); } }}>{rodando ? 'Verificando…' : 'Verificar agora'}</button>;
}
export function RemoverDominio({ nome, pago }: { nome: string; pago: boolean }) {
  const r = useRouter(), [rodando, rodar] = useAcao();
  return <button className="bt vaz" disabled={rodando} onClick={async () => { if (await confirmar({ titulo: `Remover ${nome}?`, texto: pago ? 'A loja volta para o endereço da Cashwear. Para ligar de novo, a taxa é cobrada outra vez.' : 'O pedido do domínio e a cobrança são cancelados.', acao: 'Remover domínio', perigo: true })) { const x = await rodar(removerDominio, { ok: 'Domínio removido' }); if (x?.ok) r.refresh(); } }}>{pago ? 'Remover domínio' : 'Desistir do domínio'}</button>;
}
