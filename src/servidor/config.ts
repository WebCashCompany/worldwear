import 'server-only';
import { createCipheriv, createDecipheriv, createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { banco, certo, obrigatorio } from './banco';

/* ---------- cifra dos segredos (AES-256-GCM) ---------- */
const chave = () => { const c = obrigatorio('CHAVE_SEGREDOS'); if (c.length < 32) throw new Error('CHAVE_SEGREDOS precisa ter 32 caracteres ou mais.'); return createHash('sha256').update(c).digest(); };
export function cifrar(t: string) {
  const iv = randomBytes(12), c = createCipheriv('aes-256-gcm', chave(), iv), d = Buffer.concat([c.update(t, 'utf8'), c.final()]);
  return `v1.${Buffer.concat([iv, c.getAuthTag(), d]).toString('base64url')}`;
}
export function decifrar(t: string | null | undefined) {
  if (!t?.startsWith('v1.')) return null;
  try {
    const b = Buffer.from(t.slice(3), 'base64url'), d = createDecipheriv('aes-256-gcm', chave(), b.subarray(0, 12));
    d.setAuthTag(b.subarray(12, 28));
    return Buffer.concat([d.update(b.subarray(28)), d.final()]).toString('utf8');
  } catch { console.error('Segredo ilegível: a CHAVE_SEGREDOS mudou?'); return null; }
}
export const iguais = (a: string, b: string) => { const x = createHash('sha256').update(a).digest(), y = createHash('sha256').update(b).digest(); return timingSafeEqual(x, y); };

/* ---------- configurações da Cashwear, preenchidas em /admin/sistema ---------- */
export const CAMPOS = {
  empresa_nome: false, empresa_cnpj: false, empresa_endereco: false, empresa_email: false, empresa_whatsapp: false,
  pix_chave: false, pix_nome: false, pix_cidade: false,
  asaas_chave: true, asaas_webhook: true,
  smtp_host: false, smtp_porta: false, smtp_usuario: false, smtp_senha: true, smtp_remetente: false,
  r2_conta: false, r2_bucket: false, r2_chave: false, r2_segredo: true, r2_publico: false,
  servidor_ip: false, contato_tecnico: false,
} as const; // true = segredo, guardado cifrado
export type Config = Partial<Record<keyof typeof CAMPOS, string>>;
/** Memória única do servidor. O Next separa páginas e APIs em pacotes, então uma variável comum teria várias cópias. */
export function unico<T>(nome: string, cria: () => T): T { const g = globalThis as unknown as Record<string, T>; return (g[`cw-${nome}`] ??= cria()); }
const memoria = unico<{ t: number; v: Config | null }>('config', () => ({ t: 0, v: null }));

export async function config(): Promise<Config> {
  if (memoria.v && Date.now() - memoria.t < 20_000) return memoria.v;
  const linhas = await certo(banco().from('configuracao').select('chave,valor')), v: Config = {};
  for (const k of Object.keys(CAMPOS) as (keyof typeof CAMPOS)[]) {
    const l = linhas.find(x => x.chave === k)?.valor as string | undefined;
    const valor = (l ? (CAMPOS[k] ? decifrar(l) : l) : null) || process.env[k.toUpperCase()];
    if (valor) v[k] = valor;
  }
  memoria.t = Date.now(); memoria.v = v;
  return v;
}
export async function salvarConfig(novos: Config) {
  for (const [k, v] of Object.entries(novos) as [keyof typeof CAMPOS, string][]) {
    if (!(k in CAMPOS)) continue;
    if (v) await certo(banco().from('configuracao').upsert({ chave: k, valor: CAMPOS[k] ? cifrar(v) : v, atualizado_em: new Date().toISOString() }).select('chave'));
    else await banco().from('configuracao').delete().eq('chave', k);
  }
  memoria.v = null;
}
export const empresaCompleta = (c: Config) => !!(c.empresa_nome && c.empresa_cnpj && c.empresa_endereco && c.empresa_email);

/* ---------- endereços ---------- */
export const ENDERECO = () => (process.env.ENDERECO || 'http://localhost:3000').replace(/\/$/, '');
export const hostBase = () => new URL(ENDERECO()).host;
export function urlLoja(slug: string, dominio?: { nome: string; status: string } | null) {
  const u = new URL(ENDERECO());
  if (dominio?.status === 'ativo') return `https://${dominio.nome}`;
  return process.env.LOJAS_POR_CAMINHO === '1' ? `${ENDERECO()}/loja/${slug}` : `${u.protocol}//${slug}.${u.host}`;
}

/** Chamada externa com prazo, para um serviço fora do ar não travar a página. */
export async function pedir(url: string, op: RequestInit = {}, ms = 12_000) {
  const r = await fetch(url, { ...op, signal: AbortSignal.timeout(ms), cache: 'no-store' });
  const t = await r.text();
  let corpo: any = null; // eslint-disable-line
  try { corpo = t ? JSON.parse(t) : null; } catch { corpo = { message: t.slice(0, 300) }; }
  return { ok: r.ok, status: r.status, corpo };
}
/** Erro com texto que pode ser mostrado para a pessoa. */
export class Aviso extends Error {}
