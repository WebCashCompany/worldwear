import type { Metadata } from 'next';
import Link from 'next/link';
import { DOMINIO, PLANO, real, totalAno } from '@/lib/regras';
import { config } from '@/servidor/config';
import { tabelaSaida } from '@/servidor/contrato';

export const metadata: Metadata = { title: 'Termos de uso', alternates: { canonical: '/termos' } };
export default async function Termos() {
  const c = await config(), p = PLANO;
  return (
    <main className="tx"><Link className="marca dis" href="/">cashwear</Link><h1 className="dis">Termos de uso</h1>
      <h2>O que é a Cashwear</h2><p>Uma plataforma para criar e manter uma loja virtual. A loja abre em um endereço {DOMINIO} ou em um domínio seu.</p>
      <h2>Quem pode usar</h2><p>Pessoas com 18 anos ou mais, com CPF válido, ou empresas com CNPJ ativo. Os dados informados precisam ser verdadeiros.</p>
      <h2>Quanto custa</h2><p>{real(p.entrada)} por mês nos meses 1 a {p.mesesEntrada}, {real(p.cheio)} por mês nos meses {p.mesesEntrada + 1} a {p.meses}, total de {real(totalAno(p))} no primeiro ano, e {real(p.depois)} por mês depois. A Cashwear não cobra comissão sobre as vendas.</p>
      <h2>Atraso</h2><p>Multa de {p.multaAtraso}% e juros de {p.jurosMes}% ao mês, proporcionais aos dias. Após {p.diasSuspensao} dias de atraso e aviso por e-mail, a loja pode sair do ar até o pagamento. Os dados ficam guardados.</p>
      <h2>Sair antes de {p.meses} meses</h2><p>Você devolve só a parte do desconto da entrada que ainda não foi compensada:</p><div dangerouslySetInnerHTML={{ __html: tabelaSaida(p) }} /><p>Nos 7 primeiros dias, você pode desistir e receber de volta o que pagou, quando a lei de defesa do consumidor se aplicar.</p>
      <h2>O que é da loja</h2><p>Produtos, preços, estoque, entregas, trocas, notas fiscais, impostos e atendimento são responsabilidade de quem vende. É proibido vender itens ilegais, falsificados ou que violem direitos de terceiros. Lojas que fizerem isso saem do ar.</p>
      <h2>Contrato</h2><p>No primeiro acesso você lê e assina o contrato completo, com os seus dados. Se houver diferença entre esta página e o contrato, vale o contrato.</p>
      {c.empresa_nome && <><h2>Quem somos</h2><p>{c.empresa_nome}, CNPJ {c.empresa_cnpj}, {c.empresa_endereco}. Atendimento: <a href={`mailto:${c.empresa_email}`}>{c.empresa_email}</a></p></>}
      <p style={{ marginTop: 30 }}><Link href="/privacidade">Privacidade</Link></p></main>
  );
}
