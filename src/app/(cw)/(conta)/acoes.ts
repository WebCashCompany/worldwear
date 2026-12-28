'use server';
import { redirect } from 'next/navigation';
import { emailValido } from '@/lib/regras';
import { banco, bancoDaSessao } from '@/servidor/banco';
import { emailLigado, enviarEmail } from '@/servidor/email';
import { falha, ip, limitar, type Resposta } from '@/servidor/sessao';

const limpa = (e: string) => String(e || '').trim().toLowerCase();
const senhaRuim = (s: string) => (String(s || '').length < 8 ? 'Use pelo menos 8 caracteres.' : s.length > 72 ? 'Use no máximo 72 caracteres.' : /^(.)\1+$|^(12345678|123456789|senha123|password|qwertyui)$/i.test(s) ? 'Essa senha é fácil de adivinhar. Escolha outra.' : '');
const DEVAGAR = 'Muitas tentativas seguidas. Espere alguns minutos e tente de novo.';
const carta = (email: string, codigo: string, assunto: string, t: string) => enviarEmail({ para: email, assunto: `${codigo} é o seu código da Cashwear`, linhas: [t, `<b style="font-size:30px;letter-spacing:5px">${codigo}</b>`, `O código vale por 1 hora. Se não foi você que pediu, ignore este e-mail (${assunto}).`] });

/** Cria o código e manda por e-mail. Serve para a primeira vez e para reenviar. */
async function mandarCodigo(email: string, senha: string): Promise<Resposta> {
  const { data, error } = await banco().auth.admin.generateLink({ type: 'signup', email, password: senha });
  if (error) { if (/already|exists|registered/i.test(error.message)) return falha('Este e-mail já tem conta. Entre com a sua senha.', { email: 'Este e-mail já tem conta.' }); console.error('Criar conta:', error.message); return falha('Não foi possível criar a conta agora. Tente de novo.'); }
  if (!(await carta(email, data.properties.email_otp, 'criar conta', 'Digite este código para confirmar o seu e-mail e criar a sua loja:'))) return falha('Não conseguimos enviar o e-mail agora. Tente de novo em alguns minutos.');
  return { ok: true };
}
export async function criarConta(e: string, senha: string): Promise<Resposta<{ codigo?: boolean; ir?: string }>> {
  const email = limpa(e), campos: Record<string, string> = {};
  if (!emailValido(email)) campos.email = 'Digite um e-mail válido.'; const s = senhaRuim(senha); if (s) campos.senha = s;
  if (Object.keys(campos).length) return falha('Confira os campos marcados.', campos);
  if (!(await limitar('criar-conta', await ip(), 10, 3600)) || !(await limitar('codigo', email, 5, 3600))) return falha(DEVAGAR);
  if (await emailLigado()) { const r = await mandarCodigo(email, senha); return r.ok ? { ok: true, codigo: true } : r; }
  // Sem e-mail configurado no sistema, a conta já nasce confirmada
  const { error } = await banco().auth.admin.createUser({ email, password: senha, email_confirm: true });
  if (error) return /already|exists|registered/i.test(error.message) ? falha('Este e-mail já tem conta. Entre com a sua senha.', { email: 'Este e-mail já tem conta.' }) : (console.error(error.message), falha('Não foi possível criar a conta agora. Tente de novo.'));
  const r = await (await bancoDaSessao()).auth.signInWithPassword({ email, password: senha });
  return r.error ? falha('Conta criada. Entre com o seu e-mail e senha.') : { ok: true, ir: '/primeiro-acesso' };
}
export async function confirmarConta(e: string, codigo: string, senha: string): Promise<Resposta<{ ir: string }>> {
  const email = limpa(e), token = String(codigo).replace(/\D/g, ''); if (token.length < 6) return falha('Digite os números do código.', { codigo: 'Digite os números do código.' });
  if (!(await limitar('confere-codigo', email, 8, 900))) return falha(DEVAGAR);
  const s = await bancoDaSessao(), { data, error } = await s.auth.verifyOtp({ email, token, type: 'signup' });
  if (error || !data.user) return falha('Código errado ou vencido. Confira ou peça outro.', { codigo: 'Código errado ou vencido.' });
  // Vale a senha de quem confirmou o e-mail, não a de quem pediu o código antes
  // (trocar a senha encerra as sessões abertas, então entra de novo em seguida)
  if (!senhaRuim(senha)) { await banco().auth.admin.updateUserById(data.user.id, { password: senha }); if ((await s.auth.signInWithPassword({ email, password: senha })).error) return { ok: true, ir: '/entrar' }; }
  return { ok: true, ir: '/primeiro-acesso' };
}
export async function entrar(e: string, senha: string): Promise<Resposta<{ ir?: string; codigo?: boolean }>> {
  const email = limpa(e); if (!emailValido(email) || !senha) return falha('Digite o e-mail e a senha.');
  if (!(await limitar('entrar-ip', await ip(), 40, 900)) || !(await limitar('entrar', email, 10, 900))) return falha(DEVAGAR);
  const { data, error } = await (await bancoDaSessao()).auth.signInWithPassword({ email, password: senha });
  if (error?.code === 'email_not_confirmed') { if (!(await limitar('codigo', email, 5, 3600))) return falha(DEVAGAR); const r = await mandarCodigo(email, senha); return r.ok ? { ok: true, codigo: true } : r; }
  if (error || !data.user) return falha(error?.status === 429 ? DEVAGAR : 'E-mail ou senha não conferem.');
  const { data: l } = await banco().from('lojas').select('id').eq('lojista_id', data.user.id).maybeSingle();
  return { ok: true, ir: !l && (await adm(data.user.id)) ? '/admin' : '/painel' };
}
const adm = async (id: string) => !!(await banco().from('admins').select('user_id').eq('user_id', id).maybeSingle()).data;

