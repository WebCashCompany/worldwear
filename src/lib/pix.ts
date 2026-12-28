// Pix "copia e cola" estático (padrão BR Code do Banco Central), sem depender de serviço externo.
import { cpfValido, semAcento } from './regras';

const campo = (id: string, v: string) => id + String(v.length).padStart(2, '0') + v;
export function crc16(t: string) {
  let c = 0xffff;
  for (const b of new TextEncoder().encode(t)) { c ^= b << 8; for (let i = 0; i < 8; i++) c = c & 0x8000 ? ((c << 1) ^ 0x1021) & 0xffff : (c << 1) & 0xffff; }
  return c.toString(16).toUpperCase().padStart(4, '0');
}
/** Arruma a chave como o banco espera: telefone com +55, CPF e CNPJ sem pontos. */
export function chavePix(v: string) {
  const t = v.trim();
  if (t.includes('@')) return t.toLowerCase();
  if (/^[0-9a-f]{8}-[0-9a-f-]{27}$/i.test(t)) return t.toLowerCase();
  if (t.startsWith('+')) return '+' + t.replace(/\D/g, '');
  if (/^\(?\d{2}\)?\s?9\d{4}-?\d{4}$/.test(t) && /[()\s-]/.test(t)) return '+55' + t.replace(/\D/g, '');
  const n = t.replace(/[.\-/\s]/g, '').toUpperCase();
  return /^\d{2}9\d{8}$/.test(n) && !cpfValido(n) ? '+55' + n : n; // 11 números que não são CPF: é celular
}
export const chavePixValida = (v: string) => { const c = chavePix(v); return /^\+55\d{10,11}$|^\d{11}$|^[0-9A-Z]{12}\d{2}$|^[0-9a-f-]{36}$/.test(c) || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c); };
export function pixCopiaECola({ chave, nome, cidade, valor, id }: { chave: string; nome: string; cidade: string; valor: number; id: string }) {
  const limpo = (s: string, n: number) => semAcento(s).replace(/[^A-Za-z0-9 ]/g, '').trim().toUpperCase().slice(0, n);
  const t = campo('00', '01') + campo('26', campo('00', 'br.gov.bcb.pix') + campo('01', chavePix(chave))) + campo('52', '0000') + campo('53', '986') +
    campo('54', (valor / 100).toFixed(2)) + campo('58', 'BR') + campo('59', limpo(nome, 25) || 'LOJA') + campo('60', limpo(cidade, 15) || 'BRASIL') +
    campo('62', campo('05', id.replace(/[^A-Za-z0-9]/g, '').slice(0, 25) || '***')) + '6304';
  return t + crc16(t);
}
