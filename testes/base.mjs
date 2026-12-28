// Ferramentas comuns dos testes de navegador. Precisam do banco local, dos serviços falsos (testes/servicos-falsos.mjs) e do sistema ligados.
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync } from 'node:fs';
import { createClient } from '@supabase/supabase-js';
const { chromium } = createRequire(import.meta.url)('playwright');
try { for (const l of readFileSync(new URL('../.env.local', import.meta.url), 'utf8').split('\n')) { const [, k, v] = l.match(/^(\w+)=(.*)$/) || []; if (k) process.env[k] ??= v; } } catch { /* usa só o ambiente */ }
if (!/127\.0\.0\.1|localhost/.test(process.env.SUPABASE_URL || '')) throw new Error('Os testes criam lojas de mentira: só rodam no banco local.');
export const EN = process.env.ENDERECO || 'http://localhost:3000', FALSO = 'http://127.0.0.1:4010', MAIL = 'http://127.0.0.1:54324', TELAS = process.env.TELAS || '/tmp/telas', id = Math.random().toString(36).slice(2, 8), SENHA = 'senha-forte-1';
export const sb = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_CHAVE_SECRETA, { auth: { persistSession: false } });
const IP = `10.${[1, 2, 3].map(() => Math.floor(Math.random() * 250)).join('.')}`; // cada rodada conta como um visitante novo
mkdirSync(TELAS, { recursive: true });
const b = await chromium.launch(), erros = []; let passo = '';
export const diz = t => { passo = t; console.log(`- ${t}`); }, conf = (c, t) => { if (!c) throw new Error(t); };
export const nova = async (o = {}) => { const c = await b.newContext({ extraHTTPHeaders: { 'x-forwarded-for': IP }, locale: 'pt-BR', timezoneId: 'America/Sao_Paulo', viewport: { width: 1280, height: 900 }, ...o }), p = await c.newPage(); p.setDefaultTimeout(9000); p.on('pageerror', e => erros.push(`[${passo}] ${e.message}`)); p.on('console', m => m.type() === 'error' && !/WebGL|404 \(Not Found\)|favicon/.test(m.text()) && erros.push(`[${passo}] ${m.text().slice(0, 300)}`)); return p; };
export const CELULAR = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true };
export const foto = (p, n, cheia = false) => p.screenshot({ path: `${TELAS}/${n}.png`, fullPage: cheia });
export const falso = c => fetch(FALSO + c, { method: 'POST' }).then(r => r.json()), estado = () => fetch(`${FALSO}/estado`).then(r => r.json());
export const email = async (para, assunto) => { for (let i = 0; i < 40; i++) { const l = (await (await fetch(`${MAIL}/api/v1/search?query=${encodeURIComponent(`to:"${para}"`)}`)).json()).messages || [], m = l.find(x => !assunto || x.Subject.includes(assunto)); if (m) return (await fetch(`${MAIL}/api/v1/message/${m.ID}`)).json(); await new Promise(r => setTimeout(r, 300)); } throw new Error(`E-mail não chegou: ${para} ${assunto || ''}`); };
export const codigo = m => (m.Text + m.HTML).match(/\b\d{6,8}\b/)[0];
export const entrar = async (p, mail) => { await p.goto(`${EN}/entrar`); await p.getByLabel('E-mail').fill(mail); await p.getByLabel('Senha', { exact: true }).fill(SENHA); await p.getByRole('button', { name: 'Entrar' }).click(); await p.waitForURL(/painel|admin|primeiro-acesso/); };
const ok = r => { if (r.error) throw new Error(r.error.message); return r.data; };
export const conta = async (nome, admin = false) => { const mail = `${nome}-${id}@teste.com`, u = ok(await sb.auth.admin.createUser({ email: mail, password: SENHA, email_confirm: true })).user; if (admin) ok(await sb.from('admins').insert({ user_id: u.id })); return { mail, id: u.id }; };
/** Cria uma loja no ar, direto no banco, com dono, contrato pago e peças. */
export async function lojaPronta({ nome = 'Loja', modelo = 'essencial', pecas = 4, contato = {}, ...extra } = {}) {
  const dona = await conta('dona'), slug = `loja${id}`, F = [['Vestido midi Lívia', 'Vestidos', 18990, 'vestido-vermelho', '#c4122f'], ['Jaqueta Noite', 'Casacos', 25990, 'jaqueta-preto', '#26222a'], ['Calça reta Clara', 'Calças', 15990, 'calca-jeans', '#6d86ab'], ['Camiseta Sol', 'Camisetas', 7990, 'camiseta-branco', '#f4f1ee'], ['Bolsa Cru', 'Acessórios', 13990, 'bolsa-cru', '#e8dcc6'], ['Bermuda Areia', 'Calças', 9990, 'bermuda-areia', '#d8c7ac']];
  ok(await sb.from('lojistas').insert({ id: dona.id, email: dona.mail, tipo: 'cpf', nome: 'Marina de Souza', cpf: '52998224725', nascimento: '1990-05-10', telefone: '11987654321', cep: '01310100', rua: 'Avenida Paulista', numero: '900', bairro: 'Bela Vista', cidade: 'São Paulo', uf: 'SP' }));
  const config = { nome, modelo, tema: 'claro', cor: null, fonte: 'hanken', canto: 0, cab: 'centro', logo: null, secoes: [{ id: 's1', tipo: 'capa', variante: 'foto', titulo: 'Chegou a coleção nova', texto: 'Peças para o ano todo', botao: 'Ver peças', imagem: '/fotos/look-1.webp' }, { id: 's2', tipo: 'produtos', titulo: 'Novidades', qtd: 8, estilo: 'simples' }, { id: 's3', tipo: 'beneficios' }, { id: 's4', tipo: 'novidades', titulo: 'Receba as novidades', texto: '', botao: 'Quero receber' }] };
  const hoje = new Date().toISOString().slice(0, 10), loja = ok(await sb.from('lojas').insert({ lojista_id: dona.id, nome, slug, status: 'ativa', rascunho: config, publicado: config, inicio: hoje, contato, ...extra }).select('*').single());
  ok(await sb.from('contratos').insert({ loja_id: loja.id, lojista_id: dona.id, versao: '1.0', texto: '<h2>Contrato</h2>', valores: { entrada: 4990, cheio: 19690, depois: 15999, mesesEntrada: 3, meses: 12, dominioNovo: 9900, dominioProprio: 2900, multaAtraso: 2, jurosMes: 1, diasSuspensao: 10 }, hash: 'x', nome_assinado: 'Marina de Souza' }));
  ok(await sb.from('cobrancas').insert({ loja_id: loja.id, tipo: 'mensalidade', numero: 1, descricao: '1ª mensalidade', valor: 4990, vencimento: hoje, status: 'paga', pago_em: new Date().toISOString(), valor_pago: 4990, forma: 'teste' }));
  const produtos = pecas ? ok(await sb.from('produtos').insert(F.slice(0, pecas).map(([n, c, preco, f, hex]) => ({ loja_id: loja.id, slug: n.normalize('NFD').replace(/[^\w ]/g, '').toLowerCase().replace(/ /g, '-'), nome: n, categoria: c, preco, peso: 350, comprimento: 30, largura: 24, altura: 5, tamanhos: ['P', 'M', 'G'], cores: [{ nome: 'Única', hex, fotos: [`/fotos/${f}.webp`] }], descricao: 'Peça de teste.' }))).select('*')) : [];
  if (pecas) ok(await sb.from('estoques').upsert(produtos.flatMap(x => x.tamanhos.map(tam => ({ produto_id: x.id, cor: 'Única', tam, qtd: 5 })))));
  return { ...dona, loja, produtos, slug, url: EN.replace('://', `://${slug}.`) };
}
/** Roda o roteiro, guarda a tela se falhar e lista qualquer erro que apareceu no navegador. */
export async function rodar(nome, f) {
  try { await f(); } catch (x) { console.error(`\nFALHOU em "${passo}": ${x.message}`); for (const [i, c] of b.contexts().entries()) for (const [j, q] of c.pages().entries()) await q.screenshot({ path: `${TELAS}/falha-${nome}-${i}-${j}.png` }).catch(() => {}); process.exitCode = 1; }
  if (erros.length) { console.log(`\nErros no navegador:\n${[...new Set(erros)].join('\n')}`); process.exitCode = 1; } else console.log(`${nome}: nenhum erro no navegador`); await b.close();
}
