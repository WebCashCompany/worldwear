import Link from 'next/link';
import { DOMINIO, comAtraso, dataBR, hojeSP, real } from '@/lib/regras';
import { banco, certo } from '@/servidor/banco';
import type { Cobranca } from '@/servidor/cobrancas';
import { config, empresaCompleta } from '@/servidor/config';
import { exigirAdmin } from '@/servidor/sessao';
import { Moldura } from './moldura';
import { AcoesCobranca, AvancarDominio } from './botoes';

type L = { id: string; nome: string; slug: string; status: string; criado_em: string; lojistas: { nome: string; telefone: string; email: string }; dominios: { id: string; nome: string; status: string; tipo: string } | null };
const SITUACAO: Record<string, string> = { cadastro: 'Sem contrato', aguardando: 'Falta pagar', ativa: 'No ar', suspensa: 'Suspensa', cancelada: 'Encerrada' };
export default async function Admin() {
  await exigirAdmin(); const b = banco(), hoje = hojeSP(), mes = `${hoje.slice(0, 7)}-01T00:00:00-03:00`;
  const [lojas, abertas, pagas, c] = await Promise.all([certo(b.from('lojas').select('id,nome,slug,status,criado_em,lojistas(nome,telefone,email),dominios(id,nome,status,tipo)').order('criado_em', { ascending: false }).limit(1000)) as unknown as Promise<L[]>, certo(b.from('cobrancas').select('*,lojas(nome)').eq('status', 'aberta').order('vencimento').limit(500)) as unknown as Promise<(Cobranca & { lojas: { nome: string } })[]>, certo(b.from('cobrancas').select('valor_pago').eq('status', 'paga').gte('pago_em', mes).limit(1000)), config()]);
  const n = (s: string) => lojas.filter(l => l.status === s).length, atraso = abertas.filter(x => x.vencimento < hoje), reg = lojas.filter(l => l.dominios?.status === 'registrar');
  const falta = [!empresaCompleta(c) && 'os dados da empresa, para liberar o contrato', !c.asaas_chave && !c.pix_chave && 'como a Cashwear recebe as mensalidades', !c.smtp_host && 'o envio de e-mails', !c.r2_chave && 'o Cloudflare R2, onde ficam as fotos'].filter(Boolean);
  return (
    <Moldura em="lojas"><div className="cab-p"><h1 className="dis">Lojas e cobranças</h1></div>
      {falta.length > 0 && <div className="faixa"><p>Falta configurar {falta.join('; ')}.</p><Link className="bt p" href="/admin/sistema">Configurar</Link></div>}
      <div className="fig"><div><b>{n('ativa')}</b><span>lojas no ar</span></div><div><b>{real(pagas.reduce((a, x) => a + (x.valor_pago || 0), 0))}</b><span>recebidos neste mês</span></div><div><b>{real(atraso.reduce((a, x) => a + x.valor, 0))}</b><span>em atraso</span></div></div>
      {reg.length > 0 && <section style={{ marginTop: 28 }}><h2 className="h2p">Domínios para registrar</h2><ul className="fazer">{reg.map(l => <li key={l.id} style={{ gridTemplateColumns: '1fr auto' }}><div><b>{l.dominios!.nome}</b><p>Já pago por {l.lojistas.nome}. Registre no Registro.br no documento do cliente, aponte para o servidor e avance.</p></div><AvancarDominio id={l.dominios!.id} /></li>)}</ul></section>}
      <section style={{ marginTop: 32 }}><h2 className="h2p">Cobranças abertas</h2>{abertas.length ? <div className="tab"><table><thead><tr><th>Loja</th><th>Cobrança</th><th>Vencimento</th><th className="num">Valor hoje</th><th><span className="so-leitor">Ações</span></th></tr></thead><tbody>{abertas.map(x => <tr key={x.id}><td><Link href={`/admin/lojas/${x.loja_id}`}>{x.lojas.nome}</Link></td><td>{x.descricao}</td><td>{dataBR(x.vencimento)}{x.vencimento < hoje && <> <span className="st vencida">Vencida</span></>}</td><td className="num">{real(comAtraso(x.valor, x.vencimento, hoje))}</td><td><AcoesCobranca id={x.id} descricao={`${x.descricao} de ${x.lojas.nome}, ${real(x.valor)}`} /></td></tr>)}</tbody></table></div> : <p style={{ color: 'var(--meia)' }}>Nenhuma cobrança aberta.</p>}</section>
      <section style={{ marginTop: 36 }}><h2 className="h2p">Todas as lojas</h2>{lojas.length ? <div className="tab"><table><thead><tr><th>Loja</th><th>Dono</th><th>Situação</th><th>Desde</th></tr></thead><tbody>{lojas.map(l => <tr key={l.id}><td><Link href={`/admin/lojas/${l.id}`}><b>{l.nome}</b></Link><br /><small>{l.dominios?.status === 'ativo' ? l.dominios.nome : `${l.slug}.${DOMINIO}`}</small></td><td>{l.lojistas.nome}<br /><small>{l.lojistas.email}</small></td><td><span className={`st ${l.status}`}>{SITUACAO[l.status]}</span></td><td>{dataBR(l.criado_em)}</td></tr>)}</tbody></table></div> : <p style={{ color: 'var(--meia)' }}>Nenhuma loja ainda.</p>}</section></Moldura>
  );
}
