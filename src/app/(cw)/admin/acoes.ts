'use server';
// Ações da equipe Cashwear. Todas conferem o acesso de administração antes de qualquer coisa.
import { cnpjValido, dataBR, digitos, emailValido, hojeSP, real } from '@/lib/regras';
import { chavePixValida } from '@/lib/pix';
import { cancelarCobranca, testarAsaas } from '@/servidor/asaas';
import { banco, certo } from '@/servidor/banco';
import { receber, type Cobranca } from '@/servidor/cobrancas';
import { Aviso, CAMPOS, ENDERECO, config, iguais, salvarConfig, type Config } from '@/servidor/config';
import { enviarEmail } from '@/servidor/email';
import { gravar, ler, r2Ligado } from '@/servidor/imagens';
import { rodarRotinas } from '@/servidor/rotinas';
import { ehAdmin, exigirUsuario, falha, ip, limitar, type Resposta } from '@/servidor/sessao';

async function admin<T extends object>(f: () => Promise<Resposta<T>>): Promise<Resposta<T>> {
  await exigirUsuario(); if (!(await ehAdmin())) return falha('Só a administração da Cashwear pode fazer isso.');
  try { return await f(); } catch (e) { if (e instanceof Aviso) return falha(e.message); console.error(e); return falha(`Não deu certo: ${(e as Error).message.slice(0, 200)}`); }
}
/** O primeiro acesso à administração usa o código CODIGO_ADMIN do servidor. Depois que existe alguém, ele não vale mais. */
export async function ativarAdmin(codigo: string): Promise<Resposta> {
  const u = await exigirUsuario(), certoCodigo = process.env.CODIGO_ADMIN || ''; if (!(await limitar('admin', await ip(), 5, 3600))) return falha('Muitas tentativas. Espere uma hora.');
  const { count } = await banco().from('admins').select('user_id', { count: 'exact', head: true }); if (count) return falha('A administração já foi ativada. Peça acesso a quem administra.');
  if (certoCodigo.length < 12 || !iguais(String(codigo).trim(), certoCodigo)) return falha('Código errado.');
  await certo(banco().from('admins').insert({ user_id: u.id }).select('user_id')); return { ok: true };
}
const id = (v: string) => { if (!/^[0-9a-f-]{36}$/.test(String(v))) throw new Aviso('Item não encontrado.'); return v; };

export const confirmarCobranca = async (c: string) => admin<object>(async () => {
  const { data } = await banco().from('cobrancas').select('*').eq('id', id(c)).maybeSingle(), x = data as Cobranca | null; if (!x || x.status !== 'aberta') return falha('Esta cobrança não está mais aberta.');
  await receber(x.id, x.valor, 'Pix, conferido pela Cashwear'); if (x.asaas_id) await cancelarCobranca(x.asaas_id); return { ok: true };
});
export const cancelarDivida = async (c: string) => admin<object>(async () => {
  const l = await certo(banco().from('cobrancas').update({ status: 'cancelada' }).eq('id', id(c)).eq('status', 'aberta').select('*')) as Cobranca[]; if (!l[0]) return falha('Esta cobrança não está mais aberta.');
  if (l[0].asaas_id) await cancelarCobranca(l[0].asaas_id); return { ok: true };
});
export const mudarSituacao = async (l: string, status: 'ativa' | 'suspensa') => admin<object>(async () => {
  const de = status === 'ativa' ? ['suspensa', 'cancelada'] : ['ativa'], r = await certo(banco().from('lojas').update({ status, suspensa_em: status === 'suspensa' ? new Date().toISOString() : null, ...(status === 'ativa' && { cancelada_em: null }) }).eq('id', id(l)).in('status', de).not('publicado', 'is', null).select('nome,lojistas(email)'));
  if (!r[0]) return falha('A loja não está nessa situação.'); const dono = r[0].lojistas as unknown as { email: string };
  await enviarEmail({ para: dono.email, assunto: status === 'ativa' ? `A loja ${r[0].nome} está no ar de novo` : `A loja ${r[0].nome} foi suspensa`, linhas: [status === 'ativa' ? 'A sua loja voltou para o ar.' : 'A sua loja saiu do ar. Os dados continuam guardados. Fale com a gente para resolver.'], botao: { texto: 'Abrir o painel', url: `${ENDERECO()}/painel` } }); return { ok: true };
});
export const avancarDominio = async (d: string) => admin<object>(async () => { const r = await certo(banco().from('dominios').update({ status: 'dns' }).eq('id', id(d)).eq('status', 'registrar').select('nome')); return r[0] ? { ok: true } : falha('Este domínio não está esperando registro.'); });

