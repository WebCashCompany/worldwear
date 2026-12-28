import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { dataBR, dataHoraBR, mascara, real } from '@/lib/regras';
import { banco, certo } from '@/servidor/banco';
import type { Cobranca } from '@/servidor/cobrancas';
import { urlLoja } from '@/servidor/config';
import { documentoDe, enderecoDe } from '@/servidor/contrato';
import { exigirAdmin, type Dominio, type Loja, type Lojista } from '@/servidor/sessao';
import { Icone } from '@/ui/icone';
import { AcoesCobranca, Situacao } from '../../botoes';
import { Moldura } from '../../moldura';

export const metadata: Metadata = { title: 'Loja' };
export default async function UmaLoja({ params }: { params: Promise<{ id: string }> }) {
  await exigirAdmin(); const { id } = await params, b = banco(); if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const { data } = await b.from('lojas').select('*, lojistas(*), dominios(*)').eq('id', id).maybeSingle(); if (!data) notFound(); const l = data as unknown as Loja & { lojistas: Lojista; dominios: Dominio | null }, d = l.lojistas;
  const conta = (t: string) => b.from(t).select('*', { count: 'exact', head: true }).eq('loja_id', id).then(x => x.count || 0);
  const [cob, k, prod, ped, fotos] = await Promise.all([certo(b.from('cobrancas').select('*').eq('loja_id', id).order('vencimento', { ascending: false }).limit(100)) as Promise<Cobranca[]>, b.from('contratos').select('versao,assinado_em,hash').eq('loja_id', id).order('assinado_em', { ascending: false }).limit(1).maybeSingle(), conta('produtos'), conta('pedidos'), conta('imagens')]);
  return (
    <Moldura em="lojas"><Link className="link" href="/admin"><Icone n="esq" t={16} />Lojas</Link><div className="cab-p"><div><h1 className="dis">{l.nome}</h1><p><a href={urlLoja(l.slug, l.dominios)} target="_blank" rel="noreferrer">{urlLoja(l.slug, l.dominios)}</a></p></div><Situacao id={l.id} nome={l.nome} status={l.status} /></div>
      <div className="ped"><section><h2 className="h2p">Cobranças</h2><div className="tab"><table><thead><tr><th>Descrição</th><th>Vencimento</th><th className="num">Valor</th><th>Situação</th></tr></thead><tbody>{cob.map(c => <tr key={c.id}><td>{c.descricao}</td><td>{dataBR(c.vencimento)}</td><td className="num">{real(c.valor_pago || c.valor)}</td><td>{c.status === 'aberta' ? <AcoesCobranca id={c.id} descricao={`${c.descricao}, ${real(c.valor)}`} /> : c.status === 'paga' ? `Paga em ${dataBR(c.pago_em!)}, ${c.forma}` : 'Cancelada'}</td></tr>)}</tbody></table></div></section>
        <section><h2 className="h2p">Titular</h2><p>{d.tipo === 'cnpj' && <>{d.razao}<br /></>}{d.nome}<br />{documentoDe(d)}<br /><a href={`https://wa.me/55${d.telefone}`} target="_blank" rel="noreferrer">{mascara.fone(d.telefone)}</a><br /><a href={`mailto:${d.email}`}>{d.email}</a><br />{enderecoDe(d)}</p>
          <h2 className="h2p" style={{ marginTop: 26 }}>Contrato</h2><p>{k.data ? <>Versão {k.data.versao}, assinado em {dataHoraBR(k.data.assinado_em)}.<br /><small style={{ overflowWrap: 'anywhere' }}>{k.data.hash}</small></> : 'Ainda não assinado.'}</p><h2 className="h2p" style={{ marginTop: 26 }}>Uso</h2><p>{prod} produtos, {ped} pedidos, {fotos} fotos</p>{l.dominios && <><h2 className="h2p" style={{ marginTop: 26 }}>Domínio</h2><p>{l.dominios.nome}, situação: {l.dominios.status}</p></>}</section></div></Moldura>
  );
}
