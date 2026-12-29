'use server';
// Tudo que o painel altera. Cada ação confere quem está logado e só mexe na loja dessa pessoa.
import { refresh } from 'next/cache';
import { z } from 'zod';
import { erros, esquemaConfig, esquemaEndereco, esquemaProduto, type EntradaProduto } from '@/lib/esquemas';
import type { ConfigLoja, Cor, Produto } from '@/lib/modelos';
import { chavePix, chavePixValida } from '@/lib/pix';
import { DOMINIO, UFS, dataBR, digitos, emailValido, hojeSP, real, semAcento, slugProduto } from '@/lib/regras';
import { cancelarCobranca } from '@/servidor/asaas';
import { banco, certo } from '@/servidor/banco';
import { contaSaida, emitir, valoresDaLoja, type Cobranca } from '@/servidor/cobrancas';
import { Aviso, ENDERECO, cifrar, config } from '@/servidor/config';
import { enviarEmail, h } from '@/servidor/email';
import { dnsPronto, dominioLivre } from '@/servidor/externos';
import { segredo } from '@/servidor/frete';
import { esquecerCatalogo, paraProduto } from '@/servidor/loja';
import { contaMP } from '@/servidor/mercadopago';
import { mudarPedido, type Pedido } from '@/servidor/pedidos';
import { recortar } from '@/servidor/recorte';
import { conta, falha, limitar, type Dominio, type Loja, type Lojista, type Resposta } from '@/servidor/sessao';
import { SERVICOS, cancelarEnvio, criarEnvio, linkEtiqueta, pagarEnvio, situacaoEnvio, testarToken } from '@/servidor/superfrete';

/** Confere o acesso, roda e transforma qualquer erro em texto claro. */
async function comLoja<T extends object>(f: (l: Loja, d: Lojista) => Promise<Resposta<T>>, aceitaEncerrada = false): Promise<Resposta<T>> {
  const { loja, lojista } = await conta(); if (!loja || !lojista || loja.status === 'cadastro') return falha('Termine o primeiro acesso antes.');
  if (loja.status === 'cancelada' && !aceitaEncerrada) return falha('O contrato foi encerrado. A loja está só para consulta.');
  try { return await f(loja, lojista); } catch (e) { if (e instanceof Aviso) return falha(e.message); console.error(e); return falha('Não deu certo agora. Tente de novo em instantes.'); }
}
const mudaLoja = async (id: string, d: object) => { await certo(banco().from('lojas').update(d).eq('id', id).select('id').single()); };
const uuid = (v: unknown) => { if (!z.uuid().safeParse(v).success) throw new Aviso('Item não encontrado.'); return v as string; };

/* ---------- pedidos ---------- */
async function pedidoDe(loja: Loja, id: string) { const { data } = await banco().from('pedidos').select('*').eq('id', uuid(id)).eq('loja_id', loja.id).maybeSingle(); if (!data) throw new Aviso('Pedido não encontrado.'); return data as Pedido; }
const passo = async (p: Pedido, de: Pedido['status'][], para: Pedido['status']): Promise<Resposta> => { if (!de.includes(p.status)) return falha('Este pedido já mudou de situação. Atualize a página.'); await mudarPedido(p.id, para); esquecerCatalogo(p.loja_id); return { ok: true }; };

