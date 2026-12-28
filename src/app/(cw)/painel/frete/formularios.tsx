'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import type { Regras } from '@/lib/modelos';
import { UFS, centavos, emReais } from '@/lib/regras';
import type { Loja } from '@/servidor/sessao';
import { avisar, confirmar, useAcao } from '@/ui/avisos';
import { Campo } from '@/ui/campo';
import { Icone } from '@/ui/icone';
import { conectar, desconectar, salvarFrete, salvarPix, salvarPromocoes } from '../acoes';

type Fr = Loja['frete'];
function Token({ qual, nome, titulo, passos, campo }: { qual: 'superfrete' | 'mercadopago'; nome?: string; titulo: string; passos: React.ReactNode; campo: string }) {
  const r = useRouter(), [t, setT] = useState(''), [er, setEr] = useState(''), [rodando, rodar] = useAcao();
  if (nome) return <><h2 className="h2p">{titulo} <span className="st ativo">Conectado</span></h2><p>{nome}</p><p style={{ marginTop: 14 }}><button className="bt vaz" disabled={rodando} onClick={async () => { if (await confirmar({ titulo: `Desconectar o ${titulo}?`, texto: qual === 'superfrete' ? 'A loja para de calcular o frete dos Correios e transportadoras.' : 'A loja para de aceitar Pix automático e cartão.', acao: 'Desconectar', perigo: true })) { const x = await rodar(() => desconectar(qual), { ok: 'Desconectado' }); if (x?.ok) r.refresh(); } }}>Desconectar</button></p></>;
  return (
    <><h2 className="h2p">{titulo}</h2>{passos}<form noValidate onSubmit={async e => { e.preventDefault(); if (!t.trim()) return setEr('Cole o token aqui.'); const x = await rodar(() => conectar(qual, t), { calado: true }); if (x?.ok) { setT(''); avisar(`${titulo} conectado`); r.refresh(); } else if (x) setEr(x.erro); }}>
      <Campo rotulo={campo} type="password" autoComplete="off" spellCheck={false} value={t} onChange={e => { setT(e.target.value); setEr(''); }} erro={er} dica="Fica guardado com criptografia e nunca aparece de novo." /><p style={{ marginTop: 14 }}><button className="bt" disabled={rodando}>{rodando ? 'Conferindo…' : 'Conectar'}</button></p></form></>
  );
}
export function SuperFrete({ nome, origem, frete, servicos }: { nome?: string; origem: string; frete: Fr; servicos: [string, string][] }) {
  const r = useRouter(), [rodando, rodar] = useAcao(), [s, setS] = useState(frete.servicos);
  return (
    <section className="quadro"><Token qual="superfrete" nome={nome} titulo="SuperFrete" campo="Token do SuperFrete" passos={<p>Calcula o frete pelo CEP e gera a etiqueta com desconto. Entre na sua conta em <a href="https://web.superfrete.com/#/integrations" target="_blank" rel="noreferrer">superfrete.com</a>, abra Integrações, crie um token e cole aqui.</p>} />
      {nome && <div className="cp" style={{ maxWidth: 'none' }}><span>Entregas que a loja oferece</span>{servicos.map(([k, t]) => <label className="aceite" style={{ marginTop: 6 }} key={k}><input type="checkbox" checked={s.includes(k)} onChange={async e => { const n = e.target.checked ? [...s, k] : s.filter(x => x !== k), antes = s; setS(n); const x = await rodar(() => salvarFrete({ ...frete, servicos: n as never }), { ok: 'Entregas salvas' }); if (x?.ok) r.refresh(); else setS(antes); }} disabled={rodando} /><span>{t}</span></label>)}</div>}
      <p style={{ marginTop: 14 }}>Os pacotes saem do CEP {origem}. <Link href="/painel/dados">Mudar endereço</Link></p></section>
  );
}
type Pr = { nome: string; preco: string; prazo: string; ufs: string[] };
export function Entregas({ frete }: { frete: Fr }) {
  const r = useRouter(), [rodando, rodar] = useAcao(), [l, setL] = useState<Pr[]>(() => frete.proprios.map(p => ({ ...p, preco: emReais(p.preco) || '0,00', prazo: String(p.prazo) }))), [ret, setRet] = useState(frete.retirada), [er, setEr] = useState('');
  const m = (i: number, d: Partial<Pr>) => { setEr(''); setL(x => x.map((p, j) => (j === i ? { ...p, ...d } : p))); };
  const salva = async (e: React.FormEvent) => { e.preventDefault(); const p = l.map(x => ({ nome: x.nome.trim(), preco: x.preco.trim() ? centavos(x.preco) : 0, prazo: parseInt(x.prazo) || 0, ufs: x.ufs })); if (p.some(x => !x.nome || Number.isNaN(x.preco))) return setEr('Preencha o nome e o preço de cada entrega.'); const x = await rodar(() => salvarFrete({ servicos: frete.servicos as never, retirada: ret, proprios: p as never }), { ok: 'Entregas salvas' }); if (x?.ok) r.refresh(); };
  return (
    <section className="quadro"><h2 className="h2p">Suas próprias entregas</h2><p>Motoboy, entrega na cidade ou preço fixo. Funciona com ou sem o SuperFrete.</p>
      <form onSubmit={salva} noValidate><ul className="linhas-f">{l.map((p, i) => <li key={i}><Campo rotulo="Nome" value={p.nome} maxLength={40} placeholder="Motoboy" onChange={e => m(i, { nome: e.target.value })} /><Campo rotulo="Preço (R$)" inputMode="decimal" value={p.preco} onChange={e => m(i, { preco: e.target.value })} /><Campo rotulo="Dias úteis" inputMode="numeric" value={p.prazo} onChange={e => m(i, { prazo: e.target.value.replace(/\D/g, '').slice(0, 2) })} /><button type="button" className="iq" onClick={() => setL(x => x.filter((_, j) => j !== i))} aria-label={`Remover ${p.nome || 'entrega'}`}><Icone n="lixo" /></button>
        <details style={{ gridColumn: '1/-1' }}><summary>{p.ufs.length ? `Só para ${p.ufs.join(', ')}` : 'Para o Brasil todo'}</summary><div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px 14px', padding: '8px 0' }}>{UFS.map(u => <label key={u} style={{ display: 'inline-flex', gap: 6, minHeight: 32, alignItems: 'center' }}><input type="checkbox" checked={p.ufs.includes(u)} onChange={e => m(i, { ufs: e.target.checked ? [...p.ufs, u] : p.ufs.filter(x => x !== u) })} />{u}</label>)}</div></details></li>)}</ul>
        <p><button type="button" className="link" onClick={() => setL(x => [...x, { nome: '', preco: '', prazo: '', ufs: [] }])}><Icone n="mais" t={18} />Adicionar entrega</button></p>
        <label className="aceite" style={{ marginTop: 4 }}><input type="checkbox" checked={ret} onChange={e => setRet(e.target.checked)} /><span>O cliente pode retirar com a loja, sem frete</span></label>{er && <p className="t-mau" role="alert">{er}</p>}
        <p style={{ marginTop: 16 }}><button className="bt" disabled={rodando}>Salvar entregas</button></p></form></section>
  );
}
export function Receber({ mp, pix }: { mp?: string; pix: { chave: string; nome: string; cidade: string } }) {
  const r = useRouter(), [d, setD] = useState(pix), [er, setEr] = useState<Record<string, string>>({}), [rodando, rodar] = useAcao();
  const c = (k: keyof typeof d) => ({ value: d[k], erro: er[k], onChange: (e: React.ChangeEvent<HTMLInputElement>) => { setD(x => ({ ...x, [k]: e.target.value })); setEr({}); } });
  return (
    <section className="quadro"><Token qual="mercadopago" nome={mp} titulo="Mercado Pago" campo="Access Token de produção" passos={<p>Pix que confirma sozinho e cartão em até 6x. O dinheiro cai direto na sua conta. Em <a href="https://www.mercadopago.com.br/developers/panel/app" target="_blank" rel="noreferrer">Suas integrações</a>, crie uma aplicação, abra Credenciais de produção, copie o Access Token e cole aqui.</p>} />
      {!mp && <form noValidate style={{ marginTop: 28 }} onSubmit={async e => { e.preventDefault(); const x = await rodar(() => salvarPix(d), { ok: d.chave.trim() ? 'Chave Pix salva' : 'Chave Pix removida', calado: true }); if (x?.ok) r.refresh(); else if (x) setEr(x.campos || { chave: x.erro }); }}><h2 className="h2p">Ou só a sua chave Pix {pix.chave && <span className="st ativo">Ligada</span>}</h2><p>Sem cadastro em outro serviço. O cliente paga na sua conta e você confirma o pedido no painel.</p><Campo rotulo="Chave Pix" {...c('chave')} autoComplete="off" /><Campo rotulo="Nome do titular da conta" {...c('nome')} /><Campo rotulo="Cidade" {...c('cidade')} /><p style={{ marginTop: 14 }}><button className="bt" disabled={rodando}>Salvar chave Pix</button></p></form>}</section>
  );
}
export function Promocoes({ regras }: { regras: Regras }) {
  const r = useRouter(), [g, setG] = useState(emReais(regras.gratis)), [p, setP] = useState(String(regras.pix || '')), [er, setEr] = useState<Record<string, string>>({}), [rodando, rodar] = useAcao();
  return (
    <section className="quadro"><h2 className="h2p">Promoções da loja</h2><form noValidate onSubmit={async e => { e.preventDefault(); const x = await rodar(() => salvarPromocoes(g.trim() ? centavos(g) || 0 : 0, p.trim() ? Number(p.replace(',', '.')) : 0), { ok: 'Promoções salvas', calado: true }); if (x?.ok) { setEr({}); r.refresh(); } else setEr(x?.campos || {}); }}>
      <Campo rotulo="Frete grátis acima de (R$)" inputMode="decimal" value={g} onChange={e => setG(e.target.value)} placeholder="Deixe vazio para não oferecer" dica="Vale para a entrega mais barata. O frete sai do seu bolso." erro={er.gratis} /><Campo rotulo="Desconto no Pix (%)" inputMode="numeric" value={p} onChange={e => setP(e.target.value)} placeholder="Deixe vazio para não oferecer" erro={er.pix} /><p style={{ marginTop: 14 }}><button className="bt" disabled={rodando}>Salvar promoções</button></p></form></section>
  );
}
