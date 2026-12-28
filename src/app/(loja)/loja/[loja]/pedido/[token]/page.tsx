import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Topo } from '@/loja/secoes';
import { Acompanhar, Copiar } from '@/loja/acompanhar';
import { banco } from '@/servidor/banco';
import { config } from '@/servidor/config';
import { comEnderecoPublico } from '@/servidor/imagens';
import { abrirLoja } from '@/servidor/loja';
import { conferirPagamento, urlRastreio, type Pedido } from '@/servidor/pedidos';
import { qrSvg } from '@/servidor/qr';
import { STATUS, dataHoraBR, mascara, real } from '@/lib/regras';

export const metadata: Metadata = { title: 'Seu pedido', robots: { index: false }, referrer: 'no-referrer' };
export default async function PaginaPedido({ params }: { params: Promise<{ loja: string; token: string }> }) {
  const { loja: chave, token } = await params, { loja, ctx, info } = await abrirLoja(chave); if (!/^[0-9a-f-]{36}$/.test(token)) notFound();
  const ler = async () => (await banco().from('pedidos').select('*').eq('token', token).eq('loja_id', loja.id).maybeSingle()).data as Pedido | null;
  let p = await ler(); if (!p) notFound(); if (await conferirPagamento(p).catch(() => false)) p = (await ler())!; p = comEnderecoPublico(p, await config());
  const espera = p.status === 'aguardando', copia = espera ? p.pix_copia : null, qr = copia ? await qrSvg(copia) : '';
  const zap = info.whatsapp && `https://wa.me/55${info.whatsapp}?text=${encodeURIComponent(`Olá! Sobre o pedido ${p.numero}:`)}`;
  const passos: [string, string | null][] = p.status === 'cancelado' ? [['Pedido feito', p.criado_em], ['Cancelado', p.cancelado_em]] : [['Pedido feito', p.criado_em], ['Pagamento confirmado', p.pago_em], [p.envio.tipo === 'retirada' ? 'Pronto para retirar' : 'Enviado', p.enviado_em], [p.envio.tipo === 'retirada' ? 'Retirado' : 'Entregue', p.entregue_em]];
  return (
    <><Topo c={ctx} /><main className="lj-pag"><Acompanhar token={token} status={p.status} vivo={espera} />
      <h1>{espera ? 'Falta só pagar' : p.status === 'cancelado' ? 'Pedido cancelado' : p.status === 'entregue' ? 'Pedido entregue' : 'Pedido confirmado'}</h1>
      <div className="lj-cmp"><div>
        <p>Pedido nº {p.numero}. {STATUS[p.status]}.</p>
        {copia && <div className="lj-copia"><div className="lj-qr" role="img" aria-label="QR Code do Pix" dangerouslySetInnerHTML={{ __html: qr }} /><p>Abra o aplicativo do banco, escolha Pix e aponte a câmera, ou copie o código. Valor: <b>{real(p.total)}</b>.{p.expira_em && ` Vale até ${dataHoraBR(p.expira_em)}.`}</p><code>{copia}</code><Copiar texto={copia} /></div>}
        {espera && p.pagamento === 'pix_chave' && <p className="lj-nota">Depois de pagar, a loja confere e confirma o pedido.{zap && <> Para agilizar, <a href={zap}>envie o comprovante no WhatsApp</a>.</>}</p>}
        {espera && p.mp_link && <p style={{ margin: '18px 0' }}><a className="lj-bt" href={p.mp_link}>Pagar com cartão</a></p>}
        {p.rastreio && <p className="lj-nota">Código de rastreio: <b>{p.rastreio}</b>. <a href={urlRastreio(p.rastreio)} target="_blank" rel="noreferrer">Ver onde está</a></p>}
        <ol className="lj-anda">{passos.map(([t, q]) => <li key={t} className={q ? 'ja' : ''}><div><b>{t}</b>{q && <><br /><small>{dataHoraBR(q)}</small></>}</div></li>)}</ol>
        {p.envio.tipo !== 'retirada' && <p>Entrega por {p.envio.nome} em {p.endereco.rua}, {p.endereco.numero}{p.endereco.complemento && `, ${p.endereco.complemento}`}, {p.endereco.bairro}, {p.endereco.cidade}/{p.endereco.uf}, CEP {mascara.cep(p.endereco.cep)}.</p>}
        {zap && <p><a href={zap}>Falar com a loja</a></p>}
      </div>
      <aside className="lj-lado"><ul className="lj-itens">{p.itens.map((i, n) => <li key={n}>{i.foto ? <img src={i.foto} alt="" /> : <span className="im" />}<div><b>{i.nome}</b><span>{i.cor}, {i.tam}{i.qtd > 1 && `, ${i.qtd} unidades`}</span></div><b>{real(i.preco * i.qtd)}</b></li>)}</ul>
        <div className="lj-contas"><div><span>Peças</span><span>{real(p.subtotal)}</span></div>{p.desconto > 0 && <div><span>Desconto no Pix</span><span>−{real(p.desconto)}</span></div>}<div><span>{p.envio.nome}</span><span>{p.frete ? real(p.frete) : 'Grátis'}</span></div><div className="tt"><b>Total</b><b>{real(p.total)}</b></div></div></aside></div>
    </main></>
  );
}