export const confirmarPix = async (id: string) => comLoja<object>(async l => { const p = await pedidoDe(l, id); return p.pagamento === 'pix_chave' ? passo(p, ['aguardando'], 'pago') : falha('Este pagamento é confirmado pelo Mercado Pago.'); }, true);
export const cancelarPedido = async (id: string) => comLoja<object>(async l => passo(await pedidoDe(l, id), ['aguardando', 'pago'], 'cancelado'), true);
export const marcarEntregue = async (id: string) => comLoja<object>(async l => passo(await pedidoDe(l, id), ['enviado'], 'entregue'), true);
export const marcarEnviado = async (id: string, codigo: string) => comLoja<object>(async l => {
  const p = await pedidoDe(l, id); let r = String(codigo || '').trim().toUpperCase().replace(/\s/g, ''); if (r && !/^[A-Z0-9.-]{6,40}$/.test(r)) return falha('Confira o código de rastreio.');
  if (!r && p.etiqueta_id) { const t = await segredo(l.id, 'superfrete'); r = (t && (await situacaoEnvio(t, p.etiqueta_id).catch(() => null))?.rastreio) || ''; }
  if (r) await banco().from('pedidos').update({ rastreio: r }).eq('id', p.id);
  return passo(p, ['pago', 'etiqueta'], 'enviado');
}, true);
const chaveSF = async (l: Loja) => { const t = await segredo(l.id, 'superfrete'); if (!t) throw new Aviso('Conecte o SuperFrete em Frete e pagamento.'); return t; };
const LIBERADA = ['released', 'posted', 'delivered'];
export const gerarEtiqueta = async (id: string) => comLoja<object>(async (l, dono) => {
  if (!(await limitar('etiqueta', id, 6, 60))) return falha('Espere um minuto antes de tentar de novo.');
  const p = await pedidoDe(l, id), t = await chaveSF(l); if (p.status !== 'pago') return falha('Este pedido já mudou de situação. Atualize a página.'); if (p.envio.tipo !== 'superfrete' || !p.envio.servico || !p.envio.pacote) return falha('Este pedido não usa o SuperFrete.');
  // Se uma tentativa anterior parou no meio, continua dela em vez de cobrar outra etiqueta
  let envio = p.etiqueta_id, pronta = false, rastreio: string | null = null;
  if (envio) { const s = await situacaoEnvio(t, envio); if (s && LIBERADA.includes(s.status)) { pronta = true; rastreio = s.rastreio; } else if (!s || /cancel/.test(s.status)) envio = null; }
  if (!envio) {
    envio = (await criarEnvio(t, dono, { numero: p.numero, cliente: p.cliente, endereco: p.endereco, itens: p.itens, servico: p.envio.servico, pacote: p.envio.pacote, loja: l.nome, url: `${ENDERECO()}/painel/pedidos/${p.numero}` })).id;
    let q = banco().from('pedidos').update({ etiqueta_id: envio }).eq('id', p.id).eq('status', 'pago'); q = p.etiqueta_id ? q.eq('etiqueta_id', p.etiqueta_id) : q.is('etiqueta_id', null);
    const { data } = await q.select('id'); if (!data?.length) return falha('Outra pessoa já está gerando esta etiqueta. Atualize a página.');
  }
  if (!pronta) rastreio = (await pagarEnvio(t, envio)).rastreio;
  if (rastreio) await banco().from('pedidos').update({ rastreio }).eq('id', p.id);
  await mudarPedido(p.id, 'etiqueta'); return { ok: true };
}, true);
export const imprimirEtiqueta = async (id: string) => comLoja<{ url: string }>(async l => {
  const p = await pedidoDe(l, id), t = await chaveSF(l); if (!p.etiqueta_id) return falha('Este pedido não tem etiqueta.');
  const [url, s] = await Promise.all([linkEtiqueta(t, p.etiqueta_id), p.rastreio ? null : situacaoEnvio(t, p.etiqueta_id).catch(() => null)]);
  if (s?.rastreio) await banco().from('pedidos').update({ rastreio: s.rastreio }).eq('id', p.id);
  return url ? { ok: true, url } : falha('A etiqueta ainda está sendo preparada pelo SuperFrete. Tente em um minuto.');
}, true);
export const cancelarEtiqueta = async (id: string) => comLoja<object>(async l => {
  const p = await pedidoDe(l, id), t = await chaveSF(l); if (p.status !== 'etiqueta' || !p.etiqueta_id) return falha('Este pedido não tem etiqueta para cancelar.');
  await cancelarEnvio(t, p.etiqueta_id); await banco().from('pedidos').update({ status: 'pago', etiqueta_id: null, etiqueta_url: null, rastreio: null }).eq('id', p.id).eq('status', 'etiqueta'); return { ok: true };
}, true);

