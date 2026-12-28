import 'server-only';
import { createServerClient } from '@supabase/ssr';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { cookies } from 'next/headers';

export function obrigatorio(nome: string) {
  const v = process.env[nome];
  if (!v) throw new Error(`Falta a variável ${nome}. Veja o arquivo .env.example.`);
  return v;
}

let servico: SupabaseClient | undefined;
/** Acesso total ao banco. Só no servidor, sempre filtrando pela loja. */
export const banco = () => (servico ??= createClient(obrigatorio('SUPABASE_URL'), obrigatorio('SUPABASE_CHAVE_SECRETA'), { auth: { persistSession: false, autoRefreshToken: false } }));

/** Acesso de quem está logado: o banco só devolve o que é da própria pessoa. */
export async function bancoDaSessao() {
  const loja = await cookies();
  return createServerClient(obrigatorio('SUPABASE_URL'), obrigatorio('SUPABASE_CHAVE_PUBLICA'), {
    cookieOptions: { name: 'cw-sessao', httpOnly: true, sameSite: 'lax', secure: (process.env.ENDERECO || '').startsWith('https'), path: '/' },
    cookies: {
      getAll: () => loja.getAll(),
      setAll: l => { try { l.forEach(({ name, value, options }) => loja.set(name, value, options)); } catch { /* em página comum, quem grava é o proxy */ } },
    },
  });
}

/** Consulta que precisa dar certo: erro vira exceção em vez de lista vazia. */
export async function certo<T>(p: PromiseLike<{ data: T; error: { message: string } | null }>): Promise<NonNullable<T>> {
  const { data, error } = await p;
  if (error) throw new Error(error.message);
  return data as NonNullable<T>;
}
