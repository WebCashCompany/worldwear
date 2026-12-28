// Minuta do contrato. Os valores vêm de PLANO para nunca divergirem da oferta.
import { esc, real, PLANO, totalAno, devolucao, DOMINIO } from './dados.js';
export const VERSAO = '0.1';
export async function selo(txt) { try { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(txt)); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join(''); } catch { return 'indisponível neste navegador'; } }
export const tabelaSaida = () => `<table><thead><tr><th>Mensalidades pagas</th><th class="num">Valor a devolver</th></tr></thead><tbody>${[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(m => `<tr><td>${m}</td><td class="num">${real(devolucao(m))}</td></tr>`).join('')}</tbody></table>`;
export function textoContrato(p, l) {
  const pj = p.tipo === 'cnpj', end = [p.rua && `${p.rua}, ${p.num || ''}`, p.comp, p.bairro, p.cidade && `${p.cidade}/${p.uf || ''}`, p.cep && `CEP ${p.cep}`].filter(Boolean).join(', ');
  const c = v => esc(v || '(a preencher)'); const h = (n, t, ...ps) => `<h3>${n}. ${t}</h3>${ps.map(x => `<p>${x}</p>`).join('')}`;
  return `<h2>Contrato de uso da plataforma Cashwear</h2><p><b>Contratada:</b> Cashwear, com razão social, CNPJ e endereço a informar antes do lançamento.</p>
  <p><b>Contratante:</b> ${pj ? `${c(p.razao)}, CNPJ ${c(p.cnpj)}, representada por ` : ''}${c(p.nome)}, CPF ${c(p.doc)}, nascimento em ${p.nasc ? p.nasc.split('-').reverse().join('/') : '(a preencher)'}, celular ${c(p.fone)}, e-mail ${c(p.email)}, com endereço em ${c(end)}.</p>
  ${h(1, 'Objeto', `Licença de uso da plataforma para manter uma loja virtual personalizada a partir de modelos, publicada em ${esc(l.slug)}.${DOMINIO}. Hospedagem, painel, editor e atualizações estão incluídos. A plataforma não é cedida nem vendida.`)}
  ${h(2, 'Prazo', `O prazo inicial é de ${PLANO.meses} meses, contados do primeiro pagamento. Depois, o contrato continua mês a mês e pode ser encerrado sem custo.`)}
  <h3>3. Valores</h3><table><tbody><tr><td>Meses 1 a ${PLANO.mesesEntrada}</td><td class="num">${real(PLANO.entrada)} por mês</td></tr><tr><td>Meses ${PLANO.mesesEntrada + 1} a ${PLANO.meses}</td><td class="num">${real(PLANO.cheio)} por mês</td></tr><tr><td><b>Total no primeiro ano</b></td><td class="num"><b>${real(totalAno())}</b></td></tr><tr><td>A partir do mês ${PLANO.meses + 1}</td><td class="num">${real(PLANO.depois)} por mês</td></tr></tbody></table>
  ${h(4, 'Atraso', `Sobre a mensalidade em atraso incidem multa de ${PLANO.multaAtraso * 100}% e juros de ${PLANO.jurosMes * 100}% ao mês, proporcionais aos dias. Após ${PLANO.diasSuspensao} dias de atraso e aviso prévio por e-mail, a loja pode ser suspensa até o pagamento. Os dados são preservados.`)}
  ${h(5, 'Saída antes de 12 meses', 'A mensalidade inicial reduzida é um desconto condicionado ao prazo da cláusula 2. Quem sair antes devolve apenas a parte do desconto ainda não compensada pelas mensalidades seguintes, conforme a tabela. Não há outra multa de saída.')}${tabelaSaida()}
  ${h(6, 'Desistência', 'Quando a lei de defesa do consumidor se aplicar, a contratante pode desistir em até 7 dias da assinatura e receber de volta o que pagou.')}
  ${h(7, 'Reajuste', `Após ${PLANO.meses} meses, os valores podem ser reajustados uma vez por ano pela variação do IPCA, com aviso de 30 dias.`)}
  ${h(8, 'Domínio próprio', `É opcional. Um domínio novo custa ${real(PLANO.dominioNovo)} por ano. Ligar um domínio que a contratante já possui custa ${real(PLANO.dominioProprio)}, uma única vez. O domínio é registrado em nome da contratante e continua dela após o fim do contrato.`)}
  ${h(9, 'Vendas, pagamentos e frete', 'Os pagamentos dos compradores entram na conta de pagamento da contratante. O frete é contratado na conta dela no SuperFrete. As tarifas desses serviços são cobradas por eles. A Cashwear não cobra comissão sobre as vendas.')}
  ${h(10, 'Responsabilidades da loja', 'A contratante responde pelos produtos, preços, entregas, trocas, notas fiscais, tributos e atendimento aos seus compradores. É proibido vender itens ilegais, falsificados ou que violem direitos de terceiros.')}
  ${h(11, 'Dados pessoais', 'A Cashwear trata os dados da contratante para executar este contrato e cumprir a lei. Quanto aos dados dos compradores, a contratante é a controladora e a Cashwear é a operadora, nos termos da LGPD.')}
  ${h(12, 'Encerramento', 'Após o encerramento, a contratante tem 30 dias para exportar produtos, pedidos e clientes. Depois, os dados são excluídos, exceto os que a lei mandar guardar.')}
  ${h(13, 'Assinatura eletrônica', 'As partes aceitam a assinatura eletrônica. Ficam registrados a versão do texto, a data, a hora, o endereço IP e o código de verificação do documento, e uma cópia é enviada por e-mail.')}
  ${h(14, 'Foro', 'Fica eleito o foro do domicílio da contratante.')}`;
}
