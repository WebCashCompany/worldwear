// Seções da loja. O mesmo código desenha a loja publicada, a prévia do editor e as miniaturas.
import dynamic from 'next/dynamic';
import Link from 'next/link';
import type { CSSProperties, ReactNode } from 'react';
import { SEM_FOTO, foto, totalEstoque, type ConfigLoja, type Produto, type Regras, type Secao } from '@/lib/modelos';
import { noPix, parcelas, real, realCurto } from '@/lib/regras';
import { Icone } from '@/ui/icone';
import { estiloLoja } from './paleta';
import { capaViva, corComRecorte, montarPecas, recorteDe, tonsCss, tonsPeca, usaRecorte } from './tons';
import { BotaoSacola } from './sacola';
import { Contagem, FormNovidades, Giro, Palco } from './tres';

const Viva = dynamic(() => import('./viva').then(m => m.Viva)); // letras e movimento só pesam em loja que usa a Capa viva

export type Modo = 'real' | 'editor' | 'mini';
export type CtxLoja = { id: string; config: ConfigLoja; produtos: Produto[]; regras: Regras; base: string; modo: Modo; cartao?: boolean };

export const Elo = ({ c, href, children, ...r }: { c: Pick<CtxLoja, 'base' | 'modo'>; href: string; children: ReactNode; className?: string; style?: CSSProperties; 'aria-label'?: string; 'aria-current'?: 'page' | undefined }) =>
  c.modo === 'real' ? <Link href={c.base + href || '/'} prefetch={false} {...r}>{children}</Link> : <a href={c.base + href || '/'} {...r}>{children}</a>;

export function Img({ src, alt = '', tam = '50vw', className, urgente }: { src?: string; alt?: string; tam?: string; className?: string; urgente?: boolean }) {
  const s = src || SEM_FOTO, duas = s.endsWith('-g.webp');
  return <img src={s} srcSet={duas ? `${s.replace(/-g\.webp$/, '-p.webp')} 560w, ${s} 1500w` : undefined} sizes={duas ? tam : undefined} alt={alt} className={className} loading={urgente ? 'eager' : 'lazy'} fetchPriority={urgente ? 'high' : undefined} decoding="async" />;
}
export const categorias = (p: Produto[]) => [...new Set(p.map(x => x.categoria))];
const urlCat = (c: string) => `/produtos?categoria=${encodeURIComponent(c)}`;
export const Marca = ({ c }: { c: ConfigLoja }) => (c.logo ? <img className="lj-logo" src={c.logo} alt={c.nome} /> : <span className="lj-nome">{c.nome || 'Sua loja'}</span>);

