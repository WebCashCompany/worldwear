import type { Metadata } from 'next';
import { mascara } from '@/lib/regras';
import { exigirLoja } from '@/servidor/sessao';
import { SERVICOS } from '@/servidor/superfrete';
import { Cab } from '../partes';
import { Entregas, Promocoes, Receber, SuperFrete } from './formularios';

export const metadata: Metadata = { title: 'Frete e pagamento' };
export default async function Frete() {
  const { loja, lojista } = await exigirLoja(), r = loja.recebimento;
  return (
    <><Cab t="Frete e pagamento" /><div className="duas">
      <div><SuperFrete nome={r.superfrete} origem={mascara.cep(lojista.cep)} frete={loja.frete} servicos={Object.entries(SERVICOS)} /><Entregas frete={loja.frete} /></div>
      <div id="receber"><Receber mp={r.mercadopago} pix={{ chave: r.pix_chave || '', nome: r.pix_nome || lojista.razao || lojista.nome, cidade: r.pix_cidade || lojista.cidade }} /><Promocoes regras={loja.regras} /></div>
    </div></>
  );
}
