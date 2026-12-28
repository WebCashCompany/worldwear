'use client';
import { useRouter } from 'next/navigation';
import { confirmar, useAcao } from '@/ui/avisos';
import { avancarDominio, cancelarDivida, confirmarCobranca, mudarSituacao, textoCobranca } from './acoes';

export function AcoesCobranca({ id, descricao }: { id: string; descricao: string }) {
  const r = useRouter(), [rodando, rodar] = useAcao();
  const faz = async (t: string, x: string, a: string, f: () => ReturnType<typeof confirmarCobranca>, ok: string, perigo = false) => { if (await confirmar({ titulo: t, texto: x, acao: a, perigo })) { const y = await rodar(f, { ok }); if (y?.ok) r.refresh(); } };
  return <div style={{ display: 'flex', gap: 14, justifyContent: 'flex-end' }}><button className="bt p" disabled={rodando} onClick={() => faz('O dinheiro caiu na conta?', `${descricao}. Ao confirmar, a loja é liberada e o cliente recebe um e-mail.`, 'Confirmar pagamento', () => confirmarCobranca(id), 'Pagamento confirmado')}>Recebi</button>
    <button className="link" disabled={rodando} onClick={async () => { const j = window.open('', '_blank'), x = await rodar(() => textoCobranca(id)); if (x?.ok && j) j.location.href = x.url; else j?.close(); }}>Cobrar</button><button className="link" disabled={rodando} onClick={() => faz('Cancelar a cobrança?', `${descricao} deixa de ser cobrada.`, 'Cancelar cobrança', () => cancelarDivida(id), 'Cobrança cancelada', true)}>Cancelar</button></div>;
}
export function AvancarDominio({ id }: { id: string }) { const r = useRouter(), [rodando, rodar] = useAcao(); return <button className="bt p" disabled={rodando} onClick={async () => { const x = await rodar(() => avancarDominio(id), { ok: 'Domínio marcado como registrado' }); if (x?.ok) r.refresh(); }}>Já registrei</button>; }
export function Situacao({ id, nome, status }: { id: string; nome: string; status: string }) {
  const r = useRouter(), [rodando, rodar] = useAcao(), muda = async (s: 'ativa' | 'suspensa') => { if (await confirmar({ titulo: s === 'ativa' ? `Colocar ${nome} no ar?` : `Tirar ${nome} do ar?`, texto: s === 'ativa' ? 'A loja volta a vender agora.' : 'A loja para de vender agora. Os dados ficam guardados e o dono recebe um e-mail.', acao: s === 'ativa' ? 'Colocar no ar' : 'Suspender loja', perigo: s === 'suspensa' })) { const x = await rodar(() => mudarSituacao(id, s), { ok: s === 'ativa' ? 'Loja no ar' : 'Loja suspensa' }); if (x?.ok) r.refresh(); } };
  return status === 'ativa' ? <button className="bt vaz" disabled={rodando} onClick={() => muda('suspensa')}>Suspender loja</button> : ['suspensa', 'cancelada'].includes(status) ? <button className="bt" disabled={rodando} onClick={() => muda('ativa')}>Colocar no ar</button> : null;
}
