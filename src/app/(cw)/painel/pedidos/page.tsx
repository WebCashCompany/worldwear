import type { Metadata } from 'next';
import Link from 'next/link';
import { banco, certo } from '@/servidor/banco';
import { config } from '@/servidor/config';
import { comEnderecoPublico } from '@/servidor/imagens';
import { exigirLoja } from '@/servidor/sessao';
import { COLUNAS_PEDIDO, Cab, LinhaPedido, type PedidoLista } from '../partes';

export const metadata: Metadata = { title: 'Pedidos' };
const F: [string, string][] = [['', 'Todos'], ['aguardando', 'Aguardando pagamento'], ['pago', 'Para enviar'], ['etiqueta', 'Etiqueta pronta'], ['enviado', 'Enviados'], ['entregue', 'Entregues'], ['cancelado', 'Cancelados']], N = 30;
export default async function Pedidos({ searchParams }: { searchParams: Promise<{ ver?: string; pagina?: string; busca?: string }> }) {
  const { loja } = await exigirLoja(), q = await searchParams, ver = F.some(f => f[0] === q.ver) ? q.ver! : '', pg = Math.max(1, Number(q.pagina) || 1), busca = String(q.busca || '').trim().slice(0, 60), b = banco();
  let c = b.from('pedidos').select(COLUNAS_PEDIDO, { count: 'exact' }).eq('loja_id', loja.id).order('criado_em', { ascending: false }).range((pg - 1) * N, pg * N - 1);
  if (ver) c = c.eq('status', ver); if (/^\d+$/.test(busca)) c = c.eq('numero', Math.min(+busca, 2e9)); else if (busca) c = c.ilike('cliente->>nome', `%${busca.replace(/[%_\\]/g, '\\$&')}%`);
  const [r, conta, cf] = await Promise.all([c, Promise.all(F.map(([k]) => { let x = b.from('pedidos').select('id', { count: 'exact', head: true }).eq('loja_id', loja.id); if (k) x = x.eq('status', k); return x.then(y => y.count || 0); })), config()]), l = comEnderecoPublico(await certo(Promise.resolve(r)) as unknown as PedidoLista[], cf), paginas = Math.ceil((r.count || 0) / N);
  const link = (o: object) => `/painel/pedidos?${new URLSearchParams(Object.entries({ ver, busca, ...o }).filter(e => e[1]).map(([a, v]) => [a, String(v)]))}`;
  return (
    <><Cab t="Pedidos">{conta[0] > 0 && <a className="bt vaz" href="/painel/exportar/pedidos">Baixar planilha</a>}</Cab>
      <div className="ferr"><form className="busca" role="search"><input name="busca" type="search" placeholder="Buscar por número ou nome" aria-label="Buscar pedido" defaultValue={busca} />{ver && <input type="hidden" name="ver" value={ver} />}</form></div>
      <nav className="seg" aria-label="Filtrar pedidos">{F.map(([k, t], i) => (conta[i] || !k || k === ver) && <Link key={k} href={link({ ver: k })} aria-current={ver === k ? 'page' : undefined}>{t} {conta[i]}</Link>)}</nav>
      {l.length ? <ul style={{ marginTop: 16 }}>{l.map(p => <LinhaPedido key={p.id} p={p} />)}</ul> : <div className="vazio"><p>{busca ? 'Nenhum pedido encontrado com essa busca.' : ver ? 'Nenhum pedido nesta situação.' : 'Os pedidos aparecem aqui assim que alguém comprar na sua loja.'}</p></div>}
      {paginas > 1 && <p style={{ display: 'flex', gap: 18, alignItems: 'center', marginTop: 20 }}>{pg > 1 && <Link className="link" href={link({ pagina: pg - 1 })}>Mais novos</Link>}<span>Página {pg} de {paginas}</span>{pg < paginas && <Link className="link" href={link({ pagina: pg + 1 })}>Mais antigos</Link>}</p>}</>
  );
}