export function Preco({ p, grande }: { p: Produto; grande?: boolean }) {
  return <p className={`lj-preco ${grande ? 'g' : ''}`}>{p.preco_antigo && <><s>{real(p.preco_antigo)}</s> </>}<b>{real(p.preco)}</b></p>;
}
export function Cartao({ p, estilo, c }: { p: Produto; estilo: string; c: CtxLoja }) {
  const verso = p.cores[0]?.fotos[1], href = `/produto/${p.slug}`, det = estilo === 'simples' || estilo === 'compacto', viva = estilo === 'viva', cv = viva ? corComRecorte(p) : undefined, rec = recorteDe(cv);
  return (
    <article className={`lj-card ${estilo}`} style={viva ? tonsCss(tonsPeca(c.config, p, cv)) : undefined}>
      <Elo c={c} href={href} className="lj-foto" aria-label={`Ver ${p.nome}`}>{viva ? <Img src={rec?.src || foto(p)} alt={p.nome} className={rec ? (rec.pe ? 'rec-pe' : 'rec-solta') : 'rec-foto'} tam="(max-width:640px) 48vw, 26vw" /> : <><Img src={foto(p)} alt={p.nome} tam="(max-width:640px) 48vw, 24vw" />{verso && <Img src={verso} className="verso" tam="(max-width:640px) 48vw, 24vw" />}</>}
        {totalEstoque(p) === 0 ? <em>Esgotado</em> : p.preco_antigo ? <em>{Math.round((1 - p.preco / p.preco_antigo) * 100)}% off</em> : null}</Elo>
      <div className="lj-info"><h3><Elo c={c} href={href}>{p.nome}</Elo></h3><Preco p={p} />
        {det && <p className="lj-mini">{c.regras.pix > 0 && <>{real(noPix(p.preco, c.regras.pix))} no Pix</>}{c.cartao && parcelas(p.preco) && <><br />{parcelas(p.preco)}</>}</p>}
        {p.cores.length > 1 && <p className="lj-bolas">{p.cores.map(x => <i key={x.nome} style={{ background: x.hex }} title={x.nome} />)}</p>}</div>
    </article>
  );
}
export function Filtros({ c, atual, busca, ordem }: { c: CtxLoja; atual?: string; busca?: string; ordem?: string }) {
  const q = (o: Record<string, string | undefined>) => { const s = new URLSearchParams(Object.entries(o).filter((e): e is [string, string] => !!e[1])).toString(); return `/produtos${s ? `?${s}` : ''}`; };
  return (
    <div className="lj-filtros">
      <Elo c={c} href={q({ ordem })} aria-current={atual ? undefined : 'page'}>Tudo</Elo>
      {categorias(c.produtos).map(k => <Elo key={k} c={c} href={q({ categoria: k, ordem })} aria-current={atual === k ? 'page' : undefined}>{k}</Elo>)}
      <span className="lj-ordem">{([['', 'Novidades'], ['menor', 'Menor preço'], ['maior', 'Maior preço']] as const).map(([k, t]) => <Elo key={k} c={c} href={q({ categoria: atual, busca, ordem: k })} aria-current={(ordem || '') === k ? 'page' : undefined}>{t}</Elo>)}</span>
    </div>
  );
}

