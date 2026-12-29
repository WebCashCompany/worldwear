// Abre todas as telas no computador, no celular e no modo escuro, e confere se nada estoura a largura.
import { CELULAR, EN, conf, conta, diz, entrar, foto, id, lojaPronta, nova, rodar } from './base.mjs';
await rodar('telas', async () => {
  const l = await lojaPronta({ nome: `Moda ${id}`, contato: { email: 'oi@loja.com', whatsapp: '11987654321', instagram: 'loja' }, recebimento: { pix_chave: '52998224725', pix_nome: 'Marina', pix_cidade: 'São Paulo' } }), a = await conta('equipe', true), ruins = [];
  const cabe = async (p, onde) => { const s = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); if (s > 1) ruins.push(`${onde}: ${s}px a mais`); };
  const visita = async (p, t, us, base = EN) => { for (const u of us) { await p.goto(base + u); await p.locator('h1,h2').first().waitFor(); await p.waitForTimeout(250); await cabe(p, `${t}${u}`); await foto(p, `${t}${u.replace(/[/?=]/g, '-')}`, true); } };
  const painel = ['/painel', '/painel/produtos', '/painel/pedidos', '/painel/clientes', '/painel/frete', '/painel/dados', '/painel/dominio', '/painel/assinatura'], loja = ['/', '/produtos', `/produto/${l.produtos[0].slug}`, '/comprar', '/trocas', '/privacidade'], site = ['/', '/entrar', '/criar-conta', '/recuperar', '/termos', '/privacidade'];
  diz('todas as telas'); await Promise.all([
    (async () => { const p = await nova(); await visita(p, 'pc', site); await entrar(p, l.mail); await visita(p, 'pc', painel); await visita(p, 'pc', ['/editor']); })(),
    (async () => { const p = await nova({ ...CELULAR, colorScheme: 'dark' }); await visita(p, 'cel-escuro', site); await entrar(p, l.mail); await visita(p, 'cel-escuro', painel); await visita(p, 'cel-escuro', ['/editor']); })(),
    (async () => { const p = await nova(); await visita(p, 'pc-loja', loja, l.url); const q = await nova(CELULAR); await visita(q, 'cel-loja', loja, l.url); const r = await nova({ ...CELULAR, viewport: { width: 320, height: 640 } }); await visita(r, 'mini-loja', loja, l.url); })(),
    (async () => { const p = await nova(); await entrar(p, a.mail); await visita(p, 'pc', ['/admin', '/admin/sistema', `/admin/lojas/${l.loja.id}`]); const q = await nova(CELULAR); await entrar(q, a.mail); await visita(q, 'cel', ['/admin', '/admin/sistema']); })(),
    (async () => { const p = await nova(), q = await nova(CELULAR), r = await p.request.get(EN + '/'); conf(r.ok(), 'site'); const ms = [...new Set((await (await p.request.get(EN)).text()).match(/id="aba-(\w+)"/g).map(x => x.slice(8, -1)))]; conf(ms.length === 6, `modelos: ${ms}`); for (const m of ms) { await visita(p, 'pc', [`/demo/${m}`]); await visita(q, 'cel', [`/demo/${m}`]); } })(),
  ]);
  conf(!ruins.length, `telas mais largas que o aparelho:\n${ruins.join('\n')}`);
});
