import type { Metadata } from 'next';
import Link from 'next/link';
import { dataBR, mascara, real } from '@/lib/regras';
import { banco, certo } from '@/servidor/banco';
import { exigirLoja } from '@/servidor/sessao';
import { Cab } from '../partes';

export const metadata: Metadata = { title: 'Clientes' };
const N = 50;
export default async function Clientes({ searchParams }: { searchParams: Promise<{ pagina?: string }> }) {
  const { loja } = await exigirLoja(), pg = Math.max(1, Number((await searchParams).pagina) || 1), b = banco();
  const [r, ass] = await Promise.all([b.from('clientes').select('*', { count: 'exact' }).eq('loja_id', loja.id).order('total', { ascending: false }).range((pg - 1) * N, pg * N - 1), b.from('assinantes').select('email', { count: 'exact', head: true }).eq('loja_id', loja.id)]);
  const l = await certo(Promise.resolve(r)) as { email: string; nome: string; telefone: string; cidade: string; pedidos: number; total: number; ultima: string }[], total = r.count || 0, paginas = Math.ceil(total / N);
  return (
    <><Cab t="Clientes" s={total ? `${total} já ${total > 1 ? 'compraram' : 'comprou'}` : undefined}>{total > 0 && <a className="bt vaz" href="/painel/exportar/clientes">Baixar planilha</a>}</Cab>
      {l.length ? <div className="tab"><table><thead><tr><th>Cliente</th><th>Contato</th><th>Última compra</th><th className="num">Pedidos</th><th className="num">Total</th></tr></thead><tbody>{l.map(c => <tr key={c.email}><td className="q"><b>{c.nome}</b><br /><small style={{ color: 'var(--meia)' }}>{c.cidade}</small></td><td><a href={`https://wa.me/55${c.telefone}`} target="_blank" rel="noreferrer">{mascara.fone(c.telefone)}</a><br /><small>{c.email}</small></td><td>{dataBR(c.ultima)}</td><td className="num">{c.pedidos}</td><td className="num">{real(c.total)}</td></tr>)}</tbody></table></div>
        : <div className="vazio"><p>Quem comprar na loja aparece aqui, com contato e total gasto.</p></div>}
      {paginas > 1 && <p style={{ display: 'flex', gap: 18, alignItems: 'center', marginTop: 20 }}>{pg > 1 && <Link className="link" href={`?pagina=${pg - 1}`}>Anteriores</Link>}<span>Página {pg} de {paginas}</span>{pg < paginas && <Link className="link" href={`?pagina=${pg + 1}`}>Próximos</Link>}</p>}
      {!!ass.count && <section className="quadro" style={{ marginTop: 30 }}><h2 className="h2p">Cadastros de novidades</h2><p>{ass.count} {ass.count > 1 ? 'pessoas deixaram' : 'pessoa deixou'} o e-mail na loja. <a className="link" href="/painel/exportar/novidades">Baixar lista</a></p></section>}</>
  );
}
