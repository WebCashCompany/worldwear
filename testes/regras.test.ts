import { describe, expect, it } from 'vitest';
import { PLANO, centavos, cnpjValido, comAtraso, contraste, cpfValido, devolucao, emReais, emailValido, noPix, parcela, slugInvalido, slugLoja, slugProduto, sobre, somaMeses, totalAno } from '@/lib/regras';
import { chavePix, chavePixValida, crc16, pixCopiaECola } from '@/lib/pix';
import { EXEMPLOS, MODELOS, novaConfig } from '@/lib/modelos';

describe('plano', () => {
  it('soma R$ 1.921,80 no primeiro ano e passa a R$ 159,99', () => { expect(totalAno()).toBe(192180); expect([1, 3, 4, 12, 13, 40].map(n => parcela(n))).toEqual([4990, 4990, 19690, 19690, 15999, 15999]); });
  it('a devolução nunca passa do desconto recebido e zera no mês 12', () => { const v = Array.from({ length: 12 }, (_, i) => devolucao(i + 1)); expect(v[11]).toBe(0); expect(Math.max(...v)).toBe(v[2]); expect(v.every(x => x >= 0)).toBe(true); for (let i = 3; i < 12; i++) expect(v[i]).toBeLessThan(v[i - 1]); });
  it('multa e juros só depois do vencimento', () => { expect(comAtraso(4990, '2027-01-10', '2027-01-10', PLANO)).toBe(4990); expect(comAtraso(10000, '2027-01-10', '2027-02-09', PLANO)).toBe(10000 + 200 + 100); });
  it('mês seguinte respeita o fim do mês', () => { expect(somaMeses('2027-01-31', 1)).toBe('2027-02-28'); expect(somaMeses('2027-12-15', 1)).toBe('2028-01-15'); });
});
describe('documentos e textos', () => {
  it('CPF e CNPJ, também no formato com letras', () => { expect(cpfValido('529.982.247-25')).toBe(true); expect(cpfValido('111.111.111-11')).toBe(false); expect(cpfValido('529.982.247-24')).toBe(false); expect(cnpjValido('11.222.333/0001-81')).toBe(true); expect(cnpjValido('11.222.333/0001-80')).toBe(false); expect(cnpjValido('12.ABC.345/01DE-35')).toBe(true); });
  it('dinheiro digitado de vários jeitos', () => { expect(['129,90', '1.299,90', 'R$ 15', '0,5', '12.5'].map(centavos)).toEqual([12990, 129990, 1500, 50, 1250]); expect(emReais(129990)).toBe('1299,90'); expect(centavos('abc')).toBeNaN(); });
  it('endereço da loja e do produto', () => { expect(slugLoja('Bru Modas & Cia.')).toBe('brumodascia'); expect(slugProduto('Vestido Lívia 2º')).toMatch(/^vestido-livia/); for (const s of ['www', 'admin', 'api', 'ab']) expect(slugInvalido(s), s).toBeTruthy(); expect(slugInvalido('brumodas')).toBe(''); });
  it('e-mail', () => { expect(emailValido('a@b.com')).toBe(true); for (const e of ['a@b', 'a b@c.com', '@c.com', '']) expect(emailValido(e)).toBe(false); });
  it('desconto do Pix arredonda em centavos', () => { expect(noPix(18990, 5)).toBe(18040); expect(Number.isInteger(noPix(3333, 7))).toBe(true); });
});
describe('Pix', () => {
  it('CRC conhecido', () => expect(crc16('123456789')).toBe('29B1'));
  it('código completo, com CRC que confere', () => { const t = pixCopiaECola({ chave: '11.222.333/0001-81', nome: 'Ateliê São João da Conceição Ltda', cidade: 'São José dos Campos', valor: 20490, id: 'P1001' }); expect(t.startsWith('000201')).toBe(true); expect(t).toContain('5406204.90'); expect(t).toContain('5802BR'); expect(crc16(t.slice(0, -4))).toBe(t.slice(-4)); expect(/^[\x20-\x7e]+$/.test(t)).toBe(true); });
  it('chaves', () => { expect(chavePix('(11) 98765-4321')).toBe('+5511987654321'); expect(chavePix('529.982.247-25')).toBe('52998224725'); expect(chavePix(' OI@Loja.com ')).toBe('oi@loja.com'); expect(chavePixValida('123')).toBe(false); });
});
describe('modelos', () => {
  it('cinco prontos e um em branco, todos com capa e texto legível', () => { expect(Object.keys(MODELOS)).toHaveLength(6); for (const [k, m] of Object.entries(MODELOS)) { const c = novaConfig(k, 'Loja'); expect(new Set(c.secoes.map(s => s.id)).size).toBe(c.secoes.length); expect(contraste(sobre(m.cor), m.cor), k).toBeGreaterThan(4.4); } expect(EXEMPLOS.length).toBeGreaterThan(7); });
});