const D = { aviso: Aviso, capa: Capa, categorias: Categorias, produtos: Produtos, destaque: Destaque, faixa: Faixa, beneficios: Beneficios, novidades: Novidades };
type P = { s: Secao; c: CtxLoja; primeira?: boolean };
function Aviso({ s }: P) { return <div className="lj-aviso">{s.texto}</div>; }
function Capa({ s, c, primeira }: P) {
  const t = <><h1>{s.titulo}</h1>{s.texto && <p>{s.texto}</p>}</>, vivo = c.modo !== 'mini';
  const acha = (id?: string | null) => c.produtos.find(p => p.id === id);
  if (s.variante === 'viva') { const pe = montarPecas(s, c.config, c.produtos, c.base), palavra = s.titulo?.trim() || c.config.nome; return pe.length ? <Viva palavra={palavra} pecas={pe} botao={s.botao || 'Comprar'} vivo={vivo} passeio={c.modo === 'real'} real={c.modo === 'real'} /> : <div className="lj-ft"><div className="lj-ft-t"><h1>{palavra}</h1><p>As primeiras peças chegam em breve.</p></div><Img src="/fotos/grupo-1.webp" /></div>; }
  if (s.variante === 'editorial') return <div className="lj-ed"><div className="lj-ed-t">{t}<Elo c={c} href="/produtos" className="lj-bt">{s.botao || 'Ver produtos'}</Elo></div><div className="lj-ed-f"><Img src={s.imagem} urgente={primeira} /></div></div>;
  if (s.variante === 'drop') {
    const p = acha(s.produto) || c.produtos.find(x => x.peca3d === 'moletom') || c.produtos.find(x => x.peca3d) || c.produtos[0];
    return <div className="lj-drop">{p ? <Giro key={p.id} produto={p} vivo={vivo} /> : <div className="lj-3d"><Img src="/fotos/moletom-vinho.webp" /></div>}<div className="lj-drop-t">{t}{s.fim && <Contagem fim={s.fim} />}<Elo c={c} href={p ? `/produto/${p.slug}` : '/produtos'} className="lj-bt">{s.botao || 'Comprar'}</Elo></div></div>;
  }
  if (s.variante === 'podio') {
    const l = (s.lista || []).map(acha).filter((p): p is Produto => !!p), pe = l.length ? l : [...c.produtos.filter(p => p.peca3d), ...c.produtos.filter(p => !p.peca3d)].slice(0, 5);
    return pe.length ? <Palco lista={pe} config={c.config} titulo={s.titulo || c.config.nome} botao={s.botao || 'Comprar'} base={c.base} vivo={vivo} /> : <div className="lj-ft"><div className="lj-ft-t">{t}</div><Img src="/fotos/look-3.webp" /></div>;
  }
  if (s.variante === 'mosaico') {
    const k = categorias(c.produtos).slice(0, 5);
    return k.length ? <div className="lj-mos">{k.map((x, i) => <Elo key={x} c={c} href={urlCat(x)}><Img src={foto(c.produtos.find(p => p.categoria === x))} urgente={!i && primeira} /><span>{!i && <b>{s.titulo}</b>}{x}</span></Elo>)}</div> : <div className="lj-ft"><div className="lj-ft-t">{t}</div><Img src="/fotos/grupo-1.webp" /></div>;
  }
  return <div className="lj-ft"><div className="lj-ft-t">{t}<Elo c={c} href="/produtos" className="lj-bt">{s.botao || 'Ver produtos'}</Elo></div><Img src={s.imagem} urgente={primeira} /></div>;
}
function Categorias({ s, c }: P) {
  const k = categorias(c.produtos), viva = usaRecorte(c.config); if (!k.length) return null;
  return <div className="lj-dentro"><h2>{s.titulo}</h2><div className="lj-cats">{k.map(x => { const p = c.produtos.find(y => y.categoria === x && viva && recorteDe(corComRecorte(y))) || c.produtos.find(y => y.categoria === x), r = viva && p ? recorteDe(corComRecorte(p)) : null; return <Elo key={x} c={c} href={urlCat(x)}><i style={r ? { background: tonsPeca(c.config, p!).campo } : undefined}><Img src={r?.src || foto(p)} className={r ? 'rec' : undefined} tam="170px" /></i>{x}</Elo>; })}</div></div>;
}
function Produtos({ s, c }: P) {
  const n = s.qtd || 4, i = c.produtos.length > (s.inicio || 0) ? s.inicio || 0 : 0, l = c.produtos.slice(i, i + n), estilo = s.estilo || 'simples';
  if (!l.length) return <div className="lj-dentro"><h2>{s.titulo}</h2><p className="lj-vazio">As primeiras peças chegam em breve.</p></div>;
  return <div className="lj-dentro"><h2>{s.titulo}</h2>{s.filtros && <Filtros c={c} />}<div className={`lj-grade ${estilo}`}>{l.map(p => <Cartao key={p.id} p={p} estilo={estilo} c={c} />)}</div>{c.produtos.length > i + n && <p className="lj-todos"><Elo c={c} href="/produtos">Ver todas as peças</Elo></p>}</div>;
}
function Destaque({ s, c }: P) { return <div className="lj-dest"><div className="lj-dest-f"><Img src={s.imagem} /></div><div className="lj-dest-t"><h2>{s.titulo}</h2>{s.texto && <p>{s.texto}</p>}<Elo c={c} href="/produtos" className="lj-bt">{s.botao || 'Ver mais'}</Elo></div></div>; }
function Faixa({ s }: P) { return <div className="lj-faixa">{s.texto}</div>; }
function Beneficios({ c }: P) {
  const { gratis, pix } = c.regras;
  return <div className="lj-dentro"><ul className="lj-bens"><li><Icone n="caixa" t={26} /><b>{gratis ? `Frete grátis acima de ${realCurto(gratis)}` : 'Frete calculado na hora'}</b><span>{gratis ? 'Na entrega mais econômica' : 'Digite o CEP na página da peça'}</span></li>
    <li><Icone n="pix" t={26} /><b>{pix ? `${pix}% de desconto no Pix` : 'Pague com Pix'}</b><span>{c.cartao ? 'Ou em até 6x no cartão' : 'O código aparece ao finalizar'}</span></li><li><Icone n="troca" t={26} /><b>7 dias para desistir</b><span>Contados do recebimento</span></li></ul></div>;
}
function Novidades({ s, c }: P) { return <div className="lj-news"><div><h2>{s.titulo}</h2>{s.texto && <p>{s.texto}</p>}</div><FormNovidades loja={c.id} vivo={c.modo === 'real'} /></div>; }

