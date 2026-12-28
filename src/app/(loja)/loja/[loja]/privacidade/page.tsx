import type { Metadata } from 'next';
import { Topo } from '@/loja/secoes';
import { abrirLoja } from '@/servidor/loja';

export const metadata: Metadata = { title: 'Privacidade' };
export default async function Privacidade({ params }: { params: Promise<{ loja: string }> }) {
  const { ctx, info } = await abrirLoja((await params).loja);
  return (
    <><Topo c={ctx} /><main className="lj-pag txt"><h1>Privacidade</h1>
      <p>{info.titular}, {info.documento}, é responsável pelos dados desta loja. A Cashwear hospeda a loja e trata os dados em nome dela.</p>
      <h2>O que é guardado</h2><p>Ao comprar: nome, CPF, e-mail, celular e endereço. Ao se cadastrar nas novidades: só o e-mail. Os dados do cartão são digitados na página do Mercado Pago e não passam por aqui.</p>
      <h2>Para que servem</h2><p>Receber o pagamento, entregar o pedido, emitir documentos fiscais e responder você. O e-mail de novidades só é usado se você se cadastrar.</p>
      <h2>Com quem são divididos</h2><p>Com quem faz o pagamento (Mercado Pago), a entrega (SuperFrete, Correios e transportadoras) e a hospedagem da loja. Nada é vendido.</p>
      <h2>Neste aparelho</h2><p>A sacola fica guardada só no seu navegador. A loja conta visitas sem identificar ninguém.</p>
      <h2>Seus direitos</h2><p>Você pode pedir para ver, corrigir ou apagar os seus dados{info.email && <> pelo e-mail <a href={`mailto:${info.email}`}>{info.email}</a></>}. Dados de compra ficam guardados pelo prazo que a lei fiscal exige.</p>
    </main></>
  );
}
