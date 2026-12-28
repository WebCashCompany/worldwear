import type { Metadata } from 'next';
import { Topo } from '@/loja/secoes';
import { FormCompra } from '@/loja/comprar';
import { abrirLoja } from '@/servidor/loja';

export const metadata: Metadata = { title: 'Finalizar compra', robots: { index: false } };
export default async function Comprar({ params }: { params: Promise<{ loja: string }> }) {
  const { loja, ctx, vende, info } = await abrirLoja((await params).loja), r = loja.recebimento;
  return (
    <><Topo c={ctx} /><main className="lj-pag"><h1>Finalizar compra</h1>
      {vende ? <FormCompra loja={loja.id} base={ctx.base} regras={ctx.regras} formas={r.mercadopago ? ['pix', 'cartao'] : ['pix_chave']} /> : <p className="lj-nota">Esta loja ainda está ligando a forma de pagamento.{info.whatsapp && <> <a href={`https://wa.me/55${info.whatsapp}`}>Fale com ela no WhatsApp</a>.</>}</p>}
    </main></>
  );
}
