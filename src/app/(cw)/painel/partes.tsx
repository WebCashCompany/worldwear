import Link from 'next/link';
import type { ReactNode } from 'react';
import { STATUS, dataHoraBR, real } from '@/lib/regras';
import type { Pedido } from '@/servidor/pedidos';

export const Cab = ({ t, s, children }: { t: ReactNode; s?: ReactNode; children?: ReactNode }) => <div className="cab-p"><div><h1 className="dis">{t}</h1>{s && <p>{s}</p>}</div>{children}</div>;
export type PedidoLista = Pick<Pedido, 'id' | 'numero' | 'status' | 'itens' | 'cliente' | 'endereco' | 'envio' | 'total' | 'criado_em' | 'aviso'>;
export const COLUNAS_PEDIDO = 'id,numero,status,itens,cliente,endereco,envio,total,criado_em,aviso';
export function LinhaPedido({ p }: { p: PedidoLista }) {
  const href = `/painel/pedidos/${p.numero}`;
  return (
    <li className="linha-p"><div className="mf">{p.itens.slice(0, 2).map((i, n) => (i.foto ? <img key={n} src={i.foto} alt="" loading="lazy" /> : <span key={n} />))}</div>
      <div><h3><Link href={href}>Nº {p.numero}, {p.cliente.nome}</Link></h3><p>{p.itens.map(i => `${i.qtd > 1 ? `${i.qtd} x ` : ''}${i.nome} (${i.cor}, ${i.tam})`).join('; ')}</p><p>{dataHoraBR(p.criado_em)}, {p.envio.tipo === 'retirada' ? 'retirada com a loja' : `${p.endereco.cidade}/${p.endereco.uf}, ${p.envio.nome}`}</p>{p.aviso && <p className="t-mau">{p.aviso}</p>}</div>
      <div className="fimp"><span className={`st ${p.status}`}>{STATUS[p.status]}</span><b>{real(p.total)}</b><Link className={`bt p ${p.status === 'pago' ? '' : 'vaz'}`} href={href}>{p.status === 'pago' ? 'Enviar' : 'Abrir'}</Link></div></li>
  );
}
