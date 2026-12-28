// Rotas por #nome e tema claro/escuro.
import { $, $$, ico, E } from './dados.js';
const app = $('#app'); let sair = null, vez = 0;
const PAINEL = ['painel', 'pedidos', 'produtos', 'clientes', 'frete', 'dominio', 'assinatura'];
const grupo = r => PAINEL.includes(r) ? 'painel' : r;
async function ir() {
  const r = location.hash.slice(1) || 'inicio', eu = ++vez;
  if (r === 'inicio' && $('.abre', app)) return scrollTo({ top: 0, behavior: 'smooth' });
  if (['modelos', 'preco', 'duvidas'].includes(r) && $('.abre', app)) return $('#' + r)?.scrollIntoView();
  const carrega = PAINEL.includes(r) ? () => import('./painel.js') : { criar: () => import('./cadastro.js'), editor: () => import('./editor.js'), loja: () => import('./vitrine.js') }[r] || (() => import('./site.js'));
  const m = await carrega(); if (eu !== vez) return;
  sair?.(); sair = null; app.innerHTML = ''; app.className = ''; if (!['modelos', 'preco', 'duvidas'].includes(r)) scrollTo(0, 0);
  $$('#proto nav a').forEach(a => a.hash.slice(1) === (r === 'criar' ? 'criar' : grupo(['modelos', 'preco', 'duvidas'].includes(r) ? 'inicio' : r)) ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  sair = await m.montar(app, r) || null; if (['modelos', 'preco', 'duvidas'].includes(r)) $('#' + r)?.scrollIntoView();
}
addEventListener('hashchange', ir);
const escuro = () => { const t = document.documentElement.dataset.theme; return t ? t === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches; };
const bt = $('#tema'), pinta = () => { bt.innerHTML = ico(escuro() ? 'sol' : 'lua'); bt.title = escuro() ? 'Usar modo claro' : 'Usar modo escuro'; };
bt.onclick = () => { const t = escuro() ? 'light' : 'dark'; document.documentElement.dataset.theme = t; try { localStorage.setItem('cashwear-tema', t); } catch { } pinta(); };
new MutationObserver(pinta).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] }); pinta(); ir();