/* ---------- produtos ---------- */
const daLoja = (l: Loja, u: string) => !u.startsWith('/imagens/') || u.startsWith(`/imagens/lojas/${l.id}/`);
export const salvarProduto = async (d: EntradaProduto) => comLoja<{ id: string }>(async l => {
  const v = esquemaProduto.safeParse(d); if (!v.success) return falha('Confira os campos marcados.', erros(v.error));
  const { id, estoque, ...p } = v.data; p.cores = p.cores.map(c => ({ ...c, recorte: c.recorte && c.fotos.includes(c.recorte.de) ? c.recorte : null }));
  if ([...p.cores.flatMap(c => [...c.fotos, ...(c.recorte ? [c.recorte.src] : [])]), ...(p.estampa3d ? [p.estampa3d] : [])].some(u => !daLoja(l, u))) return falha('Uma das fotos não é desta loja. Envie de novo.');
  if (new Set(p.tamanhos).size !== p.tamanhos.length || p.tamanhos.some(t => t.includes('|'))) return falha('Confira as opções de tamanho.', { tamanhos: 'Há opções repetidas.' });
  if (!id) { const { count } = await banco().from('produtos').select('id', { count: 'exact', head: true }).eq('loja_id', l.id); if ((count || 0) >= 3000) return falha('A loja chegou a 3.000 produtos. Fale com o suporte.'); }
  const usados = estoque.filter(e => p.cores.some(c => c.nome === e.cor) && p.tamanhos.includes(e.tam)), base = slugProduto(p.nome);
  for (let n = 0; n < 6; n++) { // nome repetido ganha um final diferente no endereço
    const { data, error } = await banco().rpc('salvar_produto', { p_loja: l.id, p_id: id, p: { ...p, slug: n ? `${base}-${n < 5 ? n + 1 : Date.now().toString(36)}` : base }, p_estoque: usados });
    if (!error) { esquecerCatalogo(l.id); return { ok: true, id: data as string }; } if (error.code !== '23505') throw new Error(error.message);
  }
  return falha('Não foi possível salvar. Mude o nome do produto.');
});
export const mostrarProduto = async (id: string, ativo: boolean) => comLoja<object>(async l => { await certo(banco().from('produtos').update({ ativo: !!ativo }).eq('id', uuid(id)).eq('loja_id', l.id).select('id').single()); esquecerCatalogo(l.id); return { ok: true }; });
export const excluirProduto = async (id: string) => comLoja<object>(async l => { await certo(banco().from('produtos').delete().eq('id', uuid(id)).eq('loja_id', l.id).select('id')); esquecerCatalogo(l.id); return { ok: true }; });
/** Tira o fundo da capa de um produto já cadastrado. Usado pelo editor para acertar a loja inteira de uma vez. */
export const recortarPeca = async (id: string) => comLoja<{ cores: Cor[] }>(async l => {
  const le = async () => ((await certo(banco().from('produtos').select('cores').eq('id', uuid(id)).eq('loja_id', l.id).single())) as { cores: Cor[] }).cores, alvo = (await le()).find(c => c.fotos.length); if (!alvo) return falha('Este produto não tem foto.');
  if (!(await limitar('recorte', l.id, 200, 3600))) return falha('Muitos recortes em pouco tempo. Espere alguns minutos.');
  const recorte = await recortar(l.id, alvo.fotos[0]), cores = (await le()).map(c => (c.fotos.includes(recorte.de) ? { ...c, recorte } : c)); // lê de novo: o produto pode ter mudado enquanto a foto era recortada
  await certo(banco().from('produtos').update({ cores }).eq('id', id).eq('loja_id', l.id).select('id').single()); esquecerCatalogo(l.id); return { ok: true, cores };
});
export const lerProduto = async (id: string) => comLoja<{ produto: Produto }>(async l => { const { data } = await banco().from('produtos').select('*,estoques(cor,tam,qtd)').eq('id', uuid(id)).eq('loja_id', l.id).maybeSingle(); return data ? { ok: true, produto: paraProduto(data) } : falha('Produto não encontrado.'); }, true);

