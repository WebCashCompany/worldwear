import { describe, expect, it } from 'vitest';
import { PLANO, centavos, cnpjValido, comAtraso, contraste, cpfValido, devolucao, emReais, emailValido, noPix, parcela, slugInvalido, slugLoja, slugProduto, sobre, somaMeses, totalAno } from '@/lib/regras';
import { chavePix, chavePixValida, crc16, pixCopiaECola } from '@/lib/pix';
import { EXEMPLOS, EXEMPLOS_VIVA, MODELOS, novaConfig, type Produto } from '@/lib/modelos';
import { compor } from '@/lib/compor';
import { esquemaConfig } from '@/lib/esquemas';
import { PARES, tinta, tonsDe } from '@/lib/tons';
import { caminho, equilibrar, larguraDe, linhas, paraLetras } from '@/lib/viva';
import { montarPecas, recorteDe, tonsPeca } from '@/loja/tons';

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
  it('seis prontos e um em branco, todos com capa e texto legível', () => { expect(Object.keys(MODELOS)).toHaveLength(7); for (const [k, m] of Object.entries(MODELOS)) { const c = novaConfig(k, 'Loja'); expect(new Set(c.secoes.map(s => s.id)).size).toBe(c.secoes.length); expect(contraste(sobre(m.cor), m.cor), k).toBeGreaterThan(4.4); } expect(EXEMPLOS.length).toBeGreaterThan(7); });
});
describe('capa viva', () => {
  it('quebra o nome sem perder letra e sem cortar palavra curta', () => { for (const n of ['Brumodas', 'Mih Modas', 'Ateliê São João', 'Lu', 'Casa & Cia 21', 'Maria das Graças Boutique']) for (const [q, m] of [[11, 3], [5, 4]]) { const l = linhas(n, q, m); expect(l.join('').replace(/ /g, '')).toBe(paraLetras(n).replace(/ /g, '')); expect(l.length).toBeLessThanOrEqual(m); } expect(linhas('Mih Modas', 5, 4)).toEqual(['MIH', 'MODAS']); expect(linhas('💃', 5, 4)).toEqual([]); });
  it('a letra engorda sem mudar a largura da linha', () => { const l = 'BRUMODAS', w = larguraDe(l, Array(8).fill(0.5)), g = equilibrar(l, [1, 0.6, 0.2, 0, 0, 0, 0, 0], w); expect(Math.abs(larguraDe(l, g) - w)).toBeLessThan(w * 0.01); expect(g[0]).toBeGreaterThan(g[7]); expect(caminho(l, g)).toMatch(/^M[\d.-]+ [\d.-]+[A-Z\d. -]+Z$/); });
  it('textos pequenos sempre legíveis e a mesma peça recebe sempre a mesma cor', () => { for (const [n, p] of PARES) expect(contraste(tinta(p.campo), p.campo), n).toBeGreaterThan(4.5); for (const t of ['#000000', '#ffffff', '#d90f2b', '#808080']) { expect(tonsDe(t, 'a')).toEqual(tonsDe(t, 'a')); expect(contraste(tonsDe(t, 'a').campo, t)).toBeGreaterThan(1.3); } });
  it('recorte antigo não vale quando a foto sai, e a escolha da lojista vence', () => {
    const c = novaConfig('viva', 'Loja'), p = EXEMPLOS_VIVA[0], cor = p.cores[0]; expect(recorteDe(cor)).toBeTruthy(); expect(recorteDe({ ...cor, fotos: ['/fotos/outra.webp'] })).toBeNull(); expect(montarPecas(c.secoes[0], c, EXEMPLOS_VIVA, '')).toHaveLength(6); expect(esquemaConfig.safeParse(c).success).toBe(true);
    const t = { ...c, secoes: c.secoes.map((s, i) => (i ? s : { ...s, tons: { [p.id]: { campo: '#fff0c2', letra: '#08996f' } } })) }; expect(tonsPeca(t, p).campo).toBe('#fff0c2'); expect(esquemaConfig.safeParse(t).success).toBe(true); const nu = [{ ...p, id: 'x', cores: [{ ...cor, recorte: null }] }] as Produto[]; expect(montarPecas(c.secoes[0], c, nu, '')[0].recorte).toBeNull();
  });
  it('limpa manchas soltas, enquadra e acha a cor da peça', () => {
    const w = 100, h = 100, cor = new Uint8Array(w * h * 3).fill(240), m = new Uint8Array(w * h); for (let y = 20; y < 100; y++) for (let x = 30; x < 70; x++) { const i = y * w + x; m[i] = 255; cor.set([20, 60, 200], i * 3); } for (let y = 2; y < 6; y++) for (let x = 2; x < 6; x++) m[y * w + x] = 255;
    const c = compor(cor, m, w, h)!; expect([c.w, c.h, c.pe, c.corta]).toEqual([40, 80, true, false]); expect(c.tom).toBe('#143cc8'); expect(c.caixa).toEqual([0.3, 0.2, 0.4, 0.8]); expect(compor(cor, new Uint8Array(w * h), w, h)).toBeNull();
  });
});
