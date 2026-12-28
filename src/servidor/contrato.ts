import 'server-only';
import { createHash } from 'node:crypto';
import { DOMINIO, PLANO, dataBR, devolucao, mascara, real, totalAno, type Valores } from '@/lib/regras';
import type { Config } from './config';
import { h } from './email';
import type { Lojista } from './sessao';

// Mudou o texto? Mude a versão. Contratos já assinados guardam o texto inteiro e não mudam.
export const VERSAO = '1.0';
export const selo = (t: string) => createHash('sha256').update(t, 'utf8').digest('hex');
export const enderecoDe = (l: Pick<Lojista, 'rua' | 'numero' | 'complemento' | 'bairro' | 'cidade' | 'uf' | 'cep'>) => [`${l.rua}, ${l.numero}`, l.complemento, l.bairro, `${l.cidade}/${l.uf}`, `CEP ${mascara.cep(l.cep)}`].filter(Boolean).join(', ');
export const documentoDe = (l: Pick<Lojista, 'tipo' | 'cnpj' | 'cpf'>) => (l.tipo === 'cnpj' && l.cnpj ? `CNPJ ${mascara.cnpj(l.cnpj)}` : `CPF ${mascara.cpf(l.cpf)}`);

export function tabelaSaida(p: Valores = PLANO) {
  return `<table><thead><tr><th>Mensalidades pagas</th><th class="num">Valor a devolver</th></tr></thead><tbody>${Array.from({ length: p.meses }, (_, i) => `<tr><td>${i + 1}</td><td class="num">${real(devolucao(i + 1, p))}</td></tr>`).join('')}</tbody></table>`;
}

export function textoContrato(l: Lojista, loja: { slug: string }, c: Config, p: Valores = PLANO) {
  const k = (n: number, t: string, ...ps: string[]) => `<h3>${n}. ${t}</h3>${ps.map(x => `<p>${x}</p>`).join('')}`;
  const pj = l.tipo === 'cnpj';
  return `<h2>Contrato de uso da plataforma Cashwear</h2>
<p><b>Contratada:</b> ${h(c.empresa_nome)}, CNPJ ${h(c.empresa_cnpj)}, com endereço em ${h(c.empresa_endereco)}, e-mail ${h(c.empresa_email)}, doravante Cashwear.</p>
<p><b>Contratante:</b> ${pj ? `${h(l.razao)}, CNPJ ${mascara.cnpj(l.cnpj || '')}, representada por ` : ''}${h(l.nome)}, CPF ${mascara.cpf(l.cpf)}, nascimento em ${dataBR(l.nascimento)}, celular ${mascara.fone(l.telefone)}, e-mail ${h(l.email)}, com endereço em ${h(enderecoDe(l))}.</p>
${k(1, 'Objeto', `Licença de uso da plataforma para manter uma loja virtual personalizada a partir de modelos, publicada em ${h(loja.slug)}.${DOMINIO}. Hospedagem, painel, editor e atualizações estão incluídos. A plataforma não é cedida nem vendida.`)}
${k(2, 'Prazo', `O prazo inicial é de ${p.meses} meses, contados do primeiro pagamento. Depois, o contrato continua mês a mês e pode ser encerrado sem custo.`)}
<h3>3. Valores</h3><table><tbody><tr><td>Meses 1 a ${p.mesesEntrada}</td><td class="num">${real(p.entrada)} por mês</td></tr><tr><td>Meses ${p.mesesEntrada + 1} a ${p.meses}</td><td class="num">${real(p.cheio)} por mês</td></tr><tr><td><b>Total no primeiro ano</b></td><td class="num"><b>${real(totalAno(p))}</b></td></tr><tr><td>A partir do mês ${p.meses + 1}</td><td class="num">${real(p.depois)} por mês</td></tr></tbody></table>
${k(4, 'Atraso', `Sobre a mensalidade em atraso incidem multa de ${p.multaAtraso}% e juros de ${p.jurosMes}% ao mês, proporcionais aos dias. Após ${p.diasSuspensao} dias de atraso e aviso prévio por e-mail, a loja pode ser suspensa até o pagamento. Os dados são preservados.`)}
${k(5, `Saída antes de ${p.meses} meses`, `A mensalidade inicial reduzida é um desconto condicionado ao prazo da cláusula 2. Quem sair antes devolve apenas a parte do desconto ainda não compensada pelas mensalidades seguintes, conforme a tabela. Não há outra multa de saída.`)}${tabelaSaida(p)}
${k(6, 'Desistência', 'Quando a lei de defesa do consumidor se aplicar, a contratante pode desistir em até 7 dias da assinatura e receber de volta o que pagou.')}
${k(7, 'Reajuste', `Após ${p.meses} meses, os valores podem ser reajustados uma vez por ano pela variação do IPCA, com aviso de 30 dias.`)}
${k(8, 'Domínio próprio', `É opcional. Um domínio novo custa ${real(p.dominioNovo)} por ano. Ligar um domínio que a contratante já possui custa ${real(p.dominioProprio)}, uma única vez. O domínio é registrado em nome da contratante e continua dela após o fim do contrato.`)}
${k(9, 'Vendas, pagamentos e frete', 'Os pagamentos dos compradores entram na conta de pagamento da contratante. O frete é contratado na conta dela no SuperFrete. As tarifas desses serviços são cobradas por eles. A Cashwear não cobra comissão sobre as vendas.')}
${k(10, 'Responsabilidades da loja', 'A contratante responde pelos produtos, preços, entregas, trocas, notas fiscais, tributos e atendimento aos seus compradores. É proibido vender itens ilegais, falsificados ou que violem direitos de terceiros.')}
${k(11, 'Dados pessoais', 'A Cashwear trata os dados da contratante para executar este contrato e cumprir a lei. Quanto aos dados dos compradores, a contratante é a controladora e a Cashwear é a operadora, nos termos da LGPD.')}
${k(12, 'Encerramento', 'Após o encerramento, a contratante tem 30 dias para exportar produtos, pedidos e clientes. Depois, os dados são excluídos, exceto os que a lei mandar guardar.')}
${k(13, 'Assinatura eletrônica', 'As partes aceitam a assinatura eletrônica. Ficam registrados a versão do texto, a data, a hora, o endereço IP e o código de verificação do documento. Uma cópia fica no painel da contratante.')}
${k(14, 'Foro', 'Fica eleito o foro do domicílio da contratante.')}`;
}
