import 'server-only';
import { cache } from 'react';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { createHash } from 'node:crypto';
import { banco, bancoDaSessao, certo } from './banco';
import type { ConfigLoja, Contato, Regras } from '@/lib/modelos';

export type Lojista = { id: string; email: string; tipo: 'cpf' | 'cnpj'; nome: string; cpf: string; cnpj: string | null; razao: string | null; nascimento: string; telefone: string; cep: string; rua: string; numero: string; complemento: string; bairro: string; cidade: string; uf: string };
export type FreteProprio = { nome: string; preco: number; prazo: number; ufs: string[] };
export type Loja = {
  id: string; lojista_id: string; nome: string; slug: string; status: 'cadastro' | 'aguardando' | 'ativa' | 'suspensa' | 'cancelada';
  rascunho: ConfigLoja; publicado: ConfigLoja | null; publicado_em: string | null; contato: Contato; politica_troca: string; regras: Regras;
  frete: { proprios: FreteProprio[]; retirada: boolean; servicos: string[] };
  recebimento: { pix_chave?: string; pix_nome?: string; pix_cidade?: string; mercadopago?: string; superfrete?: string };
  inicio: string | null; criado_em: string;
};
export type Dominio = { id: string; loja_id: string; nome: string; tipo: 'proprio' | 'novo'; status: 'pagar' | 'registrar' | 'dns' | 'ativo'; renova_em: string | null };

export const usuario = cache(async () => { const { data } = await (await bancoDaSessao()).auth.getUser(); return data.user; });
export async function exigirUsuario() { const u = await usuario(); if (!u) redirect('/entrar'); return u; }

/** Cadastro e loja de quem está logado, lidos com a segurança do banco ligada. */
export const conta = cache(async () => {
  const u = await exigirUsuario(), b = await bancoDaSessao();
  const [l, j] = await Promise.all([b.from('lojistas').select('*').eq('id', u.id).maybeSingle(), b.from('lojas').select('*').eq('lojista_id', u.id).maybeSingle()]);
  if (l.error || j.error) throw new Error((l.error || j.error)!.message);
  return { usuario: u, lojista: l.data as Lojista | null, loja: j.data as Loja | null };
});
/** Para o painel: só entra quem já preencheu tudo e assinou o contrato. */
export async function exigirLoja() {
  const c = await conta();
  if (!c.lojista || !c.loja || c.loja.status === 'cadastro') redirect('/primeiro-acesso');
  return { usuario: c.usuario, lojista: c.lojista, loja: c.loja };
}
export const ehAdmin = cache(async () => { const u = await usuario(); if (!u) return false; const { data } = await banco().from('admins').select('user_id').eq('user_id', u.id).maybeSingle(); return !!data; });
export async function exigirAdmin() { const u = await exigirUsuario(); if (!(await ehAdmin())) redirect('/admin/ativar'); return u; }

export async function ip() { const h = await headers(); return (h.get('x-forwarded-for') || '').split(',')[0].trim() || h.get('x-real-ip') || '0.0.0.0'; }
/** Freio contra abuso. O IP vira um código e não fica guardado. */
export async function limitar(acao: string, quem: string, max: number, segundos: number) {
  const chave = `${acao}:${createHash('sha256').update(quem + (process.env.CHAVE_SEGREDOS || '')).digest('base64url').slice(0, 22)}`;
  return await certo(banco().rpc('consumir_limite', { p_chave: chave, p_max: max, p_segundos: segundos })) as unknown as boolean;
}
export type Resposta<T = object> = ({ ok: true } & T) | { ok: false; erro: string; campos?: Record<string, string> };
export const falha = (erro: string, campos?: Record<string, string>) => ({ ok: false as const, erro, campos });