export async function pedirNovaSenha(e: string): Promise<Resposta> {
  const email = limpa(e); if (!emailValido(email)) return falha('Digite um e-mail válido.', { email: 'Digite um e-mail válido.' });
  if (!(await emailLigado())) return falha('A recuperação por e-mail ainda não foi ligada. Fale com o suporte da Cashwear.');
  if (!(await limitar('senha-ip', await ip(), 15, 3600)) || !(await limitar('codigo', email, 5, 3600))) return falha(DEVAGAR);
  const { data, error } = await banco().auth.admin.generateLink({ type: 'recovery', email });
  if (!error) await carta(email, data.properties.email_otp, 'trocar senha', 'Digite este código para criar uma senha nova:');
  return { ok: true }; // a mesma resposta para e-mail com ou sem conta
}
export async function trocarSenha(e: string, codigo: string, senha: string): Promise<Resposta<{ ir: string }>> {
  const email = limpa(e), token = String(codigo).replace(/\D/g, ''), s = senhaRuim(senha); if (s) return falha(s, { senha: s });
  if (!(await limitar('confere-codigo', email, 8, 900))) return falha(DEVAGAR);
  const b = await bancoDaSessao(), { data, error } = await b.auth.verifyOtp({ email, token, type: 'recovery' });
  if (error || !data.user) return falha('Código errado ou vencido. Confira ou peça outro.', { codigo: 'Código errado ou vencido.' });
  const r = await banco().auth.admin.updateUserById(data.user.id, { password: senha }); if (r.error) return falha('Não foi possível trocar a senha. Tente de novo.');
  if ((await b.auth.signInWithPassword({ email, password: senha })).error) return { ok: true, ir: '/entrar' }; // a troca encerra todas as sessões antigas
  const { data: l } = await banco().from('lojas').select('id').eq('lojista_id', data.user.id).maybeSingle();
  return { ok: true, ir: !l && (await adm(data.user.id)) ? '/admin' : '/painel' };
}
export async function sair() { await (await bancoDaSessao()).auth.signOut({ scope: 'local' }); redirect('/entrar'); }
