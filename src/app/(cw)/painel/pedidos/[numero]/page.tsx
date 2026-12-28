import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { STATUS, dataHoraBR, mascara, real } from '@/lib/regras';
import { banco } from '@/servidor/banco';
import { config } from '@/servidor/config';
import { comEnderecoPublico } from '@/servidor/imagens';
import { FORMAS, conferirPagamento, lojaDoPedido, urlRastreio, type Pedido } from '@/servidor/pedidos';
import { exigirLoja } from '@/servidor/sessao';
import { Icone } from '@/ui/icone';
import { Cab } from '../../partes';
import { AcoesPedido } from './acoes-pedido';

export async function generateMetadata({ params }: { params: Promise<{ numero: string }> }): Promise<Metadata> { return { title: `Pedido ${(await params).numero}` }; }
export default async function UmPedido({ params }: { params: Promise<{ numero: string }> }) {
  const { loja } = await exigirLoja(), n = Number((await params).numero); if (!Number.isInteger(n) || n < 1 || n > 2e9) notFound();
  const ler = async () => (await banco().from('pedidos').select('*').eq('loja_id', loja.id).eq('numero', n).maybeSingle()).data as Pedido | null;
  let p = await ler(); if (!p) notFound(); if (await conferirPagamento(p).catch(() => false)) p = (await ler())!; p = comEnderecoPublico(p, await config());
  const { url } = await lojaDoPedido(loja.id), e = p.endereco, primeiro = p.cliente.nome.split(' ')[0];
  const zap = `https://wa.me/55${p.cliente.telefone}?text=${encodeURIComponent(`Olá, ${primeiro}! Aqui é da ${loja.nome}, sobre o seu pedido nº ${p.numero}: ${url}/pedido/${p.token}`)}`;
  const datas = ([['Feito', p.criado_em], ['Pago', p.pago_em], ['Enviado', p.enviado_em], ['Entregue', p.entregue_em], ['Cancelado', p.cancelado_em]] as const).filter(x => x[1]);
  return (
    <><Link className="link" href="/painel/pedidos"><Icone n="esq" t={16} />Pedidos</Link><Cab t={`Pedido nº ${p.numero}`}><span className={`st ${p.status}`}>{STATUS[p.status]}</span></Cab>
      {p.aviso && <p className="faixa erro">{p.aviso}</p>}
      <div className="ped"><div>
        <AcoesPedido p={{ id: p.id, numero: p.numero, status: p.status, pagamento: p.pagamento, tipo: p.envio.tipo, envio: p.envio.nome, custo: p.envio.custo, total: real(p.total), etiqueta: !!p.etiqueta_id, rastreio: p.rastreio, pago: !!p.pago_em }} superfrete={!!loja.recebimento.superfrete} />
        <h2 className="h2p">Itens</h2><ul className="itens-p">{p.itens.map((i, k) => <li key={k}>{i.foto ? <img src={i.foto} alt="" /> : <span className="im" />}<div><b>{i.nome}</b><p>{i.cor}, {i.tam}<br />{i.qtd} x {real(i.preco)}</p></div><b>{real(i.preco * i.qtd)}</b></li>)}</ul>
        <div className="contas"><div><span>Peças</span><span>{real(p.subtotal)}</span></div>{p.desconto > 0 && <div><span>Desconto no Pix</span><span>−{real(p.desconto)}</span></div>}<div><span>Entrega, {p.envio.nome}</span><span>{p.frete ? real(p.frete) : 'Grátis'}</span></div><div className="tt"><span>Total</span><span>{real(p.total)}</span></div></div>
      </div><div>
        <h2 className="h2p">Cliente</h2><dl><dt>Nome</dt><dd>{p.cliente.nome}</dd><dt>CPF</dt><dd>{mascara.cpf(p.cliente.cpf)}</dd><dt>Celular</dt><dd><a href={zap} target="_blank" rel="noreferrer">{mascara.fone(p.cliente.telefone)}</a></dd><dt>E-mail</dt><dd><a href={`mailto:${p.cliente.email}`}>{p.cliente.email}</a></dd></dl>
        <h2 className="h2p" style={{ marginTop: 28 }}>Entrega</h2>{p.envio.tipo === 'retirada' ? <p>Retirada com a loja</p> : <p>{e.rua}, {e.numero}{e.complemento && `, ${e.complemento}`}<br />{e.bairro}<br />{e.cidade}/{e.uf}, CEP {mascara.cep(e.cep)}</p>}{p.rastreio && <p>Rastreio: <a href={urlRastreio(p.rastreio)} target="_blank" rel="noreferrer">{p.rastreio}</a></p>}
        <h2 className="h2p" style={{ marginTop: 28 }}>Pagamento</h2><p>{FORMAS[p.pagamento]}</p>
        <h2 className="h2p" style={{ marginTop: 28 }}>Datas</h2><dl>{datas.map(([t, d]) => <div key={t} style={{ display: 'contents' }}><dt>{t}</dt><dd>{dataHoraBR(d!)}</dd></div>)}</dl>
        <p style={{ marginTop: 14 }}><a className="link" href={`${url}/pedido/${p.token}`} target="_blank" rel="noreferrer">Ver a página que o cliente vê</a></p>
      </div></div></>
  );
}
