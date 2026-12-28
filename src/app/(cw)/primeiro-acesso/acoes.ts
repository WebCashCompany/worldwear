'use server';
import { headers } from 'next/headers';
import { erros, esquemaLojista } from '@/lib/esquemas';
import { MODELOS, novaConfig } from '@/lib/modelos';
import { DOMINIO, PLANO, dataHoraBR, digitos, semAcento, slugInvalido, slugLoja } from '@/lib/regras';
import { banco } from '@/servidor/banco';
import { conferirCobranca, type Cobranca } from '@/servidor/cobrancas';
import { ENDERECO, config, empresaCompleta } from '@/servidor/config';
import { VERSAO, selo, textoContrato } from '@/servidor/contrato';
import { enviarEmail, h } from '@/servidor/email';
import { buscarCep, situacaoCnpj, type Cep } from '@/servidor/externos';
import { conta, falha, ip, limitar, type Resposta } from '@/servidor/sessao';

const fechado = 'O contrato já foi assinado. Estes dados só mudam pelo painel.';
export async function consultarCep(cep: string): Promise<Resposta<{ cep: Cep }>> {
  const { usuario } = await conta(), n = digitos(cep); if (n.length !== 8 || !(await limitar('cep', usuario.id, 40, 600))) return falha('CEP inválido.');
  const r = await buscarCep(n); return r ? { ok: true, cep: r } : falha('CEP não encontrado.');
}
export async function consultarCnpj(cnpj: string): Promise<Resposta<{ razao: string }>> {
  const { usuario } = await conta(); if (!(await limitar('cnpj', usuario.id, 20, 3600))) return falha('');
  const r = await situacaoCnpj(cnpj); return r.situacao === 'ativa' ? { ok: true, razao: r.razao || '' } : falha(r.situacao === 'sem-resposta' ? '' : r.situacao === 'inativa' ? 'Este CNPJ não está ativo na Receita.' : 'CNPJ não encontrado na Receita.');
}
export async function salvarDados(d: unknown): Promise<Resposta> {
  const { usuario, loja } = await conta(); if (loja && loja.status !== 'cadastro') return falha(fechado);
  const v = esquemaLojista.safeParse(d); if (!v.success) return falha('Confira os campos marcados.', erros(v.error));
  const x = v.data;
  if (x.tipo === 'cnpj') { const s = await situacaoCnpj(x.cnpj); const m = s.situacao === 'inativa' ? 'Este CNPJ não está ativo na Receita.' : s.situacao === 'inexistente' ? 'CNPJ não encontrado na Receita.' : ''; if (m) return falha(m, { cnpj: m }); if (s.razao) x.razao = s.razao; }
  const { error } = await banco().from('lojistas').upsert({ id: usuario.id, email: usuario.email, ...x, cnpj: x.tipo === 'cnpj' ? x.cnpj : null, razao: x.tipo === 'cnpj' ? x.razao : null, atualizado_em: new Date().toISOString() });
  if (error) { console.error(error.message); return falha('Não foi possível salvar. Tente de novo.'); }
  return { ok: true };
}
export async function nomeLivre(nome: string): Promise<Resposta<{ livre: boolean }>> {
  const { usuario } = await conta(), s = slugLoja(nome); if (slugInvalido(s) || !(await limitar('nome', usuario.id, 120, 600))) return falha('');
  const { data } = await banco().from('lojas').select('lojista_id').eq('slug', s).maybeSingle(); return { ok: true, livre: !data || data.lojista_id === usuario.id };
}
export async function salvarLoja(nome0: string, modelo: string): Promise<Resposta> {
  const { usuario, lojista, loja } = await conta(); if (!lojista) return falha('Preencha os seus dados primeiro.'); if (loja && loja.status !== 'cadastro') return falha(fechado);
  const nome = String(nome0).trim().slice(0, 24), slug = slugLoja(nome), m = slugInvalido(slug); if (m) return falha(m, { nome: m }); if (!(modelo in MODELOS)) return falha('Escolha um modelo.');
  const dados = { nome, slug, rascunho: loja?.rascunho.modelo === modelo ? { ...loja.rascunho, nome } : novaConfig(modelo, nome) };
  const { error } = loja ? await banco().from('lojas').update(dados).eq('id', loja.id).eq('status', 'cadastro') : await banco().from('lojas').insert({ ...dados, lojista_id: usuario.id, contato: { email: lojista.email, whatsapp: lojista.telefone } });
  if (error) { const t = `${slug}.${DOMINIO} já está em uso. Tente outro nome.`; if (error.code === '23505') return falha(t, { nome: t }); console.error(error.message); return falha('Não foi possível salvar. Tente de novo.'); }
  return { ok: true };
}
const igual = (a: string, b: string) => { const n = (s: string) => semAcento(s).toLowerCase().trim().replace(/\s+/g, ' '); return n(a) === n(b); };
export async function assinar(nome: string, aceito: boolean, seloVisto: string): Promise<Resposta> {
  const { lojista, loja } = await conta(); if (!lojista || !loja) return falha('Preencha os seus dados primeiro.'); if (loja.status !== 'cadastro') return falha('Este contrato já foi assinado.');
  if (!aceito) return falha('Marque que leu e concorda com o contrato.', { aceito: 'Marque para continuar.' }); if (!igual(String(nome), lojista.nome)) return falha('', { nome: 'O nome precisa ser igual ao do cadastro.' });
  const c = await config(); if (!empresaCompleta(c)) return falha('Os dados da Cashwear ainda não foram preenchidos. Fale com o suporte.');
  const texto = textoContrato(lojista, loja, c), hash = selo(texto); if (hash !== seloVisto) return falha('O texto mudou desde que você abriu a página. Atualize e leia de novo.');
  const { error } = await banco().rpc('assinar_contrato', { p_loja: loja.id, p_versao: VERSAO, p_texto: texto, p_valores: PLANO, p_hash: hash, p_nome: String(nome).trim(), p_ip: await ip(), p_navegador: ((await headers()).get('user-agent') || '').slice(0, 300) });
  if (error) { console.error(error.message); return falha(error.message.includes('JA_ASSINADO') ? 'Este contrato já foi assinado.' : 'Não foi possível assinar agora. Tente de novo.'); }
  await enviarEmail({ para: lojista.email, assunto: `Contrato da loja ${loja.nome} assinado`, linhas: [`Você assinou o contrato da loja <b>${h(loja.nome)}</b> em ${dataHoraBR(new Date())}.`, 'A cópia completa fica no painel, em Assinatura.', `Código de verificação: <span style="font-family:monospace;word-break:break-all">${hash}</span>`], botao: { texto: 'Pagar a primeira mensalidade', url: `${ENDERECO()}/primeiro-acesso` } });
  return { ok: true };
}
/** A tela de pagamento pergunta de tempos em tempos se esta cobrança já caiu. */
export async function jaPagou(id: string): Promise<boolean> {
  const { loja } = await conta(); if (!loja || !/^[0-9a-f-]{36}$/.test(String(id))) return false;
  const { data } = await banco().from('cobrancas').select('*').eq('id', id).eq('loja_id', loja.id).maybeSingle(), c = data as Cobranca | null;
  if (!c || c.status !== 'aberta') return c?.status === 'paga';
  if (!c.asaas_id || !(await limitar('ja-pagou', loja.id, 90, 600))) return false;
  return conferirCobranca(c.asaas_id).then(r => !!r).catch(() => false);
}
