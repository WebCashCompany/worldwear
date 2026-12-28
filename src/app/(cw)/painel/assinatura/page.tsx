import type { Metadata } from 'next';
import Link from 'next/link';
import { comAtraso, dataBR, dataHoraBR, hojeSP, parcela, real, somaMeses } from '@/lib/regras';
import { banco, certo } from '@/servidor/banco';
import { contaSaida, telaPagar, valoresDaLoja, type Cobranca } from '@/servidor/cobrancas';
import { exigirLoja } from '@/servidor/sessao';
import { Pagar } from '../../pagar';
import { Cab } from '../partes';
import { Encerrar } from './encerrar';

export const metadata: Metadata = { title: 'Assinatura' };
export default async function Assinatura({ searchParams }: { searchParams: Promise<{ pagar?: string }> }) {
  const { loja } = await exigirLoja(), b = banco(), hoje = hojeSP(), q = await searchParams;
  const [v, l, k, s] = await Promise.all([valoresDaLoja(loja.id), certo(b.from('cobrancas').select('*').eq('loja_id', loja.id).neq('status', 'cancelada').order('vencimento', { ascending: false }).limit(60)) as Promise<Cobranca[]>, b.from('contratos').select('versao,hash,assinado_em').eq('loja_id', loja.id).order('assinado_em', { ascending: false }).limit(1).maybeSingle(), contaSaida(loja.id)]);
  const abertas = l.filter(c => c.status === 'aberta').sort((a, z) => a.vencimento.localeCompare(z.vencimento)), alvo = abertas.find(c => c.id === q.pagar) || abertas[0], prox = s.pagas + 1, fim = loja.status === 'cancelada';
  return (
    <><Cab t="Assinatura" /><div className="duas"><section>
      {alvo ? <><h2 className="h2p">{alvo.descricao}</h2><Pagar key={alvo.id} p={await telaPagar(alvo)} /></> : !fim && loja.inicio && <div className="fig"><div><b>{real(parcela(prox, v))}</b><span>próxima mensalidade, em {dataBR(somaMeses(loja.inicio, prox - 1))}</span></div></div>}
      {!fim && <><div className="linha-t" role="img" aria-label={`${Math.min(s.pagas, v.meses)} de ${v.meses} mensalidades pagas`}>{Array.from({ length: v.meses }, (_, i) => <i key={i} className={i < s.pagas ? 'pg' : ''} />)}</div><p>{s.pagas >= v.meses ? `Primeiro ano completo. ${s.pagas} mensalidades pagas.` : `${s.pagas} de ${v.meses} mensalidades pagas no primeiro ano`}</p></>}
      <h2 className="h2p" style={{ marginTop: 28 }}>Cobranças</h2><table><thead><tr><th>Descrição</th><th>Vencimento</th><th className="num">Valor</th><th>Situação</th></tr></thead><tbody>{l.map(c => { const venc = c.status === 'aberta' && c.vencimento < hoje; return <tr key={c.id}><td>{c.descricao}</td><td>{dataBR(c.vencimento)}</td><td className="num">{real(c.status === 'paga' ? c.valor_pago || c.valor : comAtraso(c.valor, c.vencimento, hoje, v))}</td><td>{c.status === 'paga' ? <span className="st paga">Paga</span> : c === alvo ? <span className={`st ${venc ? 'vencida' : 'aberta'}`}>{venc ? 'Vencida' : 'Aberta'}</span> : <Link className="link" href={`?pagar=${c.id}`}>Pagar</Link>}</td></tr>; })}</tbody></table>
    </section><section>
      <h2 className="h2p">Contrato</h2>{k.data && <><p>Versão {k.data.versao}, assinado em {dataHoraBR(k.data.assinado_em)}.</p><p><a className="link" href="/painel/assinatura/contrato" target="_blank">Abrir a cópia assinada</a></p></>}
      {!fim && <div className="quadro" style={{ marginTop: 18 }}><h2 className="h2p">Se você sair antes de {v.meses} meses</h2><p>Você devolve só o que falta do desconto da entrada. {s.desiste ? 'Nos 7 primeiros dias você pode desistir sem pagar nada.' : s.valor ? <>Hoje seriam <b style={{ color: 'var(--tinta)' }}>{real(s.valor)}</b>.</> : 'Hoje não haveria nada a devolver.'}</p><Encerrar nome={loja.nome} valor={s.valor} desiste={s.desiste} /></div>}
      <div className="quadro" style={{ marginTop: 18 }}><h2 className="h2p">Baixar os seus dados</h2><p style={{ display: 'flex', gap: 18, flexWrap: 'wrap' }}>{['produtos', 'pedidos', 'clientes', 'novidades'].map(t => <a key={t} className="link" href={`/painel/exportar/${t}`}>{t[0].toUpperCase() + t.slice(1)}</a>)}</p></div>
    </section></div></>
  );
}