/* ---------- aparência ---------- */
const aparencia = (l: Loja, c: ConfigLoja) => { const v = esquemaConfig.safeParse(c); if (!v.success) return null; const u = [v.data.logo, ...v.data.secoes.map(s => s.imagem)].filter((x): x is string => !!x); return u.every(x => daLoja(l, x)) ? (v.data as ConfigLoja) : null; };
export const salvarRascunho = async (c: ConfigLoja) => comLoja<object>(async l => { const r = aparencia(l, c); if (!r) return falha('Alguma mudança não pôde ser salva. Desfaça a última e tente de novo.'); await mudaLoja(l.id, { rascunho: r }); return { ok: true }; });
export const publicar = async (c: ConfigLoja) => comLoja<{ noAr: boolean }>(async l => {
  const r = aparencia(l, c); if (!r) return falha('Alguma mudança não pôde ser publicada. Confira os textos.');
  await mudaLoja(l.id, { rascunho: r, publicado: r, publicado_em: new Date().toISOString(), nome: r.nome }); esquecerCatalogo(l.id); return { ok: true, noAr: l.status === 'ativa' };
});

/* ---------- frete e recebimento ---------- */
async function guardar(l: Loja, qual: 'superfrete' | 'mercadopago', token: string | null, nome?: string) {
  const { error } = await banco().from('lojas_segredos').upsert({ loja_id: l.id, [qual]: token ? cifrar(token) : null }); if (error) throw new Error(error.message);
  const r = { ...l.recebimento }; if (nome) r[qual] = nome.slice(0, 80); else delete r[qual]; await mudaLoja(l.id, { recebimento: r });
}
export const conectar = async (qual: 'superfrete' | 'mercadopago', token0: string) => comLoja<{ nome: string }>(async l => {
  const token = String(token0 || '').trim().replace(/^Bearer\s+/i, ''); if (token.length < 10 || token.length > 2000 || /\s/.test(token)) return falha('Cole o token inteiro, sem espaços.');
  if (!(await limitar('conectar', l.id, 15, 900))) return falha('Muitas tentativas. Espere alguns minutos.');
  const nome = qual === 'superfrete' ? await testarToken(token) : await contaMP(token); await guardar(l, qual === 'superfrete' ? 'superfrete' : 'mercadopago', token, nome); return { ok: true, nome };
});
export const desconectar = async (qual: 'superfrete' | 'mercadopago') => comLoja<object>(async l => { await guardar(l, qual === 'superfrete' ? 'superfrete' : 'mercadopago', null); return { ok: true }; });
export const salvarPix = async (d: { chave: string; nome: string; cidade: string }) => comLoja<object>(async l => {
  const r = { ...l.recebimento }, chave = String(d.chave || '').trim();
  if (!chave) { delete r.pix_chave; delete r.pix_nome; delete r.pix_cidade; } else {
    if (chave.length > 77 || !chavePixValida(chave)) return falha('Confira a chave Pix.', { chave: 'Chave inválida. Use CPF, CNPJ, e-mail, celular ou chave aleatória.' });
    const nome = String(d.nome || '').trim().slice(0, 60), cidade = String(d.cidade || '').trim().slice(0, 40); if (nome.length < 3) return falha('Digite o nome do titular.', { nome: 'Digite o nome do titular da conta.' }); if (cidade.length < 2) return falha('Digite a cidade.', { cidade: 'Digite a cidade.' });
    Object.assign(r, { pix_chave: chavePix(chave), pix_nome: nome, pix_cidade: cidade });
  }
  await mudaLoja(l.id, { recebimento: r }); return { ok: true };
});
const esquemaFrete = z.object({ servicos: z.array(z.enum(Object.keys(SERVICOS) as [string, ...string[]])).max(5), retirada: z.boolean(), proprios: z.array(z.object({ nome: z.string().trim().min(1).max(40), preco: z.number().int().min(0).max(999999), prazo: z.number().int().min(0).max(90), ufs: z.array(z.enum(UFS as [string, ...string[]])).max(27) })).max(20) });
export const salvarFrete = async (d: z.input<typeof esquemaFrete>) => comLoja<object>(async l => { const v = esquemaFrete.safeParse(d); if (!v.success) return falha('Confira o nome, o preço e o prazo das entregas.'); await mudaLoja(l.id, { frete: v.data }); return { ok: true }; });
export const salvarPromocoes = async (gratis: number, pix: number) => comLoja<object>(async l => {
  if (!Number.isInteger(gratis) || gratis < 0 || gratis > 99999999) return falha('Confira o valor do frete grátis.', { gratis: 'Digite um valor, como 299,00.' }); if (!Number.isInteger(pix) || pix < 0 || pix > 50) return falha('Confira o desconto.', { pix: 'Use um número inteiro de 0 a 50.' });
  await mudaLoja(l.id, { regras: { gratis, pix } }); return { ok: true };
});

