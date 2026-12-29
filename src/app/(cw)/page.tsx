import type { Metadata } from 'next';
import Link from 'next/link';
import { MODELOS } from '@/lib/modelos';
import { DOMINIO, PLANO, devolucao, parcela, real, realCurto, totalAno } from '@/lib/regras';
import { config } from '@/servidor/config';
import { usuario } from '@/servidor/sessao';
import { Icone } from '@/ui/icone';
import { BotaoTema } from '@/ui/tema';
import { Abertura, Modelos, Pintar, ProvedorNome, Provador } from './vitrine';

export const metadata: Metadata = { alternates: { canonical: '/' } };
export default async function Site() {
  const [c, u] = await Promise.all([config(), usuario()]), max = PLANO.cheio, ate = PLANO.mesesEntrada;
  const D: [string, React.ReactNode][] = [
    ['E se eu sair antes de 12 meses?', <>Você devolve só o que falta do desconto da entrada. Quanto mais tempo ficar, menor o valor: {real(devolucao(3))} após o 3º mês, {real(devolucao(6))} após o 6º, {real(devolucao(9))} após o 9º e nada após o 12º. Nos 7 primeiros dias, pode desistir sem pagar nada.</>],
    ['Preciso ter CNPJ?', 'Não. Você pode abrir a loja com CPF ou com um CNPJ ativo.'],
    ['Como eu recebo?', 'O dinheiro cai direto na sua conta. Você conecta o Mercado Pago, com Pix automático e cartão, ou usa só a sua chave Pix.'],
    ['Vende só roupa?', 'Não. Os modelos nasceram para moda, mas as variações são livres: tamanho, voltagem, peso ou o que o seu produto precisar.'],
    ['Posso usar meu próprio domínio?', <>Sim. O domínio fica no seu nome. Um novo custa {real(PLANO.dominioNovo)} por ano. Se você já tem um, a ligação custa {real(PLANO.dominioProprio)}, uma única vez.</>],
    ['Quais taxas existem além da mensalidade?', 'A tarifa do Mercado Pago, cobrada por ele em cada venda, e o frete das etiquetas que você emitir. A Cashwear não cobra comissão.']];
  return (
    <ProvedorNome>
      <Abertura logado={!!u}><header className="topo"><Link className="marca dis" href="/">cashwear</Link><nav aria-label="Seções"><a href="#modelos">Modelos</a><a href="#preco">Preço</a><a href="#duvidas">Dúvidas</a><Link href={u ? '/painel' : '/entrar'}>{u ? 'Meu painel' : 'Entrar'}</Link></nav><BotaoTema /><Link className="bt p" href={u ? '/painel' : '/criar-conta'}>{u ? 'Abrir painel' : 'Criar loja'}</Link></header></Abertura>
      <section className="banda" id="modelos"><div className="miolo"><h2 className="dis t2">Escolha um modelo e mude o que quiser</h2><Modelos /></div></section>
      <section className="banda prova"><div className="miolo"><h2 className="dis t2">A peça gira, troca de cor e leva a sua marca</h2><p>Camiseta, vestido, calça, bolsa e mais, em 3D, dentro da página do produto. Toque nas peças para experimentar.</p></div><Provador /></section>
      <section className="banda vermelho"><Pintar /></section>
      <section className="banda"><div className="miolo"><h2 className="dis t2">Vendeu, imprimiu, enviou</h2><ol className="passos"><li><b>O cliente paga</b><p>Pix ou cartão, direto na sua conta.</p></li><li><b>A etiqueta sai</b><p>Você gera pelo painel, com a sua conta do SuperFrete.</p></li><li><b>Você posta</b><p>Leva o pacote com a etiqueta já colada.</p></li><li><b>Ele acompanha</b><p>O código de rastreio vai para o cliente.</p></li></ol></div></section>
      <section className="banda preco" id="preco"><div className="miolo"><div><h2 className="dis t2">Um plano, com tudo dentro</h2>
        <div className="barras" role="img" aria-label={`Meses 1 a ${ate}: ${real(PLANO.entrada)}. Meses ${ate + 1} a ${PLANO.meses}: ${real(PLANO.cheio)}. Depois: ${real(PLANO.depois)}.`}>{Array.from({ length: PLANO.meses }, (_, i) => <i key={i} className={i < ate ? 'en' : ''} style={{ '--h': (parcela(i + 1) / max) * 100 } as React.CSSProperties} />)}<i className="dp" style={{ '--h': (PLANO.depois / max) * 100 } as React.CSSProperties} /></div>
        <div className="barras-l"><div><b>{real(PLANO.entrada)}</b>meses 1 a {ate}</div><div><b>{real(PLANO.cheio)}</b>meses {ate + 1} a {PLANO.meses}</div><div><b>{real(PLANO.depois)}</b>depois</div></div>
        <p className="total">Total no primeiro ano: <b>{real(totalAno())}</b>. O valor começa baixo e a diferença volta nas parcelas seguintes. Nenhuma comissão por venda.</p><p style={{ marginTop: 22 }}><Link className="bt verm" href={u ? '/painel' : '/criar-conta'}>Criar minha loja</Link></p></div>
        <div className="tira"><span className="marca dis">cashwear</span><h3>Composição</h3><ul><li><b>{Object.keys(MODELOS).length - 1}</b>modelos prontos, ou comece do zero</li><li><b>3D</b>peças que giram e trocam de cor</li><li><b>1</b>endereço em {DOMINIO}</li><li><b>0%</b>de comissão sobre as suas vendas</li><li><b>Frete</b>calculado pelo CEP, com etiqueta pelo SuperFrete</li></ul><h3 style={{ marginTop: 24 }}>À parte</h3><ul><li><b>{realCurto(PLANO.dominioNovo)}</b>por ano, domínio próprio novo</li><li><b>{realCurto(PLANO.dominioProprio)}</b>uma vez, para ligar um domínio que você já tem</li></ul></div></div></section>
      <section className="banda duvidas" id="duvidas"><div className="miolo"><h2 className="dis t2">Dúvidas</h2><div>{D.map(([p, r]) => <details key={p}><summary>{p}<Icone n="desce" /></summary><p>{r}</p></details>)}</div></div></section>
      <footer className="pe"><div className="miolo"><Link className="marca dis" href="/">cashwear</Link><p>{c.empresa_nome && <>{c.empresa_nome}, CNPJ {c.empresa_cnpj}<br />{c.empresa_endereco}<br /></>}{c.empresa_email && <a href={`mailto:${c.empresa_email}`}>{c.empresa_email}</a>}</p><p><Link href="/termos">Termos de uso</Link>{'   '}<Link href="/privacidade">Privacidade</Link></p></div></footer>
    </ProvedorNome>
  );
}
