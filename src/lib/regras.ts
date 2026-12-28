// Regras de negócio que valem no servidor e na tela. Dinheiro sempre em centavos.

export const DOMINIO = 'cashwear.com.br';

/* ---------- plano e contrato ---------- */
export const PLANO = {
  entrada: 4990, mesesEntrada: 3, cheio: 19690, meses: 12, depois: 15999,
  dominioNovo: 9900, dominioProprio: 2900,
  multaAtraso: 2, jurosMes: 1, diasSuspensao: 10, // multa e juros em %
};
export type Valores = typeof PLANO;
export const parcela = (m: number, p: Valores = PLANO) => (m <= p.mesesEntrada ? p.entrada : m <= p.meses ? p.cheio : p.depois);
export const totalAno = (p: Valores = PLANO) => p.mesesEntrada * p.entrada + (p.meses - p.mesesEntrada) * p.cheio;

/** Desconto recebido na entrada, abatido a cada mensalidade cheia já paga. */
export function devolucao(mesesPagos: number, p: Valores = PLANO) {
  if (mesesPagos <= 0 || mesesPagos >= p.meses) return 0;
  const desconto = p.depois - p.entrada, volta = p.cheio - p.depois;
  return Math.max(0, Math.min(mesesPagos, p.mesesEntrada) * desconto - Math.max(0, mesesPagos - p.mesesEntrada) * volta);
}
/** Valor com multa e juros proporcionais aos dias de atraso. */
export function comAtraso(valor: number, vencimento: string, hoje: string, p: Pick<Valores, 'multaAtraso' | 'jurosMes'> = PLANO) {
  const dias = Math.max(0, Math.round((Date.parse(hoje) - Date.parse(vencimento)) / 864e5));
  return dias ? Math.round(valor * (1 + p.multaAtraso / 100 + (p.jurosMes / 100) * (dias / 30))) : valor;
}

/* ---------- texto ---------- */
export const real = (c: number) => (c / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
export const realCurto = (c: number) => real(c).replace(/,00$/, '');
/** "1.299,90" ou "1299.90" vira 129990. Devolve NaN se não for número. */
export function centavos(v: string) {
  const t = v.trim().replace(/[R$\s]/g, '');
  if (!/^\d[\d.,]*$/.test(t)) return NaN;
  const n = t.includes(',') ? t.replace(/\./g, '').replace(',', '.') : /\.\d{3}(\.|$)/.test(t) ? t.replace(/\./g, '') : t;
  return Math.round(parseFloat(n) * 100);
}
export const emReais = (c: number | null | undefined) => (c ? (c / 100).toFixed(2).replace('.', ',') : '');
const FUSO = 'America/Sao_Paulo';
/** Data curta. "2026-01-31" é data pura e não muda de dia por causa do fuso. */
export const dataBR = (d: string | Date) =>
  typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d) ? d.split('-').reverse().join('/') : new Date(d).toLocaleDateString('pt-BR', { timeZone: FUSO });