export async function salvarSistema(d: Config): Promise<Resposta> {
  return admin<object>(async () => {
    const n: Config = {}, e: Record<string, string> = {};
    for (const [k, v0] of Object.entries(d) as [keyof Config, string][]) { if (!(k in CAMPOS)) continue; const v = String(v0 ?? '').trim().slice(0, 2000); if (CAMPOS[k] && !v) continue; n[k] = v; } // segredo vazio = manter o atual
    if (n.empresa_cnpj && !cnpjValido(n.empresa_cnpj)) e.empresa_cnpj = 'CNPJ inválido.'; if (n.empresa_email && !emailValido(n.empresa_email)) e.empresa_email = 'E-mail inválido.'; if (n.smtp_remetente && !emailValido(n.smtp_remetente)) e.smtp_remetente = 'E-mail inválido.'; if (n.pix_chave && !chavePixValida(n.pix_chave)) e.pix_chave = 'Chave Pix inválida.';
    if (n.empresa_whatsapp) { n.empresa_whatsapp = digitos(n.empresa_whatsapp); if (!/^\d{10,11}$/.test(n.empresa_whatsapp)) e.empresa_whatsapp = 'Digite com DDD.'; } if (n.r2_publico && !/^https:\/\/[\w.-]+$/.test(n.r2_publico.replace(/\/$/, ''))) e.r2_publico = 'Use um endereço como https://img.cashwear.com.br.'; if (n.servidor_ip && !/^\d{1,3}(\.\d{1,3}){3}$/.test(n.servidor_ip)) e.servidor_ip = 'Digite o IP, como 200.100.50.25.'; if (n.smtp_porta && !/^\d{2,5}$/.test(n.smtp_porta)) e.smtp_porta = 'Use só números.';
    if (Object.keys(e).length) return falha('Confira os campos marcados.', e); await salvarConfig(n); return { ok: true };
  });
}
export const testar = async (o: 'email' | 'r2' | 'asaas' | 'rotinas') => admin<{ texto: string }>(async () => {
  const c = await config(), u = await exigirUsuario();
  if (o === 'email') return (await enviarEmail({ para: u.email!, assunto: 'Teste da Cashwear', linhas: ['O envio de e-mails está funcionando.'] })) ? { ok: true, texto: `E-mail enviado para ${u.email}` } : falha('O e-mail não saiu. Confira servidor, porta, usuário e senha.');
  if (o === 'asaas') return (await testarAsaas()) ? { ok: true, texto: 'Asaas conectado' } : falha('O Asaas recusou a chave.');
  if (o === 'r2') { if (!r2Ligado(c)) return falha('Preencha os quatro campos do R2 primeiro.'); const t = Buffer.from(`teste ${Date.now()}`); await gravar('teste.txt', t, c); const v = await ler('teste.txt'); return v && Buffer.from(await new Response(v).arrayBuffer()).equals(t) ? { ok: true, texto: 'R2 gravando e lendo' } : falha('Gravou no R2, mas não leu de volta.'); }
  const r = await rodarRotinas(true); return { ok: true, texto: `Rotinas rodaram: ${JSON.stringify(r)}` };
});
/** Mensagem pronta para cobrar pelo WhatsApp. */
export const textoCobranca = async (c: string) => admin<{ url: string }>(async () => { const x = await certo(banco().from('cobrancas').select('*, lojas(nome, lojistas(nome, telefone))').eq('id', id(c)).single()), l = x.lojas as unknown as { nome: string; lojistas: { nome: string; telefone: string } }; return { ok: true, url: `https://wa.me/55${l.lojistas.telefone}?text=${encodeURIComponent(`Olá, ${l.lojistas.nome.split(' ')[0]}! ${x.descricao} da loja ${l.nome}, ${real(x.valor)}, ${x.vencimento < hojeSP() ? 'venceu' : 'vence'} em ${dataBR(x.vencimento)}. Para pagar: ${ENDERECO()}/painel/assinatura`)}` }; });
