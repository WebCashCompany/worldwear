import 'server-only';
import { banco, certo } from './banco';
import { ENDERECO, config } from './config';
import { PAGO_ASAAS, asaasLigado, cobrancaAsaas, criarCobranca, pixAsaas } from './asaas';
import { enviarEmail, h } from './email';
import { chavePixValida, pixCopiaECola } from '@/lib/pix';
import { PLANO, comAtraso, dataBR, devolucao, hojeSP, real, type Valores } from '@/lib/regras';
import { qrSvg } from './qr';
import type { Lojista } from './sessao';

export type Cobranca = { id: string; loja_id: string; tipo: 'mensalidade' | 'dominio' | 'saida'; numero: number | null; descricao: string; valor: number; vencimento: string; status: 'aberta' | 'paga' | 'cancelada'; asaas_id: string | null; link: string | null; pago_em: string | null; valor_pago: number | null; forma: string | null; avisos: Record<string, string> };

export async function valoresDaLoja(loja: string): Promise<Valores> {
  const { data } = await banco().from('contratos').select('valores').eq('loja_id', loja).order('assinado_em', { ascending: false }).limit(1).maybeSingle();
  return { ...PLANO, ...(data?.valores as Partial<Valores>) };
}
const donoDe = async (loja: string) => { const l = await certo(banco().from('lojas').select('nome, lojistas(*)').eq('id', loja).single()); return { nome: l.nome as string, lojista: l.lojistas as unknown as Lojista }; };

/** Garante que a cobrança exista no Asaas quando ele estiver ligado. */
export async function emitir(c: Cobranca): Promise<Cobranca> {
  if (c.asaas_id || c.status !== 'aberta' || !(await asaasLigado())) return c;
  const { lojista } = await donoDe(c.loja_id), v = await valoresDaLoja(c.loja_id);
  const a = await criarCobranca(lojista, { ...c, vencimento: c.vencimento < hojeSP() ? hojeSP() : c.vencimento }, v);
  await banco().from('cobrancas').update({ asaas_id: a.id, link: a.link }).eq('id', c.id);
  return { ...c, asaas_id: a.id, link: a.link };
}
export type ComoPagar = { modo: 'asaas' | 'pix' | 'nenhum'; copia: string | null; link: string | null; valor: number };
/** O que mostrar na tela de pagamento da mensalidade. */
export async function comoPagar(c0: Cobranca): Promise<ComoPagar> {
  const v = await valoresDaLoja(c0.loja_id), valor = comAtraso(c0.valor, c0.vencimento, hojeSP(), v);
  try { const c = await emitir(c0); if (c.asaas_id) return { modo: 'asaas', copia: await pixAsaas(c.asaas_id), link: c.link, valor }; } catch (e) { console.error((e as Error).message); }
  const k = await config();
  if (k.pix_chave && k.pix_nome && chavePixValida(k.pix_chave)) return { modo: 'pix', copia: pixCopiaECola({ chave: k.pix_chave, nome: k.pix_nome, cidade: k.pix_cidade || 'BRASIL', valor, id: `CW${c0.id.replace(/-/g, '').slice(0, 18)}` }), link: null, valor };
  return { modo: 'nenhum', copia: null, link: null, valor };
}

/** A mesma informação, já com o QR Code, para o componente de pagamento. */
export async function telaPagar(c: Cobranca) {
  const x = await comoPagar(c);
  return { id: c.id, ...x, qr: x.copia ? await qrSvg(x.copia) : null, descricao: c.descricao, vencimento: dataBR(c.vencimento), whatsapp: (await config()).empresa_whatsapp };
}

export async function receber(id: string, valor: number, forma: string) {
  const c = ((await certo(banco().rpc('pagar_cobranca', { p_id: id, p_valor: valor, p_forma: forma }))) as unknown as Cobranca[])[0];
  if (!c) return null;
  const { nome, lojista } = await donoDe(c.loja_id);
  await enviarEmail({ para: lojista.email, assunto: `Pagamento recebido: ${c.descricao}`, linhas: [`Recebemos ${real(valor)} referentes a ${h(c.descricao)}.`, ...(c.numero === 1 ? [`A loja <b>${h(nome)}</b> está no ar.`] : [])], botao: { texto: 'Abrir o painel', url: `${ENDERECO()}/painel` } });
  return c;
}
/** Consulta o Asaas antes de confirmar: o aviso recebido só diz qual cobrança olhar. */
export async function conferirCobranca(asaasId: string) {
  const { data } = await banco().from('cobrancas').select('*').eq('asaas_id', asaasId).maybeSingle();
  const c = data as Cobranca | null; if (!c || c.status !== 'aberta') return c?.status === 'paga';
  const a = await cobrancaAsaas(asaasId);
  if (!a || a.referencia !== c.id || !PAGO_ASAAS.includes(a.status) || a.valor < c.valor) return false;
  return !!(await receber(c.id, a.valor, `Asaas ${a.forma}`.trim()));
}

