// Regras que protegem dinheiro e dados: isolamento entre lojas, estoque, preço, avisos falsos, cobrança, suspensão, domínios.
import http from 'node:http';
import { randomUUID } from 'node:crypto';
import { createClient } from '@supabase/supabase-js';
import { EN, SENHA, conf, conta, diz, email, entrar, id, lojaPronta, nova, rodar, sb } from './base.mjs';
const porta = new URL(EN).port || 80, IP = `10.9.${Math.floor(Math.random() * 250)}.${Math.floor(Math.random() * 250)}`;
const pedir = (host, caminho, o = {}) => new Promise((ok, mau) => { const r = http.request({ host: '127.0.0.1', port: porta, path: caminho, method: o.corpo !== undefined ? 'POST' : 'GET', headers: { host, 'x-forwarded-for': o.ip || IP, ...o.cab } }, x => { let t = ''; x.on('data', d => { t += d; }); x.on('end', () => { let j = null; try { j = JSON.parse(t); } catch { /* html */ } ok({ status: x.statusCode, cab: x.headers, texto: t, json: j }); }); }); r.on('error', mau); if (o.corpo !== undefined) r.write(typeof o.corpo === 'string' ? o.corpo : JSON.stringify(o.corpo)); r.end(); });
const uma = async (t, f) => { const { data, error } = await f; if (error) throw new Error(`${t}: ${error.message}`); return data; };
const JOAO = { nome: 'João Pereira', email: `j-${id}@teste.com`, telefone: '21988887777', cpf: '11144477735' }, CASA = { cep: '20040002', rua: 'Rua A', numero: '1', complemento: '', bairro: 'Centro', cidade: 'Rio de Janeiro', uf: 'RJ' };
const FRETE = { proprios: [{ nome: 'Fixo', preco: 1500, prazo: 3, ufs: [] }], retirada: true, servicos: [] }, H = `localhost:${porta}`;
const dias = n => new Date(Date.now() + n * 864e5 - 3 * 36e5).toISOString().slice(0, 10);