export const dataHoraBR = (d: string | Date) => new Date(d).toLocaleString('pt-BR', { timeZone: FUSO, dateStyle: 'short', timeStyle: 'short' });
export const hojeSP = () => new Date().toLocaleDateString('en-CA', { timeZone: FUSO });
export const somaMeses = (iso: string, m: number) => {
  const [a, mes, d] = iso.split('-').map(Number), alvo = new Date(Date.UTC(a, mes - 1 + m, 1));
  const ultimo = new Date(Date.UTC(alvo.getUTCFullYear(), alvo.getUTCMonth() + 1, 0)).getUTCDate();
  alvo.setUTCDate(Math.min(d, ultimo));
  return alvo.toISOString().slice(0, 10);
};
export const semAcento = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
export const slugLoja = (s: string) => semAcento(s).toLowerCase().replace(/[^a-z0-9]+/g, '').slice(0, 30);
export const slugProduto = (s: string) => semAcento(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'produto';
const RESERVADOS = ['www', 'app', 'api', 'admin', 'painel', 'loja', 'lojas', 'login', 'entrar', 'ajuda', 'suporte', 'blog', 'mail', 'email', 'smtp', 'imap', 'ftp', 'img', 'imagens', 'cdn', 'cashwear', 'pagamento', 'checkout', 'status', 'demo', 'teste', 'dev', 'contrato', 'termos', 'ns1', 'ns2', 'autodiscover', 'webmail'];
export const slugInvalido = (s: string) =>
  !s ? 'Digite o nome da loja.' : s.length < 3 ? 'Use pelo menos 3 letras ou números.' : RESERVADOS.includes(s) ? 'Esse endereço é reservado. Escolha outro.' : '';

/* ---------- documentos ---------- */
export const digitos = (v: string) => v.replace(/\D/g, '');
export function cpfValido(v: string) {
  const d = digitos(v);
  if (d.length !== 11 || /^(\d)\1+$/.test(d)) return false;
  const dv = (n: number) => { let s = 0; for (let i = 0; i < n; i++) s += +d[i] * (n + 1 - i); const r = (s * 10) % 11; return r === 10 ? 0 : r; };
  return dv(9) === +d[9] && dv(10) === +d[10];
}
export const limpaCnpj = (v: string) => v.toUpperCase().replace(/[^0-9A-Z]/g, '');
/** Aceita o CNPJ numérico e o alfanumérico (valor do caractere = código ASCII menos 48). */
export function cnpjValido(v: string) {
  const d = limpaCnpj(v);
  if (!/^[0-9A-Z]{12}\d{2}$/.test(d) || /^(.)\1+$/.test(d)) return false;
  const dv = (n: number) => { let s = 0, p = 2; for (let i = n - 1; i >= 0; i--) { s += (d.charCodeAt(i) - 48) * p; p = p === 9 ? 2 : p + 1; } const r = s % 11; return r < 2 ? 0 : 11 - r; };
  return dv(12) === +d[12] && dv(13) === +d[13];
}
export const UFS = 'AC AL AP AM BA CE DF ES GO MA MT MS MG PA PB PR PE PI RJ RN RS RO RR SC SP SE TO'.split(' ');
export function idade(iso: string) {
  const [a, m, d] = iso.split('-').map(Number), [ha, hm, hd] = hojeSP().split('-').map(Number);
  return ha - a - (hm < m || (hm === m && hd < d) ? 1 : 0);
}
export const mascara = {
  cpf: (v: string) => digitos(v).slice(0, 11).replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d{1,2})$/, '$1-$2'),
  cnpj: (v: string) => { const d = limpaCnpj(v).slice(0, 14); return [d.slice(0, 2), d.slice(2, 5), d.slice(5, 8)].filter(Boolean).join('.') + (d.length > 8 ? '/' + d.slice(8, 12) : '') + (d.length > 12 ? '-' + d.slice(12) : ''); },
  fone: (v: string) => { const d = digitos(v).slice(0, 11), c = d.length > 10 ? 7 : 6; return d.length < 3 ? d : d.length < 7 ? `(${d.slice(0, 2)}) ${d.slice(2)}` : `(${d.slice(0, 2)}) ${d.slice(2, c)}-${d.slice(c)}`; },
  cep: (v: string) => digitos(v).slice(0, 8).replace(/(\d{5})(\d)/, '$1-$2'),
};
export const emailValido = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) && v.length <= 254;

/* ---------- cores ---------- */
export const rgb = (h: string) => { h = h.replace('#', ''); if (h.length === 3) h = [...h].map(c => c + c).join(''); return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)); };
export const hex = (r: number, g: number, b: number) => '#' + [r, g, b].map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
const lum = (h: string) => { const [r, g, b] = rgb(h).map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
export const contraste = (a: string, b: string) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
export const sobre = (cor: string) => (contraste(cor, '#ffffff') >= contraste(cor, '#1a1014') ? '#ffffff' : '#1a1014');

/* ---------- pedidos ---------- */
export const STATUS = { aguardando: 'Aguardando pagamento', pago: 'Pago, falta enviar', etiqueta: 'Etiqueta pronta', enviado: 'Enviado', entregue: 'Entregue', cancelado: 'Cancelado' } as const;
export type StatusPedido = keyof typeof STATUS;
export const parcelas = (c: number) => { const n = Math.min(6, Math.floor(c / 3000)); return n > 1 ? `até ${n}x no cartão` : ''; };
export const noPix = (c: number, pct: number) => c - Math.round((c * pct) / 100);
