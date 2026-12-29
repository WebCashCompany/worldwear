'use client';
import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';
import { foto, totalEstoque, type Produto } from '@/lib/modelos';
import { real, semAcento } from '@/lib/regras';
import { Img } from '@/loja/secoes';
import { avisar, confirmar, useAcao } from '@/ui/avisos';
import { Chave } from '@/ui/campo';
import { Icone } from '@/ui/icone';
import { excluirProduto, lerProduto, mostrarProduto } from '../acoes';
import { Cab } from '../partes';
import { Folha } from './folha';

export function Lista({ produtos, novo, viva }: { produtos: Produto[]; novo: boolean; viva: boolean }) {
  const r = useRouter(), [busca, setBusca] = useState(''), [cat, setCat] = useState(''), [aberto, setAberto] = useState<Produto | 'novo' | null>(novo ? 'novo' : null), [muda, setMuda] = useState<Record<string, boolean>>({}), [rodando, rodar] = useAcao(), [ate, setAte] = useState(60);
  const cats = useMemo(() => [...new Set(produtos.map(p => p.categoria))].sort((a, b) => a.localeCompare(b)), [produtos]), n = (s: string) => semAcento(s).toLowerCase();
  const l = produtos.filter(p => (!cat || p.categoria === cat) && (!busca || n(p.nome).includes(n(busca))));
  const abrir = async (id: string) => { const x = await rodar(() => lerProduto(id)); if (x?.ok) setAberto(x.produto); }; // lê de novo para o estoque estar em dia
  const liga = async (p: Produto) => { const v = !(muda[p.id] ?? p.ativo); setMuda(m => ({ ...m, [p.id]: v })); const x = await rodar(() => mostrarProduto(p.id, v)); if (x?.ok) avisar(v ? `${p.nome} aparece na loja` : `${p.nome} foi escondido da loja`); else setMuda(m => ({ ...m, [p.id]: !v })); };
  const apaga = async (p: Produto) => { if (await confirmar({ titulo: `Excluir ${p.nome}?`, texto: 'O produto sai da loja e o estoque é apagado. Os pedidos antigos continuam guardados.', acao: 'Excluir produto', perigo: true })) { const x = await rodar(() => excluirProduto(p.id), { ok: 'Produto excluído' }); if (x?.ok) r.refresh(); } };
  const fecha = (salvou?: boolean) => { setAberto(null); if (novo) r.replace('/painel/produtos'); if (salvou) r.refresh(); };
  return (
    <><Cab t="Produtos" s={produtos.length ? `${produtos.length} ${produtos.length > 1 ? 'cadastrados' : 'cadastrado'}` : undefined}><button className="bt verm" onClick={() => setAberto('novo')}><Icone n="mais" />Novo produto</button></Cab>
      {!produtos.length ? <div className="vazio"><p>Cadastre a primeira peça: uma foto, o preço, os tamanhos e quantas você tem. Ela aparece na loja na hora.</p></div> : <>
        <div className="ferr"><label className="busca"><Icone n="busca" /><input type="search" placeholder="Buscar produto" aria-label="Buscar produto" value={busca} onChange={e => setBusca(e.target.value)} /></label>{cats.length > 1 && <select className="ent" style={{ width: 'auto' }} aria-label="Categoria" value={cat} onChange={e => setCat(e.target.value)}><option value="">Todas as categorias</option>{cats.map(c => <option key={c}>{c}</option>)}</select>}<a className="bt vaz" href="/painel/exportar/produtos">Baixar planilha</a></div>
        <table className="prods tab-p"><thead><tr><th><span className="so-leitor">Foto</span></th><th>Produto</th><th className="oc">Categoria</th><th className="num">Preço</th><th className="num oc">Estoque</th><th>Na loja</th><th><span className="so-leitor">Excluir</span></th></tr></thead>
          <tbody>{l.slice(0, ate).map(p => { const q = totalEstoque(p), on = muda[p.id] ?? p.ativo; return (
            <tr key={p.id}><td><Img src={foto(p)} tam="60px" /></td><td><button className="nome" onClick={() => abrir(p.id)} disabled={rodando}>{p.nome}</button><small>{p.cores.length} {p.cores.length > 1 ? 'opções' : 'opção'}, {p.tamanhos.join(' ')}</small></td><td className="oc">{p.categoria}</td><td className="num">{real(p.preco)}</td><td className="num oc"><span className={q <= 3 ? 'baixo' : ''}>{q}{q === 0 ? ', esgotado' : q <= 3 ? ', repor' : ''}</span></td><td><Chave ligada={on} rotulo={`Mostrar ${p.nome} na loja`} onClick={() => liga(p)} /></td><td className="oc"><button className="iq" onClick={() => apaga(p)} aria-label={`Excluir ${p.nome}`}><Icone n="lixo" /></button></td></tr>); })}
            {!l.length && <tr><td colSpan={7} style={{ padding: '32px 0' }}>Nenhum produto encontrado.</td></tr>}</tbody></table>
        {l.length > ate && <p style={{ marginTop: 18 }}><button className="bt vaz" onClick={() => setAte(ate + 100)}>Mostrar mais</button></p>}</>}
      {aberto && <Folha key={aberto === 'novo' ? 'novo' : aberto.id} produto={aberto === 'novo' ? null : aberto} categorias={cats} viva={viva} fechar={fecha} />}</>
  );
}