await rodar('servidor', async () => {
  const a = await lojaPronta({ nome: 'Loja A', frete: FRETE, recebimento: { pix_chave: '52998224725', pix_nome: 'Marina', pix_cidade: 'São Paulo' } });
  const comprar = (extra = {}, o = {}) => pedir(H, '/api/loja/pedido', { corpo: { loja: a.loja.id, itens: [{ produto_id: a.produtos[0].id, cor: 'Única', tam: 'M', qtd: 1 }], cliente: JOAO, endereco: CASA, envio: 'p-0', pagamento: 'pix_chave', ...extra }, ...o });

  diz('uma loja não enxerga nem altera a outra');
  const outra = await conta('outra'), c = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_CHAVE_PUBLICA, { auth: { persistSession: false } }); await uma('entrar', c.auth.signInWithPassword({ email: outra.mail, password: SENHA }));
  const dona = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_CHAVE_PUBLICA, { auth: { persistSession: false } }); await uma('entrar', dona.auth.signInWithPassword({ email: a.mail, password: SENHA }));
  const anon = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_CHAVE_PUBLICA, { auth: { persistSession: false } });
  for (const t of ['lojas', 'lojistas', 'produtos', 'estoques', 'pedidos', 'contratos', 'cobrancas', 'dominios', 'clientes', 'assinantes', 'lojas_segredos', 'configuracao', 'admins', 'imagens', 'limites', 'visitas']) for (const [q, cli] of [['outra conta', c], ['visitante', anon]]) { const r = await cli.from(t).select('*').limit(5); conf(r.error || r.data.length === 0, `${q} leu ${t}`); }
  for (const t of ['lojas_segredos', 'configuracao', 'admins']) { const r = await dona.from(t).select('*'); conf(r.error || !r.data.length, `a lojista leu ${t}`); }
  conf((await dona.from('lojas').select('id')).data.length === 1, 'a dona não lê a própria loja');
  await dona.from('lojas').update({ status: 'ativa', inicio: '2030-01-01' }).eq('id', a.loja.id); await dona.from('cobrancas').update({ status: 'paga' }).eq('loja_id', a.loja.id); await dona.from('admins').insert({ user_id: a.id }); await dona.from('produtos').update({ preco: 1 }).eq('id', a.produtos[0].id);
  const l1 = await uma('loja', sb.from('lojas').select('inicio').eq('id', a.loja.id).single()), p1 = await uma('produto', sb.from('produtos').select('preco').eq('id', a.produtos[0].id).single()); conf(l1.inicio !== '2030-01-01' && p1.preco === 18990, 'a lojista gravou direto no banco'); conf(!(await uma('adm', sb.from('admins').select('user_id').eq('user_id', a.id))).length, 'a lojista virou administradora');
  for (const [f, x] of [['pagar_cobranca', { p_id: randomUUID(), p_valor: 1, p_forma: 'x' }], ['mudar_pedido', { p_id: randomUUID(), p_status: 'pago' }], ['gerar_cobrancas', {}], ['suspender_atrasadas', {}], ['consumir_limite', { p_chave: 'x', p_max: 1, p_segundos: 1 }]]) conf((await dona.rpc(f, x)).error, `a lojista chamou ${f}`);
  const visita = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_CHAVE_PUBLICA, { auth: { persistSession: false } }); conf((await visita.rpc('sinal')).data === true, 'o sinal de vida não respondeu'); conf((await visita.rpc('gerar_cobrancas')).error && (await visita.from('rotinas').select('*')).error, 'visitante leu o banco');

  diz('compra: preço, estoque e dados inválidos');
  let r = await comprar({ itens: [{ produto_id: a.produtos[0].id, cor: 'Única', tam: 'M', qtd: 1, preco: 1 }], total: 1, frete: 0 }); conf(r.json?.pedido, `pedido recusado: ${r.texto.slice(0, 200)}`); const ped = await uma('pedido', sb.from('pedidos').select('*').eq('token', r.json.pedido).single()); conf(ped.total === 18990 + 1500, `total ${ped.total}`); conf(/^000201/.test(ped.pix_copia || ''), 'sem Pix copia e cola');
  for (const [t, x] of [['quantidade negativa', { itens: [{ produto_id: a.produtos[0].id, cor: 'Única', tam: 'M', qtd: -3 }] }], ['tamanho que não existe', { itens: [{ produto_id: a.produtos[0].id, cor: 'Única', tam: 'XXG', qtd: 1 }] }], ['entrega inventada', { envio: 'sf-99' }], ['cartão sem Mercado Pago', { pagamento: 'cartao' }], ['CPF errado', { cliente: { ...JOAO, cpf: '11111111111' } }], ['sem endereço', { endereco: null }], ['loja que não existe', { loja: randomUUID() }]]) { r = await comprar(x); conf(r.status >= 400 && !r.json?.pedido, `aceitou ${t}: ${r.texto.slice(0, 150)}`); }
  r = await comprar({ envio: 'retirada', endereco: null }); conf(r.json?.pedido, `retirada: ${r.texto}`);
  const varios = await Promise.all(Array.from({ length: 9 }, (_, i) => comprar({ itens: [{ produto_id: a.produtos[1].id, cor: 'Única', tam: 'P', qtd: 1 }] }, { ip: `10.8.0.${i + 1}` }))), bons = varios.filter(x => x.json?.pedido).length; conf(bons === 5, `9 compras ao mesmo tempo com 5 em estoque: passaram ${bons}`);
  conf((await uma('estoque', sb.from('estoques').select('qtd').eq('produto_id', a.produtos[1].id).eq('tam', 'P').single())).qtd === 0, 'estoque final');
  const nums = (await uma('pedidos', sb.from('pedidos').select('numero').eq('loja_id', a.loja.id))).map(x => x.numero); conf(new Set(nums).size === nums.length, 'número de pedido repetido');

  diz('envio de fotos e consultas de fora');
  conf((await pedir(H, '/api/envio', { corpo: '' })).status === 401, 'aceitou foto sem login'); conf((await pedir(H, '/api/envio', { corpo: '', cab: { origin: 'https://mal.com' } })).status === 403, 'aceitou foto de outro site');
  conf((await pedir(H, `/imagens/lojas/../../../.env.local`)).status === 404, 'leu arquivo fora da pasta'); conf((await pedir(H, `/imagens/teste.txt`)).status === 404, 'leu arquivo fora das lojas'); conf((await pedir(H, `/api/loja/pedido/${randomUUID()}`)).status === 404, 'pedido inventado');

  diz('avisos de pagamento falsos');

  r = await pedir(H, `/api/webhooks/mercadopago/${a.loja.id}`, { corpo: { type: 'payment', data: { id: '999' } } }); conf(r.status < 600, 'aviso'); conf((await uma('pedido', sb.from('pedidos').select('status').eq('id', ped.id).single())).status === 'aguardando', 'aviso falso pagou o pedido');
  conf((await pedir(H, '/api/webhooks/asaas', { corpo: { event: 'PAYMENT_RECEIVED', payment: { id: 'pay_1' } } })).status === 401, 'aceitou aviso do Asaas sem token');

  diz('endereços: subdomínio, domínio próprio e certificado');
  conf((await pedir(`${a.slug}.${H}`, '/')).texto.includes('Loja A'), 'subdomínio'); conf((await pedir(`naoexiste${id}.${H}`, '/')).status === 404, 'loja que não existe'); conf((await pedir(`${a.slug}.${H}`, '/sitemap.xml')).texto.includes('/produto/'), 'mapa do site'); conf((await pedir(`${a.slug}.${H}`, '/robots.txt')).texto.includes('Sitemap'), 'robots'); conf((await pedir(`${a.slug}.${H}`, '/painel')).status === 404, 'painel dentro da loja');
  const dom = `moda${id}.com.br`; await uma('domínio', sb.from('dominios').insert({ loja_id: a.loja.id, nome: dom, tipo: 'proprio', status: 'ativo' }).select()); conf((await pedir(dom, '/')).texto.includes('Loja A'), 'domínio próprio'); r = await pedir(`www.${dom}`, '/produtos?x=1'); conf(r.status === 308 && r.cab.location === `https://${dom}/produtos?x=1`, 'www do domínio');
  const cert = async d => (await pedir(H, `/api/dominio/permitido?domain=${d}`)).status; conf((await cert(dom)) === 200 && (await cert(`www.${dom}`)) === 200 && (await cert(`${a.slug}.localhost`)) === 200, 'certificado negado'); conf((await cert('mal.com')) === 404 && (await cert('nada.localhost')) === 404 && (await cert('')) === 404, 'certificado para quem não é cliente');
  await uma('tira', sb.from('dominios').delete().eq('loja_id', a.loja.id));

  diz('pedido não pago vence, mensalidade nova é gerada e loja atrasada sai do ar');
  await uma('vence', sb.from('pedidos').update({ expira_em: new Date(Date.now() - 6e4).toISOString() }).eq('id', ped.id)); const antes = (await uma('estoque', sb.from('estoques').select('qtd').eq('produto_id', a.produtos[0].id).eq('tam', 'M').single())).qtd;
  await uma('início', sb.from('lojas').update({ inicio: dias(-24) }).eq('id', a.loja.id)); // segunda mensalidade vence em poucos dias
  const adm = await conta('chefe', true), p = await nova(); await entrar(p, adm.mail); const rotinas = async () => { await p.goto(`${EN}/admin/sistema`); await p.getByRole('button', { name: 'Rodar agora' }).click(); await p.getByText('Rotinas rodaram').waitFor({ timeout: 25000 }); }; await rotinas();
  conf((await uma('pedido', sb.from('pedidos').select('status').eq('id', ped.id).single())).status === 'cancelado', 'pedido vencido não foi cancelado'); conf((await uma('estoque', sb.from('estoques').select('qtd').eq('produto_id', a.produtos[0].id).eq('tam', 'M').single())).qtd === antes + 1, 'o estoque não voltou');
  const cob = await uma('cobranças', sb.from('cobrancas').select('*').eq('loja_id', a.loja.id).eq('status', 'aberta')); conf(cob.length === 1 && cob[0].numero === 2 && cob[0].valor === 4990, `cobrança gerada: ${JSON.stringify(cob.map(x => [x.numero, x.valor, x.vencimento]))}`); await email(a.mail, 'vence em');
  await rotinas(); conf((await uma('cobranças', sb.from('cobrancas').select('id').eq('loja_id', a.loja.id))).length === 2, 'a rotina repetida criou cobrança em dobro');
  await uma('atraso', sb.from('cobrancas').update({ vencimento: dias(-12) }).eq('id', cob[0].id)); await rotinas(); let st = (await uma('loja', sb.from('lojas').select('status').eq('id', a.loja.id).single())).status; const av = await uma('avisos', sb.from('cobrancas').select('avisos').eq('id', cob[0].id).single()); conf(av.avisos.atraso, 'não avisou do atraso');
  if (st === 'ativa') { await uma('aviso antigo', sb.from('cobrancas').update({ avisos: { atraso: new Date(Date.now() - 5 * 864e5).toISOString() } }).eq('id', cob[0].id)); await rotinas(); st = (await uma('loja', sb.from('lojas').select('status').eq('id', a.loja.id).single())).status; } conf(st === 'suspensa', `loja com 12 dias de atraso: ${st}`);
  conf(!(await pedir(`${a.slug}.${H}`, '/')).texto.includes('Vestido midi'), 'loja suspensa continuou no ar'); conf(!(await comprar()).json?.pedido, 'loja suspensa vendeu');
  await p.goto(`${EN}/admin`); await p.locator('tr', { hasText: '2ª' }).filter({ hasText: 'Loja A' }).first().getByRole('button', { name: 'Recebi' }).click().catch(async () => { await p.goto(`${EN}/admin/lojas/${a.loja.id}`); await p.getByRole('button', { name: 'Recebi' }).first().click(); }); await p.getByRole('button', { name: 'Confirmar pagamento' }).click(); await p.getByText('Pagamento confirmado').waitFor(); conf((await uma('loja', sb.from('lojas').select('status').eq('id', a.loja.id).single())).status === 'ativa', 'pagou e não voltou'); conf((await pedir(`${a.slug}.${H}`, '/')).texto.includes('Vestido midi'), 'loja reativada não abriu');

  diz('lojista não entra na administração nem no pedido alheio');
  const q = await nova(); await entrar(q, a.mail); await q.goto(`${EN}/admin`); conf(!/\/admin/.test(new URL(q.url()).pathname) || !(await q.getByText('Lojas e cobranças').count()), 'lojista abriu a administração'); await q.goto(`${EN}/painel/pedidos/999999`); conf(await q.getByText(/não encontr/i).count(), 'pedido inexistente');
});