/** Uma vez por hora: cria as próximas cobranças, avisa por e-mail e suspende quem passou do prazo. */
export async function rotinaCobrancas() {
  const criadas = await certo(banco().rpc('gerar_cobrancas')) as unknown as number, hoje = hojeSP();
  const abertas = await certo(banco().from('cobrancas').select('*').eq('status', 'aberta').order('vencimento').limit(1000)) as Cobranca[];
  for (const c0 of abertas) {
    try {
      const c = await emitir(c0); if (c.asaas_id && (await conferirCobranca(c.asaas_id))) continue;
      const dias = Math.round((Date.parse(hoje) - Date.parse(c.vencimento)) / 864e5), { nome, lojista } = await donoDe(c.loja_id), v = await valoresDaLoja(c.loja_id);
      const aviso = dias >= 7 && !c.avisos.atraso ? 'atraso' : dias >= 1 && !c.avisos.venceu && !c.avisos.atraso ? 'venceu' : dias < 0 && dias >= -10 && !c.avisos.criada && (c.numero || 2) > 1 ? 'criada' : '';
      if (!aviso) continue;
      const limite = dataBR(new Date(Date.parse(c.vencimento) + (v.diasSuspensao + 1) * 864e5).toISOString().slice(0, 10)), agora = comAtraso(c.valor, c.vencimento, hoje, v);
      const t = { criada: [`${c.descricao}: ${real(c.valor)}, vence em ${dataBR(c.vencimento)}`, `A próxima cobrança da loja <b>${h(nome)}</b> já está disponível: ${real(c.valor)}, com vencimento em ${dataBR(c.vencimento)}.`], venceu: [`${c.descricao} venceu em ${dataBR(c.vencimento)}`, `Ainda não vimos o pagamento de ${h(c.descricao)}. Com multa e juros, o valor de hoje é ${real(agora)}.`],
        atraso: [`Aviso: a loja ${nome} pode ser suspensa`, `${h(c.descricao)} está vencida há ${dias} dias. Se não for paga, a loja sai do ar a partir de ${c.tipo === 'mensalidade' ? limite : 'uma nova verificação'}. O valor de hoje é ${real(agora)}. Os seus dados ficam guardados.`] }[aviso]!;
      if (c.tipo !== 'mensalidade' && aviso === 'atraso') continue;
      if (await enviarEmail({ para: lojista.email, assunto: t[0], linhas: [t[1]], botao: { texto: 'Pagar agora', url: `${ENDERECO()}/painel/assinatura` } }))
        await banco().from('cobrancas').update({ avisos: { ...c.avisos, [aviso]: new Date().toISOString() } }).eq('id', c.id);
    } catch (e) { console.error('Cobrança', c0.id, (e as Error).message); }
  }
  const suspensas = await certo(banco().rpc('suspender_atrasadas')) as unknown as { id: string; nome: string }[];
  for (const l of suspensas) { const { lojista } = await donoDe(l.id); await enviarEmail({ para: lojista.email, assunto: `A loja ${l.nome} foi suspensa`, linhas: ['A mensalidade passou de 10 dias de atraso e a loja saiu do ar. Produtos, pedidos e clientes continuam guardados. Ela volta assim que o pagamento cair.'], botao: { texto: 'Pagar e reativar', url: `${ENDERECO()}/painel/assinatura` } }); }
  return { criadas, abertas: abertas.length, suspensas: suspensas.length };
}

/** Quanto seria devolvido hoje. Nos 7 primeiros dias vale o direito de desistência. */
export async function contaSaida(loja: string) {
  const [v, pagas, k] = await Promise.all([valoresDaLoja(loja), banco().from('cobrancas').select('id', { count: 'exact', head: true }).eq('loja_id', loja).eq('tipo', 'mensalidade').eq('status', 'paga'), banco().from('contratos').select('assinado_em').eq('loja_id', loja).order('assinado_em', { ascending: false }).limit(1).maybeSingle()]);
  const desiste = !!k.data && Date.now() - Date.parse(k.data.assinado_em) <= 7 * 864e5; return { pagas: pagas.count || 0, desiste, valor: desiste ? 0 : devolucao(pagas.count || 0, v) };
}