/* ---------- dados da loja ---------- */
export const salvarContato = async (d: { email: string; whatsapp: string; instagram: string; politica: string }) => comLoja<object>(async l => {
  const email = String(d.email || '').trim().toLowerCase(), whatsapp = digitos(String(d.whatsapp || '')), instagram = String(d.instagram || '').trim().replace(/^https?:\/\/(www\.)?instagram\.com\//i, '').replace(/^@/, '').replace(/\/.*$/, ''), campos: Record<string, string> = {};
  if (!emailValido(email)) campos.email = 'Digite um e-mail válido.'; if (whatsapp && !/^\d{10,11}$/.test(whatsapp)) campos.whatsapp = 'Digite o número com DDD.'; if (instagram && !/^[\w.]{1,30}$/.test(instagram)) campos.instagram = 'Confira o nome do perfil.';
  if (Object.keys(campos).length) return falha('Confira os campos marcados.', campos);
  await mudaLoja(l.id, { contato: { email, whatsapp, instagram }, politica_troca: String(d.politica || '').trim().slice(0, 4000) }); return { ok: true };
});
export const salvarEndereco = async (d: unknown) => comLoja<object>(async (_, dono) => {
  const v = esquemaEndereco.extend({ telefone: z.string().transform(digitos).pipe(z.string().regex(/^\d{10,11}$/, 'Digite o celular com DDD.')) }).safeParse(d); if (!v.success) return falha('Confira os campos marcados.', erros(v.error));
  await certo(banco().from('lojistas').update({ ...v.data, atualizado_em: new Date().toISOString() }).eq('id', dono.id).select('id').single()); return { ok: true };
});

/* ---------- domínio próprio ---------- */
export const pedirDominio = async (nome0: string, tipo: 'proprio' | 'novo') => comLoja<object>(async l => {
  let nome = String(nome0 || '').trim().toLowerCase().replace(/^https?:\/\//, '').replace(/^www\./, '').replace(/[/?#].*$/, ''); if (tipo === 'novo') nome = semAcento(nome).replace(/\.com\.br$/, '').replace(/[^a-z0-9-]/g, '') + '.com.br';
  if (!/^([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,}$/.test(nome) || nome.length > 100 || nome === DOMINIO || nome.endsWith(`.${DOMINIO}`)) return falha('Digite um domínio válido, como sualoja.com.br.');
  if (!(await limitar('dominio', l.id, 20, 3600))) return falha('Muitas consultas. Espere alguns minutos.');
  const livre = nome.endsWith('.br') ? await dominioLivre(nome) : null;
  if (tipo === 'novo') { if (livre === false) return falha(`${nome} já tem dono. Tente outro nome.`); if (livre === null) return falha('A consulta de domínios não respondeu. Tente de novo em instantes.'); }
  else if (livre) return falha(`${nome} ainda não está registrado. Se quiser esse nome, peça em "Quero um domínio novo".`);
  const v = await valoresDaLoja(l.id), { error } = await banco().from('dominios').insert({ loja_id: l.id, nome, tipo: tipo === 'novo' ? 'novo' : 'proprio' });
  if (error) return falha(error.code === '23505' ? 'Este domínio já está em uso por uma loja da Cashwear.' : 'Não foi possível pedir o domínio. Tente de novo.');
  const c = await certo(banco().from('cobrancas').insert({ loja_id: l.id, tipo: 'dominio', descricao: tipo === 'novo' ? `Domínio ${nome}, 1 ano` : `Ligar o domínio ${nome}`, valor: tipo === 'novo' ? v.dominioNovo : v.dominioProprio, vencimento: somaDias(3) }).select('*').single());
  await emitir(c as Cobranca).catch(e => console.error((e as Error).message)); return { ok: true };
});
const somaDias = (n: number) => new Date(Date.parse(hojeSP()) + n * 864e5).toISOString().slice(0, 10);
const cancelarAbertas = async (loja: string, tipo: string, depoisDe?: string) => {
  let q = banco().from('cobrancas').update({ status: 'cancelada' }).eq('loja_id', loja).eq('tipo', tipo).eq('status', 'aberta'); if (depoisDe) q = q.gt('vencimento', depoisDe);
  for (const c of (await certo(q.select('*'))) as Cobranca[]) if (c.asaas_id) await cancelarCobranca(c.asaas_id);
};
export const removerDominio = async () => comLoja<object>(async l => { const { data } = await banco().from('dominios').select('*').eq('loja_id', l.id).maybeSingle(); if (!data) return { ok: true }; await cancelarAbertas(l.id, 'dominio'); await certo(banco().from('dominios').delete().eq('id', data.id).select('id')); return { ok: true }; });
export const verificarDominio = async () => comLoja<{ pronto: boolean; faltaWww?: boolean }>(async l => {
  const { data } = await banco().from('dominios').select('*').eq('loja_id', l.id).maybeSingle(), d = data as Dominio | null; if (!d || !['dns', 'ativo'].includes(d.status)) return falha('Este domínio ainda não está pronto para ser verificado.');
  const r = await dnsPronto(d.nome); if (r.semServidor) return falha('A Cashwear ainda não informou o endereço do servidor. Fale com o suporte.');
  if (!r.raiz) return { ok: true, pronto: false }; if (d.status !== 'ativo') await certo(banco().from('dominios').update({ status: 'ativo', ativo_em: new Date().toISOString() }).eq('id', d.id).select('id')); return { ok: true, pronto: true, faltaWww: !r.www };
});

/* ---------- encerrar contrato ---------- */
export const encerrar = async (nome: string, motivo: string) => comLoja<{ valor: number }>(async (l, dono) => {
  if (semAcento(String(nome)).trim().toLowerCase() !== semAcento(l.nome).trim().toLowerCase()) return falha('Digite o nome da loja igual ao cadastro.', { nome: 'Digite o nome da loja igual ao cadastro.' });
  const s = await contaSaida(l.id), { data } = await banco().from('lojas').update({ status: 'cancelada', cancelada_em: new Date().toISOString() }).eq('id', l.id).neq('status', 'cancelada').select('id'); if (!data?.length) return falha('O contrato já foi encerrado.');
  await cancelarAbertas(l.id, 'mensalidade', s.desiste ? undefined : hojeSP()); await cancelarAbertas(l.id, 'dominio');
  if (s.desiste) await cancelarAbertas(l.id, 'mensalidade');
  if (s.valor > 0) { const c = await certo(banco().from('cobrancas').insert({ loja_id: l.id, tipo: 'saida', descricao: `Saída no ${s.pagas}º mês`, valor: s.valor, vencimento: somaDias(10) }).select('*').single()); await emitir(c as Cobranca).catch(e => console.error((e as Error).message)); }
  const c = await config(), fim = dataBR(new Date(Date.now() + 30 * 864e5));
  await Promise.all([
    enviarEmail({ para: dono.email, assunto: `Contrato da loja ${l.nome} encerrado`, linhas: ['A loja saiu do ar, como você pediu.', s.desiste ? 'Você saiu dentro dos 7 dias de desistência. Se já pagou, a Cashwear devolve o valor.' : s.valor ? `Pela regra de saída do contrato, falta devolver ${real(s.valor)} do desconto da entrada.` : 'Não há valor de saída a pagar.', `Você tem até ${fim} para baixar produtos, pedidos e clientes no painel.`], botao: { texto: 'Baixar os dados', url: `${ENDERECO()}/painel/assinatura` } }),
    c.empresa_email ? enviarEmail({ para: c.empresa_email, assunto: `Loja encerrada: ${l.nome}`, linhas: [`${h(dono.nome)} encerrou a loja <b>${h(l.nome)}</b>.`, `Valor de saída: ${real(s.valor)}. ${s.desiste ? 'Desistência em 7 dias: devolver o que foi pago.' : ''}`, `Motivo: ${h(String(motivo || 'não informado').slice(0, 1000))}`] }) : null]);
  refresh(); return { ok: true, valor: s.valor };
});
