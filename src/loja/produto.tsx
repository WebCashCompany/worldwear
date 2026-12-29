'use client';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { SEM_FOTO, chaveEstoque, totalEstoque, type Produto, type Recorte, type Regras } from '@/lib/modelos';
import { mascara, noPix, parcelas, real } from '@/lib/regras';
import { Icone } from '@/ui/icone';
import type { Giro } from '@/3d/cenas';
import { Img, Preco } from './secoes';
import { useSacola } from './sacola';
import { parado, temWebGL } from './tres';

/** Cartaz da Capa viva: nome da peça em letras gigantes, já desenhado no servidor, e o recorte de cada cor. */
export type CartazProduto = { linhas: { d: string; vb: string }[]; cores: ({ campo: string; letra: string; tinta: string; recorte: Recorte } | null)[] };
const Cartaz = ({ c, i, alt }: { c: CartazProduto; i: number; alt: string }) => { const x = c.cores[i]!; return <div className="lj-cartaz" style={{ '--campo': x.campo, '--letra': x.letra } as React.CSSProperties}><div className="lj-v-l" aria-hidden="true">{c.linhas.map((l, n) => <svg key={n} viewBox={l.vb} preserveAspectRatio="none"><path d={l.d} /></svg>)}</div><img src={x.recorte.src} alt={alt} className={x.recorte.pe ? 'rec-pe' : 'rec-solta'} style={{ '--r': x.recorte.r } as React.CSSProperties} fetchPriority="high" /></div>; };

type Frete = { id: string; nome: string; preco: number; prazo: number; tipo: string };
export const prazoTxt = (f: Pick<Frete, 'prazo' | 'tipo'>) => (f.tipo === 'retirada' ? 'combine com a loja' : f.prazo > 0 ? `até ${f.prazo} ${f.prazo > 1 ? 'dias úteis' : 'dia útil'}` : 'prazo a combinar');

