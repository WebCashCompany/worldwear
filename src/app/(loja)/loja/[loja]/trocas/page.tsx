import type { Metadata } from 'next';
import { Topo } from '@/loja/secoes';
import { abrirLoja } from '@/servidor/loja';

export const metadata: Metadata = { title: 'Trocas e devoluções' };
export default async function Trocas({ params }: { params: Promise<{ loja: string }> }) {
  const { ctx, loja, info } = await abrirLoja((await params).loja);
  return (
    <><Topo c={ctx} /><main className="lj-pag txt"><h1>Trocas e devoluções</h1>
      <h2>Desistência</h2><p>Você pode desistir da compra em até 7 dias depois de receber, sem precisar explicar o motivo. A loja devolve tudo o que você pagou, inclusive o frete, como manda o artigo 49 do Código de Defesa do Consumidor.</p>
      <h2>Peça com defeito</h2><p>Se a peça chegar com defeito, avise a loja. O prazo para reclamar é de 30 dias para produtos não duráveis e 90 dias para duráveis, contados do recebimento.</p>
      {loja.politica_troca && <><h2>Trocas nesta loja</h2>{loja.politica_troca.split(/\n+/).map((t, i) => <p key={i}>{t}</p>)}</>}
      <h2>Como pedir</h2><p>Fale com {info.titular}{info.whatsapp && <> pelo <a href={`https://wa.me/55${info.whatsapp}`}>WhatsApp</a></>}{info.email && <>{info.whatsapp ? ' ou' : ''} pelo e-mail <a href={`mailto:${info.email}`}>{info.email}</a></>} e informe o número do pedido.</p>
    </main></>
  );
}
