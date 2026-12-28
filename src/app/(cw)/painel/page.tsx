import Link from 'next/link';
import { dataBR, hojeSP, real } from '@/lib/regras';
import { totalEstoque } from '@/lib/modelos';
import { banco, certo } from '@/servidor/banco';
import { config, urlLoja } from '@/servidor/config';
import { comEnderecoPublico } from '@/servidor/imagens';
import { podeVender, produtosDaLoja } from '@/servidor/loja';
import { exigirLoja, type Dominio } from '@/servidor/sessao';
import { Icone, type NomeIcone } from '@/ui/icone';
import { Grafico } from './grafico';
import { COLUNAS_PEDIDO, Cab, LinhaPedido, type PedidoLista } from './partes';

export default async function Inicio() {
  const { loja, lojista } = await exigirLoja(), b = banco(), hoje = hojeSP();
  const [vendas, visitas, pedidos, enviar, produtos, dom, c] = await Promise.all([
    certo(b.rpc('vendas_por_dia', { p_loja: loja.id, p_dias: 14 })) as unknown as Promise<{ dia: string; total: number; pedidos: number }[]>, b.from('visitas').select('n').eq('loja_id', loja.id).eq('dia', hoje).maybeSingle(),
    certo(b.from('pedidos').select(COLUNAS_PEDIDO).eq('loja_id', loja.id).neq('status', 'cancelado').order('criado_em', { ascending: false }).limit(4)) as unknown as Promise<PedidoLista[]>, b.from('pedidos').select('id', { count: 'exact', head: true }).eq('loja_id', loja.id).eq('status', 'pago'),
    produtosDaLoja(loja.id, false), b.from('dominios').select('nome,status').eq('loja_id', loja.id).maybeSingle(), config()]);
  const n = enviar.count || 0, baixos = produtos.filter(p => p.ativo && totalEstoque(p) <= 3), frete = loja.recebimento.superfrete || loja.frete.proprios.length || loja.frete.retirada, dia = vendas.find(v => v.dia === hoje)?.total || 0;
  const T: [boolean, NomeIcone, string, string, string, string][] = [
    [n > 0, 'caixa', n > 1 ? `${n} pedidos pagos para enviar` : '1 pedido pago para enviar', 'Gere a etiqueta e poste', '/painel/pedidos?ver=pago', 'Enviar'],
    [!produtos.length, 'etiqueta', 'Cadastrar o primeiro produto', 'Foto, preço, tamanhos e estoque', '/painel/produtos?novo=1', 'Cadastrar'], [!podeVender(loja), 'pix', 'Escolher como receber', 'Mercado Pago ou a sua chave Pix', '/painel/frete#receber', 'Escolher'], [!frete, 'camiao', 'Ligar a entrega', 'SuperFrete, entrega própria ou retirada', '/painel/frete', 'Ligar'],
    [JSON.stringify(loja.rascunho) !== JSON.stringify(loja.publicado) && loja.status !== 'aguardando', 'pincel', 'Publicar as mudanças', 'A aparência tem alterações que ninguém vê ainda', '/editor', 'Abrir'], [baixos.length > 0, 'alerta', baixos.length > 1 ? `${baixos.length} produtos acabando` : '1 produto acabando', baixos.slice(0, 3).map(p => p.nome).join(', '), '/painel/produtos', 'Repor']];
  const fazer = T.filter(t => t[0]), h = Number(new Date().toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo', hour: '2-digit', hour12: false }));
  return (
    <><Cab t={`${h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite'}, ${lojista.nome.split(' ')[0]}`}>{loja.status === 'ativa' ? <a className="bt" href={urlLoja(loja.slug, dom.data as Dominio | null)} target="_blank" rel="noreferrer"><Icone n="olho" />Ver loja</a> : <Link className="bt" href="/editor"><Icone n="pincel" />Montar a loja</Link>}</Cab>
      <div className="resumo"><section><div className="fig"><div><b>{real(dia)}</b><span>vendidos hoje</span></div><div><b>{real(vendas.reduce((a, v) => a + Number(v.total), 0))}</b><span>em 14 dias</span></div><div><b>{visitas.data?.n || 0}</b><span>visitas hoje</span></div></div><Grafico dados={vendas.map(v => ({ dia: dataBR(v.dia), curto: dataBR(v.dia).slice(0, 5), total: Number(v.total), pedidos: v.pedidos }))} /></section>
        <section><h2 className="h2p">Para fazer</h2><ul className="fazer">{fazer.length ? fazer.map(([, i, t, d, l, a]) => <li key={t}><i><Icone n={i} /></i><div><b>{t}</b><p>{d}</p></div><Link className="bt p vaz" href={l}>{a}</Link></li>) : <li className="ok"><i><Icone n="certo" /></i><div><b>Tudo em dia</b><p>Nenhuma tarefa pendente.</p></div></li>}</ul></section></div>
      <section style={{ marginTop: 40 }}><div className="cab-p" style={{ marginBottom: 4 }}><h2 className="h2p" style={{ margin: 0 }}>Últimos pedidos</h2>{pedidos.length > 0 && <Link className="link" href="/painel/pedidos">Ver todos</Link>}</div>{pedidos.length ? <ul>{comEnderecoPublico(pedidos, c).map(p => <LinhaPedido key={p.id} p={p} />)}</ul> : <p style={{ color: 'var(--meia)' }}>Os pedidos aparecem aqui assim que alguém comprar.</p>}</section></>
  );
}
