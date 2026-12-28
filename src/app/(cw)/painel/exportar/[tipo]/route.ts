import { STATUS, dataHoraBR, type StatusPedido } from '@/lib/regras';
import { banco, certo } from '@/servidor/banco';
import { ENDERECO } from '@/servidor/config';
import { FORMAS, type Pedido } from '@/servidor/pedidos';
import { exigirLoja } from '@/servidor/sessao';
import { produtosDaLoja } from '@/servidor/loja';

type Linha = (string | number | null | undefined)[];
/** Planilha que abre no Excel em português. Texto que começa com sinal de fórmula é neutralizado. */
const csv = (l: Linha[]) => '\ufeff' + l.map(x => x.map(v => { let t = String(v ?? ''); if (typeof v === 'string' && /^[=+\-@\t\r]/.test(t)) t = `'${t}`; return /[";\n\r]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t; }).join(';')).join('\r\n');
const valor = (c: number) => (c / 100).toFixed(2).replace('.', ',');
async function tudo<T>(f: (de: number, ate: number) => PromiseLike<{ data: unknown; error: { message: string } | null }>) { const l: T[] = []; for (let i = 0; i < 100_000; i += 1000) { const p = await certo(f(i, i + 999)) as T[]; l.push(...p); if (p.length < 1000) break; } return l; }

export async function GET(_: Request, { params }: { params: Promise<{ tipo: string }> }) {
  const { loja } = await exigirLoja(), { tipo } = await params, b = banco(); let l: Linha[];
  if (tipo === 'pedidos') l = [['Pedido', 'Data', 'Situação', 'Cliente', 'CPF', 'E-mail', 'Celular', 'Itens', 'Peças', 'Desconto', 'Frete', 'Total', 'Pagamento', 'Entrega', 'Rastreio', 'Endereço', 'Cidade', 'UF', 'CEP'], ...(await tudo<Pedido>((a, z) => b.from('pedidos').select('*').eq('loja_id', loja.id).order('numero').range(a, z))).map(p => [p.numero, dataHoraBR(p.criado_em), STATUS[p.status as StatusPedido], p.cliente.nome, p.cliente.cpf, p.cliente.email, p.cliente.telefone, p.itens.map(i => `${i.qtd} x ${i.nome} (${i.cor}, ${i.tam})`).join(' | '), valor(p.subtotal), valor(p.desconto), valor(p.frete), valor(p.total), FORMAS[p.pagamento], p.envio.nome, p.rastreio, [p.endereco.rua, p.endereco.numero, p.endereco.complemento, p.endereco.bairro].filter(Boolean).join(', '), p.endereco.cidade, p.endereco.uf, p.endereco.cep])];
  else if (tipo === 'clientes') l = [['Nome', 'E-mail', 'Celular', 'Cidade', 'Pedidos', 'Total', 'Última compra'], ...(await tudo<{ nome: string; email: string; telefone: string; cidade: string; pedidos: number; total: number; ultima: string }>((a, z) => b.from('clientes').select('*').eq('loja_id', loja.id).order('email').range(a, z))).map(c => [c.nome, c.email, c.telefone, c.cidade, c.pedidos, valor(c.total), dataHoraBR(c.ultima)])];
  else if (tipo === 'produtos') l = [['Produto', 'Categoria', 'Preço', 'Preço antigo', 'Opção', 'Tamanho', 'Estoque', 'Peso (g)', 'Na loja', 'Descrição', 'Fotos'], ...(await produtosDaLoja(loja.id, false)).flatMap(p => p.cores.flatMap(c => p.tamanhos.map(t => [p.nome, p.categoria, valor(p.preco), p.preco_antigo ? valor(p.preco_antigo) : '', c.nome, t, p.estoque[`${c.nome}|${t}`] || 0, p.peso, p.ativo ? 'Sim' : 'Não', p.descricao, c.fotos.map(f => ENDERECO() + f).join(' ')])))];
  else if (tipo === 'novidades') l = [['E-mail', 'Cadastro'], ...(await tudo<{ email: string; criado_em: string }>((a, z) => b.from('assinantes').select('*').eq('loja_id', loja.id).order('criado_em').range(a, z))).map(a => [a.email, dataHoraBR(a.criado_em)])];
  else return new Response(null, { status: 404 });
  return new Response(csv(l), { headers: { 'content-type': 'text/csv; charset=utf-8', 'content-disposition': `attachment; filename="${loja.slug}-${tipo}.csv"`, 'cache-control': 'no-store' } });
}