export function Topo({ c, busca, viva }: { c: CtxLoja; busca?: string; viva?: boolean }) {
  const { config: g } = c, k = categorias(c.produtos);
  return (
    <header className={`lj-topo ${g.cab} ${viva ? 'viva' : ''}`}>
      <Elo c={c} href="/" className="lj-marca" aria-label={`${g.nome}, início`}><Marca c={g} /></Elo>
      {g.cab === 'busca' ? <form className="lj-busca" action={`${c.base}/produtos`} role="search"><Icone n="busca" /><input name="busca" type="search" placeholder="Buscar peça ou cor" aria-label="Buscar" defaultValue={busca} key={busca} /></form>
        : <nav aria-label="Categorias">{k.length ? k.slice(0, 6).map(x => <Elo key={x} c={c} href={urlCat(x)}>{x}</Elo>) : <Elo c={c} href="/produtos">Produtos</Elo>}</nav>}
      <BotaoSacola />
    </header>
  );
}
export type InfoRodape = { titular: string; documento: string; endereco: string; email?: string; whatsapp?: string; instagram?: string };
export function Rodape({ c, info }: { c: CtxLoja; info?: InfoRodape }) {
  return (
    <footer className="lj-pe">
      <div><Marca c={c.config} />{info && <p className="lj-legal">{info.titular}, {info.documento}<br />{info.endereco}</p>}</div>
      <nav aria-label="Rodapé"><Elo c={c} href="/produtos">Todos os produtos</Elo>{categorias(c.produtos).slice(0, 6).map(k => <Elo key={k} c={c} href={urlCat(k)}>{k}</Elo>)}<Elo c={c} href="/trocas">Trocas e devoluções</Elo><Elo c={c} href="/privacidade">Privacidade</Elo></nav>
      <div className="lj-fala">{info?.whatsapp && <a href={`https://wa.me/55${info.whatsapp}`} target="_blank" rel="noreferrer">WhatsApp</a>}{info?.instagram && <a href={`https://instagram.com/${info.instagram}`} target="_blank" rel="noreferrer">Instagram</a>}{info?.email && <a href={`mailto:${info.email}`}>{info.email}</a>}<small>Loja feita na Cashwear</small></div>
    </footer>
  );
}
/** Página inicial completa. No editor, cada seção leva a marca para poder ser clicada. */
export function PaginaInicial({ c, sel }: { c: CtxLoja; sel?: string | null }) {
  const s = c.config.secoes, aviso = s[0]?.tipo === 'aviso' ? s[0] : null, resto = aviso ? s.slice(1) : s;
  const faz = (x: Secao, i: number) => { const T = D[x.tipo]; return <section key={x.id} className={`t-${x.tipo} ${sel === x.id ? 'sel' : ''}`} data-sec={c.modo === 'editor' ? x.id : undefined}><T s={x} c={c} primeira={i === 0} /></section>; };
  // Com a Capa viva na abertura, o topo da loja fica sobre a cor da peça
  const viva = resto[0] && resto[0] === capaViva(c.config) && c.produtos.length > 0, tom = viva ? montarPecas(resto[0], c.config, c.produtos, c.base)[0] : null;
  const miolo = <>{aviso && faz(aviso, 1)}<Topo c={c} viva={viva} />{viva && faz(resto[0], 0)}<main>{s.length ? resto.map((x, i) => (viva && !i ? null : faz(x, i))) : <div className="lj-branco"><h2>{c.modo === 'real' ? 'Loja em montagem' : 'Página em branco'}</h2><p>{c.modo === 'real' ? 'Volte em breve.' : 'Adicione a primeira seção no painel ao lado.'}</p></div>}</main></>;
  return tom ? <div className="lj-v1" style={tonsCss(tom)}>{miolo}</div> : miolo;
}
export const MolduraLoja = ({ config, modo, children }: { config: ConfigLoja; modo: Modo; children: ReactNode }) => <div className={`loja ${modo}`} style={estiloLoja(config)}>{children}</div>;