export function PaginaProduto({ p, loja, regras, cartao, vende, whatsapp, volta, cartaz }: { cartaz?: CartazProduto; p: Produto; loja: string; regras: Regras; cartao: boolean; vende: boolean; whatsapp?: string; volta: ReactNode }) {
  const tem = (c: string, t: string) => p.estoque[chaveEstoque(c, t)] || 0;
  const [cor, setCor] = useState(() => Math.max(0, p.cores.findIndex(c => p.tamanhos.some(t => tem(c.nome, t))))), [tam, setTam] = useState(p.tamanhos.length === 1 ? p.tamanhos[0] : ''), [n, setN] = useState(0), [erro, setErro] = useState('');
  const [tresd, setTresd] = useState<'' | 'pode' | 'indo' | 'vivo'>(''), visor = useRef<HTMLDivElement>(null), giro = useRef<Giro | null>(null), sacola = useSacola();
  const [cep, setCep] = useState(''), [fretes, setFretes] = useState<Frete[] | null>(null), [avisoCep, setAvisoCep] = useState(''), [calculando, setCalculando] = useState(false);
  const c = p.cores[cor], fotos = c.fotos.length ? c.fotos : [p.cores.find(x => x.fotos[0])?.fotos[0] || SEM_FOTO], tem0 = !!cartaz?.cores[cor], k = tem0 ? n - 1 : n, qtd = tam ? tem(c.nome, tam) : null, esgotado = totalEstoque(p) === 0;
  useEffect(() => { if (p.peca3d && temWebGL()) setTresd('pode'); return () => giro.current?.destruir(); }, [p.peca3d]);

  const escolherCor = (i: number) => { setCor(i); setN(0); setErro(''); giro.current?.cor(p.cores[i].hex); if (tam && p.tamanhos.length > 1 && !tem(p.cores[i].nome, tam)) setTam(''); };
  const abrir3d = async () => { setTresd('indo'); try { const m = await import('@/3d/cenas'); giro.current = await m.montarGiro(visor.current!, { peca: p.peca3d!, cor: c.hex, estampa: p.estampa3d, parado: parado(), perto: 1 }); setTresd('vivo'); } catch { setTresd('pode'); setErro('Não foi possível abrir o 3D neste aparelho.'); } };
  const fechar3d = () => { giro.current?.destruir(); giro.current = null; setTresd('pode'); };
  const adicionar = () => {
    if (!tam) return setErro(`Escolha uma opção em ${p.nome_tam.toLowerCase()}.`);
    setErro(sacola.adicionar({ produto_id: p.id, slug: p.slug, nome: p.nome, cor: c.nome, tam, foto: fotos[0], preco: p.preco, qtd: 1, max: tem(c.nome, tam) }));
  };
  const calcular = async (e: React.FormEvent) => {
    e.preventDefault(); if (cep.length !== 9) return setAvisoCep('O CEP tem 8 números.');
    setCalculando(true); setAvisoCep(''); setFretes(null);
    const r = await fetch('/api/loja/frete', { method: 'POST', body: JSON.stringify({ loja, cep, itens: [{ produto_id: p.id, qtd: 1 }] }) }).then(x => x.json()).catch(() => null);
    setCalculando(false); if (!r?.opcoes) return setAvisoCep(r?.erro || 'Não deu para calcular agora. Tente de novo.');
    if (!r.opcoes.length) return setAvisoCep('Não encontramos entrega para este CEP. Fale com a loja.'); setFretes(r.opcoes);
  };
  return (
    <div className="lj-pp">
      <div className="lj-pp-f">
        <div className="lj-visor" ref={visor}>{k < 0 ? <Cartaz c={cartaz!} i={cor} alt={`${p.nome}, ${c.nome}`} /> : <Img key={fotos[k]} src={fotos[k]} alt={`${p.nome}, ${c.nome}`} urgente tam="(max-width:640px) 92vw, 56vw" />}</div>
        {tresd && <button className="lj-ver3d" onClick={tresd === 'vivo' ? fechar3d : abrir3d} disabled={tresd === 'indo'} style={{ top: 16, bottom: 'auto' }}><Icone n={tresd === 'vivo' ? 'fecha' : 'cubo'} />{tresd === 'vivo' ? 'Ver fotos' : tresd === 'indo' ? 'Abrindo…' : 'Girar em 3D'}</button>}
        {fotos.length + +tem0 > 1 && tresd !== 'vivo' && <div className="lj-minis">{tem0 && <button onClick={() => setN(0)} aria-current={n === 0} aria-label="Cartaz da peça" style={{ '--sup': cartaz!.cores[cor]!.campo } as React.CSSProperties}><Img src={cartaz!.cores[cor]!.recorte.src} className="rec" tam="68px" /></button>}{fotos.map((f, i) => <button key={f} onClick={() => setN(i + +tem0)} aria-current={i === k} aria-label={`Foto ${i + 1}`}><Img src={f} tam="68px" /></button>)}</div>}
      </div>
      <div className="lj-pp-t">
        {volta}<h1>{p.nome}</h1><Preco p={p} grande />
        <p className="lj-mini">{regras.pix > 0 && `${real(noPix(p.preco, regras.pix))} no Pix`}{regras.pix > 0 && cartao && parcelas(p.preco) && ' ou '}{cartao && parcelas(p.preco)}</p>
        <fieldset><legend>{p.nome_cor}: <span>{c.nome}</span></legend><div className="lj-cores">{p.cores.map((x, i) => <button key={x.nome} onClick={() => escolherCor(i)} aria-pressed={i === cor} aria-label={x.nome} title={x.nome} style={{ '--c': x.hex } as React.CSSProperties} />)}</div></fieldset>
        <fieldset><legend>{p.nome_tam}</legend><div className="lj-tams">{p.tamanhos.map(t => <button key={t} onClick={() => { setTam(t); setErro(''); }} aria-pressed={tam === t} disabled={!tem(c.nome, t)} title={tem(c.nome, t) ? undefined : 'Esgotado'}>{t}</button>)}</div></fieldset>
        {qtd !== null && qtd > 0 && qtd <= 3 && <p className="lj-estq">{qtd === 1 ? 'Última unidade' : `Restam ${qtd} unidades`}</p>}
        {vende ? <button className="lj-bt cheio" onClick={adicionar} disabled={esgotado}>{esgotado ? 'Esgotado' : 'Adicionar à sacola'}</button> : whatsapp ? <a className="lj-bt cheio" href={`https://wa.me/55${whatsapp}?text=${encodeURIComponent(`Olá! Quero a peça ${p.nome}, ${c.nome}${tam ? `, ${tam}` : ''}.`)}`} target="_blank" rel="noreferrer">Comprar pelo WhatsApp</a> : <p className="lj-nota">Esta loja ainda está ligando a forma de pagamento.</p>}
        <p className="lj-erro" role="alert">{erro}</p>
        <form className="lj-cep" onSubmit={calcular} noValidate><label htmlFor="cep">Calcular frete</label><div><input id="cep" inputMode="numeric" autoComplete="postal-code" placeholder="00000-000" value={cep} onChange={e => setCep(mascara.cep(e.target.value))} /><button disabled={calculando}>{calculando ? 'Calculando…' : 'Calcular'}</button></div></form>
        {avisoCep && <p className="lj-erro" role="alert">{avisoCep}</p>}
        {fretes && <ul className="lj-fretes" aria-live="polite">{fretes.map(f => <li key={f.id}><b>{f.nome}</b><span>{prazoTxt(f)}</span><b>{f.preco ? real(f.preco) : 'Grátis'}</b></li>)}</ul>}
        {p.descricao && <p className="lj-desc">{p.descricao}</p>}
      </div>
    </div>
  );
}
