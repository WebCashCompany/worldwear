import type { Metadata } from 'next';
import { Cartao, Elo, Filtros, Topo } from '@/loja/secoes';
import { semAcento } from '@/lib/regras';
import { abrirLoja } from '@/servidor/loja';

type P = { params: Promise<{ loja: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };
const um = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)?.slice(0, 80) || undefined;
const POR_PAGINA = 24;
export async function generateMetadata({ searchParams }: P): Promise<Metadata> { const q = await searchParams; return { title: um(q.categoria) || 'Todos os produtos', robots: um(q.busca) ? { index: false } : undefined }; }

export default async function Produtos({ params, searchParams }: P) {
  const { ctx: c } = await abrirLoja((await params).loja), q = await searchParams, categoria = um(q.categoria), busca = um(q.busca), ordem = um(q.ordem), pagina = Math.max(1, Number(um(q.pagina)) || 1);
  const n = (s: string) => semAcento(s).toLowerCase(); let l = c.produtos;
  if (categoria) l = l.filter(p => p.categoria === categoria);
  if (busca) { const t = n(busca).split(/\s+/).filter(Boolean); l = l.filter(p => { const x = n(`${p.nome} ${p.categoria} ${p.cores.map(k => k.nome).join(' ')}`); return t.every(y => x.includes(y)); }); }
  if (ordem === 'menor' || ordem === 'maior') l = [...l].sort((a, b) => (ordem === 'menor' ? a.preco - b.preco : b.preco - a.preco));
  const total = Math.ceil(l.length / POR_PAGINA), ver = l.slice((pagina - 1) * POR_PAGINA, pagina * POR_PAGINA), estilo = c.config.secoes.find(s => s.tipo === 'produtos')?.estilo || 'simples';
  const link = (p: number) => `/produtos?${new URLSearchParams(Object.entries({ categoria, busca, ordem, pagina: p > 1 ? String(p) : undefined }).filter((e): e is [string, string] => !!e[1]))}`;
  return (
    <><Topo c={c} busca={busca} /><main className="lj-dentro">
      <h1 style={{ fontSize: 'clamp(30px,4.4cqi,58px)' }}>{busca ? `Busca: ${busca}` : categoria || 'Todos os produtos'}</h1>
      <Filtros c={c} atual={categoria} busca={busca} ordem={ordem} />
      {ver.length ? <div className={`lj-grade ${estilo}`}>{ver.map(p => <Cartao key={p.id} p={p} estilo={estilo} c={c} />)}</div> : <p className="lj-vazio">{c.produtos.length ? <>Nenhuma peça encontrada. <Elo c={c} href="/produtos">Ver todas</Elo></> : 'As primeiras peças chegam em breve.'}</p>}
      {total > 1 && <p className="lj-todos">{pagina > 1 && <Elo c={c} href={link(pagina - 1)}>Anteriores</Elo>} <span>Página {pagina} de {total}</span> {pagina < total && <Elo c={c} href={link(pagina + 1)}>Próximas</Elo>}</p>}
    </main></>
  );
}
