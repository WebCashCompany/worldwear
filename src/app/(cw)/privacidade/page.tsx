import type { Metadata } from 'next';
import Link from 'next/link';
import { config } from '@/servidor/config';

export const metadata: Metadata = { title: 'Privacidade', alternates: { canonical: '/privacidade' } };
export default async function Privacidade() {
  const c = await config();
  return (
    <main className="tx"><Link className="marca dis" href="/">cashwear</Link><h1 className="dis">Privacidade</h1>
      <h2>O que guardamos de quem cria uma loja</h2><p>Nome, CPF, CNPJ quando houver, data de nascimento, telefone, e-mail e endereço. Usamos para fazer o contrato, cobrar a mensalidade, calcular o frete e falar com você. No contrato, guardamos também a data, a hora, o endereço IP e o navegador da assinatura.</p>
      <h2>O que guardamos de quem compra em uma loja</h2><p>Nome, CPF, contato, endereço de entrega e itens do pedido. Esses dados pertencem à loja onde a compra foi feita. A Cashwear só os guarda em nome dela.</p>
      <h2>Com quem compartilhamos</h2><p>Com os serviços necessários para a compra acontecer: o meio de pagamento, a transportadora escolhida e os serviços de hospedagem, banco de dados e e-mail. Não vendemos dados.</p>
      <h2>Cookies</h2><p>Só os que fazem o sistema funcionar: manter você conectado e lembrar o modo claro ou escuro. Não usamos cookies de propaganda. As visitas são contadas sem identificar ninguém.</p>
      <h2>Segurança</h2><p>A conexão é criptografada. Os tokens de pagamento e de frete ficam cifrados. Números de cartão não passam pela Cashwear: são digitados no site do meio de pagamento.</p>
      <h2>Por quanto tempo</h2><p>Enquanto a loja existir e até 30 dias depois do encerramento. Contratos, cobranças e o que a lei exigir ficam guardados pelo prazo legal.</p>
      <h2>Seus direitos</h2><p>Você pode ver, corrigir, baixar ou pedir a exclusão dos seus dados. {c.empresa_email ? <>Escreva para <a href={`mailto:${c.empresa_email}`}>{c.empresa_email}</a>.</> : 'Fale com o atendimento.'}</p>
      <p style={{ marginTop: 30 }}><Link href="/termos">Termos de uso</Link></p></main>
  );
}
