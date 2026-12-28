// Motor da loja pública: o mesmo código desenha a loja real, a prévia do editor e as miniaturas do site.
import { $, $$, E, esc, real, ico, MODELOS, FONTES, sobre, contraste, cotar, mascara, salvar, avisar, menosMovimento, temWebGL, totalEstoque, rgb, hex } from './dados.js';

export function paleta(loja, escuro) {
  const m = MODELOS[loja.modelo], p = { ...m[escuro ? 'escuro' : 'claro'] };
  if (loja.cor) { p.cor = loja.cor; if (escuro && contraste(p.cor, p.fundo) < 3) { let c = rgb(p.cor); for (let i = 0; i < 12 && contraste(hex(...c), p.fundo) < 3.2; i++) c = c.map(v => v + (255 - v) * .14); p.cor = hex(...c); } }
  p.sobre = sobre(p.cor); return p;
}
export const lojaEscura = l => l.tema === 'escuro' || (l.tema === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches);
const pegar = id => E.produtos.find(p => p.id === id && p.ativo) || E.produtos.find(p => p.ativo);
const img = (n, alt = '') => `<img src="${esc(n.includes('/') || n.startsWith('data:') ? n : `fotos/${n}.webp`)}" alt="${esc(alt)}" loading="lazy" decoding="async">`;
const parc = v => { const n = Math.min(6, Math.floor(v / 30)); return n > 1 ? `${n}x de ${real(v / n)}` : ''; };
const noPix = v => v * (1 - E.regras.pix / 100);
export const marcaLoja = l => l.logo ? `<img class="lj-logo" src="${esc(l.logo)}" alt="${esc(l.nome)}">` : `<span class="lj-nome">${esc(l.nome || 'Sua loja')}</span>`;

function cartao(p, estilo) {
  const fora = totalEstoque(p) === 0;
  return `<article class="lj-card ${estilo}"><button class="lj-foto" data-lj="produto" data-id="${p.id}" aria-label="Ver ${esc(p.nome)}">${img(p.cores[0].foto, p.nome)}${p.verso ? `<img class="verso" src="${esc(p.verso)}" alt="" loading="lazy">` : ''}${fora ? '<em>Esgotado</em>' : p.de ? `<em>${Math.round((1 - p.preco / p.de) * 100)}% off</em>` : ''}</button>
  <div class="lj-info"><h3><button data-lj="produto" data-id="${p.id}">${esc(p.nome)}</button></h3><p class="lj-preco">${p.de ? `<s>${real(p.de)}</s> ` : ''}<b>${real(p.preco)}</b></p>${estilo === 'simples' || estilo === 'compacto' ? `<p class="lj-mini">${E.regras.pix ? `${real(noPix(p.preco))} no Pix` : ''}${parc(p.preco) ? `<br>${parc(p.preco)} sem juros` : ''}</p>` : ''}
  <p class="lj-bolas">${p.cores.length > 1 ? p.cores.map(c => `<i style="background:${esc(c.hex)}" title="${esc(c.nome)}"></i>`).join('') : ''}</p></div></article>`;
}
const cats = () => [...new Set(E.produtos.filter(p => p.ativo).map(p => p.cat))];
const fotoCat = c => E.produtos.find(p => p.ativo && p.cat === c)?.cores[0].foto;

const R = {
  aviso: s => `<div class="lj-aviso">${esc(s.texto)}</div>`,
  capa(s) {
    const t = `<h1>${esc(s.titulo)}</h1>${s.texto ? `<p>${esc(s.texto)}</p>` : ''}`, bt = `<button class="lj-bt" data-lj="${s.variante === 'drop' ? 'produto' : 'rolar'}" data-id="${s.produto || ''}">${esc(s.botao)}</button>`;
    if (s.variante === 'editorial') return `<div class="lj-ed"><div class="lj-ed-t">${t}${bt}</div><div class="lj-ed-f">${img(s.imagem)}</div></div>`;
    if (s.variante === 'drop') { const p = pegar(s.produto); return `<div class="lj-drop"><div class="lj-3d" data-tres="giro" data-id="${p?.id}">${p ? img(p.cores[0].foto, p.nome) : ''}</div><div class="lj-drop-t">${t}<div class="lj-conta" data-conta aria-label="Tempo até o lançamento"><span><b>02</b>dias</span><span><b>14</b>horas</span><span><b>36</b>min</span><span><b>00</b>seg</span></div>${bt}</div></div>`; }
    if (s.variante === 'podio') { const p = pegar(s.lista?.[0] || 1); return `<div class="lj-podio" data-tres="palco" data-lista="${(s.lista || []).join(',')}"><div class="lj-salao" aria-hidden="true"><i></i></div>${p ? img(p.cores[0].foto, p.nome) : ''}<h1 class="so-leitor">${esc(s.titulo)}</h1>
      <div class="lj-podio-t"><h2 data-p="nome">${esc(p?.nome)}</h2><p data-p="preco">${real(p?.preco || 0)}</p><button class="lj-bt" data-lj="produto" data-p="ver" data-id="${p?.id}">${esc(s.botao)}</button></div>
      <div class="lj-podio-c"><div class="lj-cores" data-p="cores">${p?.cores.map((c, i) => `<button data-lj="pcor" data-i="${i}" aria-pressed="${!i}" aria-label="${esc(c.nome)}" style="--c:${esc(c.hex)}"></button>`).join('')}</div></div>
      <div class="lj-podio-n"><button data-lj="pant" aria-label="Peça anterior">${ico('esq')}</button><button data-lj="pprox" aria-label="Próxima peça">${ico('dir')}</button></div></div>`; }
    if (s.variante === 'mosaico') return `<div class="lj-mos">${cats().slice(0, 5).map((c, i) => `<button data-lj="cat" data-cat="${esc(c)}">${img(fotoCat(c))}<span>${i ? esc(c) : `<b>${esc(s.titulo)}</b>${esc(c)}`}</span></button>`).join('')}</div>`;
    return `<div class="lj-ft"><div class="lj-ft-t">${t}${bt}</div>${img(s.imagem)}</div>`;
  },
  categorias: s => `<div class="lj-dentro"><h2>${esc(s.titulo)}</h2><div class="lj-cats">${cats().map(c => `<button data-lj="cat" data-cat="${esc(c)}"><i>${img(fotoCat(c))}</i>${esc(c)}</button>`).join('')}</div></div>`,
  produtos(s, ctx) {
    let l = E.produtos.filter(p => p.ativo); const f = ctx.filtro; const usa = s.filtros || ctx.primeira === s.id;
    if (usa && f.cat) l = l.filter(p => p.cat === f.cat); if (usa && f.busca) { const b = f.busca.toLowerCase(); l = l.filter(p => (p.nome + ' ' + p.cat + ' ' + p.cores.map(c => c.nome).join(' ')).toLowerCase().includes(b)); }
    if (usa && f.ordem) l = [...l].sort((a, b) => f.ordem === 'menor' ? a.preco - b.preco : b.preco - a.preco);
    if (!(usa && (f.cat || f.busca))) l = l.slice(s.inicio || 0).concat(s.inicio ? l.slice(0, s.inicio) : []).slice(0, s.qtd);
    const barra = s.filtros || (usa && (f.cat || f.busca)) ? `<div class="lj-filtros"><button data-lj="cat" data-cat="" aria-pressed="${!f.cat}">Tudo</button>${cats().map(c => `<button data-lj="cat" data-cat="${esc(c)}" aria-pressed="${f.cat === c}">${esc(c)}</button>`).join('')}<select data-lj-ordem aria-label="Ordenar"><option value="">Mais relevantes</option><option value="menor" ${f.ordem === 'menor' ? 'selected' : ''}>Menor preço</option><option value="maior" ${f.ordem === 'maior' ? 'selected' : ''}>Maior preço</option></select></div>` : '';
    return `<div class="lj-dentro" ${usa ? 'data-alvo' : ''}><h2>${esc(f.cat && usa ? f.cat : s.titulo)}</h2>${barra}${l.length ? `<div class="lj-grade ${esc(s.estilo)}">${l.map(p => cartao(p, s.estilo)).join('')}</div>` : `<p class="lj-vazio">${E.produtos.length ? 'Nenhuma peça com esse filtro. <button data-lj="cat" data-cat="">Ver todas</button>' : 'Os produtos cadastrados no painel aparecem aqui.'}</p>`}</div>`;
  },
  destaque: s => `<div class="lj-dest"><div class="lj-dest-f">${img(s.imagem)}</div><div class="lj-dest-t"><h2>${esc(s.titulo)}</h2><p>${esc(s.texto)}</p><button class="lj-bt" data-lj="rolar">${esc(s.botao)}</button></div></div>`,
  faixa: s => `<div class="lj-faixa">${esc(s.texto)}</div>`,
  beneficios: () => `<div class="lj-dentro"><ul class="lj-bens"><li>${ico('caixa', 26)}<b>Envio para todo o Brasil</b><span>${E.regras.gratis ? `Grátis acima de ${real(E.regras.gratis)}` : 'Calcule pelo CEP'}</span></li><li>${ico('pix', 26)}<b>${E.regras.pix ? `${E.regras.pix}% de desconto no Pix` : 'Pague com Pix'}</b><span>Ou em até 6x no cartão</span></li><li>${ico('troca', 26)}<b>7 dias para desistir</b><span>Contados do recebimento</span></li></ul></div>`,
  novidades: s => `<div class="lj-news"><div><h2>${esc(s.titulo)}</h2><p>${esc(s.texto)}</p></div><form data-lj-news><label class="so-leitor" for="news-${s.id}">E-mail</label><input id="news-${s.id}" type="email" placeholder="seu@email.com" required><button class="lj-bt">Cadastrar</button></form></div>`,
};
const alturaPadrao = 'lj-sec';

export function criarLoja(el, { loja, modo = 'real', aoSelecionar, sel } = {}) {
  const ctx = { filtro: { cat: '', busca: '', ordem: '' }, vista: 'home', prod: null, cor: 0, tam: '', cep: '', carrinho: [], aberto: false, passo: 'sacola', frete: 0, tres: [], relogio: 0, primeira: null };
  const vivo3d = modo !== 'mini' && temWebGL();
  let L = loja, selec = sel;
  const linhas = () => ctx.carrinho.map(c => ({ ...c, p: E.produtos.find(p => p.id === c.id) })).filter(c => c.p);
  const sub = () => linhas().reduce((a, c) => a + c.p.preco * c.q, 0), peso = () => linhas().reduce((a, c) => a + c.p.peso * c.q, 0);
  const opcoes = () => { const o = cotar(ctx.cep, peso()); return o && o.map((x, i) => ({ ...x, preco: i === 0 && E.regras.gratis && sub() >= E.regras.gratis ? 0 : x.preco })); };

  const topo = () => `<header class="lj-topo ${esc(L.cab)}"><button class="lj-marca" data-lj="inicio" aria-label="Início">${marcaLoja(L)}</button>${L.cab === 'busca' ? `<label class="lj-busca">${ico('busca')}<input data-lj-busca type="search" placeholder="Buscar peça ou cor" aria-label="Buscar" value="${esc(ctx.filtro.busca)}"></label>` : `<nav>${cats().slice(0, 5).map(c => `<button data-lj="cat" data-cat="${esc(c)}">${esc(c)}</button>`).join('')}</nav>`}<button class="lj-sac" data-lj="sacola" aria-label="Sacola">${ico('sacola', 22)}<b data-n>${ctx.carrinho.reduce((a, c) => a + c.q, 0) || ''}</b></button></header>`;
  const rodape = () => `<footer class="lj-pe"><div>${marcaLoja(L)}<p>${esc(L.slug || 'sualoja')}.cashwear.com.br</p></div><nav>${cats().map(c => `<button data-lj="cat" data-cat="${esc(c)}">${esc(c)}</button>`).join('')}</nav><p>Pix, cartão e boleto<br>Envio pelos Correios e transportadoras</p></footer>`;

  function paginaProduto() {
    const p = ctx.prod, c = p.cores[ctx.cor] || p.cores[0]; const op = ctx.cep && cotar(ctx.cep, p.peso);
    return `<div class="lj-pp"><div class="lj-pp-f"><div class="lj-visor" data-visor>${img(c.foto, `${p.nome}, ${c.nome}`)}</div>${p.peca && vivo3d ? `<button class="lj-ver3d" data-lj="ver3d">${ico('cubo')}Girar em 3D</button>` : ''}</div>
    <div class="lj-pp-t"><button class="lj-volta" data-lj="inicio">${ico('esq', 16)}Voltar</button><h1>${esc(p.nome)}</h1><p class="lj-preco g">${p.de ? `<s>${real(p.de)}</s> ` : ''}<b>${real(p.preco)}</b></p><p class="lj-mini">${E.regras.pix ? `${real(noPix(p.preco))} no Pix` : ''}${parc(p.preco) ? ` ou ${parc(p.preco)} sem juros` : ''}</p>
    <fieldset><legend>${esc(p.nomeCor)}: <span data-cornome>${esc(c.nome)}</span></legend><div class="lj-cores">${p.cores.map((x, i) => `<button data-lj="cor" data-i="${i}" aria-pressed="${i === ctx.cor}" aria-label="${esc(x.nome)}" style="--c:${esc(x.hex)}"></button>`).join('')}</div></fieldset>
    <fieldset><legend>${esc(p.nomeTam)}</legend><div class="lj-tams" data-tams>${tamanhos()}</div></fieldset>
    <button class="lj-bt cheio" data-lj="adicionar">Adicionar à sacola</button><p class="lj-erro" data-erro role="alert"></p>
    <form class="lj-cep" data-lj-cep><label for="cep-pp">Calcular frete</label><div><input id="cep-pp" inputmode="numeric" placeholder="00000-000" value="${esc(ctx.cep)}"><button>Calcular</button></div></form><ul class="lj-fretes" data-fretes>${op ? op.map(o => `<li><b>${o.nome}</b><span>até ${o.dias} dias úteis</span><b>${real(o.preco)}</b></li>`).join('') : ''}</ul>
    <p class="lj-desc">${esc(p.desc)}</p></div></div>`;
  }
  const tamanhos = () => { const p = ctx.prod, c = p.cores[ctx.cor] || p.cores[0]; return p.tamanhos.map(t => { const q = +p.estoque[c.nome + '|' + t] || 0; return `<button data-lj="tam" data-t="${esc(t)}" aria-pressed="${ctx.tam === t}" ${q ? '' : 'disabled'} title="${q ? `${q} em estoque` : 'Esgotado'}">${esc(t)}</button>`; }).join(''); };

  function gaveta() {
    const ls = linhas(), s = sub(), op = opcoes(), fr = op?.[ctx.frete], falta = E.regras.gratis - s;
    if (ctx.passo === 'feito') return `<div class="lj-gav"><header><h2>Pedido feito</h2><button data-lj="fechar" aria-label="Fechar">${ico('fecha')}</button></header><div class="lj-feito">${ico('certo', 44)}<h3>Pedido nº ${ctx.num}</h3><p>O pagamento foi simulado e o pedido já aparece no painel da loja, pronto para gerar a etiqueta.</p><a class="lj-bt" href="#pedidos">Ver no painel</a></div></div>`;
    return `<div class="lj-gav"><header><h2>${ctx.passo === 'pagar' ? 'Finalizar compra' : 'Sacola'}</h2><button data-lj="fechar" aria-label="Fechar">${ico('fecha')}</button></header>
    ${!ls.length ? `<div class="lj-feito">${ico('sacola', 44)}<h3>Sua sacola está vazia</h3><button class="lj-bt" data-lj="fechar">Escolher peças</button></div>` : ctx.passo === 'pagar' ? `<form class="lj-pagar" data-lj-pagar><p>${real(s)} em peças, ${fr.preco ? real(fr.preco) : 'grátis'} de frete (${fr.nome}).</p><label>Nome de quem recebe<input id="ck-nome" name="nome" required autocomplete="off" value="Cliente de teste"></label><fieldset><legend>Pagamento</legend><label class="op"><input type="radio" name="pg" value="pix" checked>Pix ${E.regras.pix ? `<b>${real(s * (1 - E.regras.pix / 100) + fr.preco)}</b>` : `<b>${real(s + fr.preco)}</b>`}</label><label class="op"><input type="radio" name="pg" value="cartao">Cartão <b>${real(s + fr.preco)}</b></label></fieldset><button class="lj-bt cheio">Pagar (simulação)</button><button type="button" class="lj-volta" data-lj="voltasac">${ico('esq', 16)}Voltar à sacola</button></form>`
      : `<ul class="lj-itens">${ls.map((c, i) => `<li>${img(c.foto)}<div><b>${esc(c.p.nome)}</b><span>${esc(c.cor)}, ${esc(c.tam)}</span><div class="lj-qt"><button data-lj="menos" data-i="${i}" aria-label="Diminuir">−</button><span>${c.q}</span><button data-lj="mais" data-i="${i}" aria-label="Aumentar">+</button></div></div><b>${real(c.p.preco * c.q)}</b></li>`).join('')}</ul>
      <div class="lj-res">${E.regras.gratis ? `<p class="lj-gratis">${falta > 0 ? `Faltam ${real(falta)} para o frete grátis` : 'Frete econômico grátis'}<i style="--v:${Math.min(100, s / E.regras.gratis * 100)}%"></i></p>` : ''}
      <form class="lj-cep" data-lj-cep><label for="cep-sc">CEP de entrega</label><div><input id="cep-sc" inputmode="numeric" placeholder="00000-000" value="${esc(ctx.cep)}"><button>Calcular</button></div></form>
      ${op ? `<div class="lj-ops">${op.map((o, i) => `<label><input type="radio" name="fr" data-lj-frete="${i}" ${i === ctx.frete ? 'checked' : ''}>${o.nome}<span>até ${o.dias} dias úteis</span><b>${o.preco ? real(o.preco) : 'Grátis'}</b></label>`).join('')}</div>` : ''}
      <p class="lj-tot">Total <b>${real(s + (fr?.preco || 0))}</b></p><button class="lj-bt cheio" data-lj="ircheck" ${op ? '' : 'disabled'}>${op ? 'Finalizar compra' : 'Informe o CEP para continuar'}</button></div>`}</div>`;
  }
  const abrirGav = () => { const g = $('.lj-cobre', el); ctx.aberto = true; g.innerHTML = gaveta(); g.inert = false; if (g.showModal && !g.open) { g.oncancel = e => { e.preventDefault(); fechar(); }; g.showModal(); } g.classList.add('abre'); };
  const fechar = () => { ctx.aberto = false; const g = $('.lj-cobre', el); g.classList.remove('abre'); g.inert = true; if (g.open) g.close(); if (ctx.passo === 'feito') ctx.passo = 'sacola'; };
  const contar = () => $$('[data-n]', el).forEach(n => n.textContent = ctx.carrinho.reduce((a, c) => a + c.q, 0) || '');

  function limpar3d() { ctx.tres.forEach(t => t.destruir()); ctx.tres = []; clearInterval(ctx.relogio); }
  let vez = 0;
  async function ligar3d() {
    const eu = vez; const alvos = $$('[data-tres]', el); if (!alvos.length || !vivo3d) return;
    const m = await import('./cenas.js').catch(() => null); if (!m || eu !== vez) return;
    for (const a of alvos) {
      const op = { escuro: lojaEscura(L), pal: paleta(L, lojaEscura(L)), parado: menosMovimento() };
      try {
        if (a.dataset.tres === 'giro') { const p = pegar(+a.dataset.id); if (p?.peca) { const t = await m.montarGiro(a, { peca: p.peca, cor: p.cores[0].hex, cores: p.cores.map(c => c.hex), estampa: p.estampa, ...op }); eu === vez ? ctx.tres.push(t) : t.destruir(); } }
        else { const lista = (a.dataset.lista || '').split(',').map(n => E.produtos.find(p => p.id === +n && p.ativo && p.peca)).filter(Boolean); if (lista.length) { const t = await m.montarPalco(a, { lista, fonte: FONTES[L.fonte][1], ...op, aoTrocar: p => { $('[data-p=nome]', a).textContent = p.nome; $('[data-p=preco]', a).textContent = real(p.preco); $('[data-p=ver]', a).dataset.id = p.id; $('[data-p=cores]', a).innerHTML = p.cores.map((c, i) => `<button data-lj="pcor" data-i="${i}" aria-pressed="${!i}" aria-label="${esc(c.nome)}" style="--c:${esc(c.hex)}"></button>`).join(''); } }); if (eu === vez) { ctx.tres.push(t); ctx.palco = t; } else t.destruir(); } }
      } catch (e) { console.warn('3D indisponível', e); }
    }
  }
  function contar_regressiva() {
    const c = $('[data-conta]', el); if (!c || modo === 'mini') return; const fim = Date.now() + (2 * 86400 + 14 * 3600 + 36 * 60) * 1000;
    const f = () => { let s = Math.max(0, Math.round((fim - Date.now()) / 1000)); const v = [Math.floor(s / 86400), Math.floor(s / 3600) % 24, Math.floor(s / 60) % 60, s % 60]; $$('b', c).forEach((b, i) => b.textContent = String(v[i]).padStart(2, '0')); }; f(); ctx.relogio = setInterval(f, 1000);
  }
  function estilo() {
    const esc_ = lojaEscura(L), p = paleta(L, esc_), f = FONTES[L.fonte] || FONTES.onest;
    el.className = `loja m-${L.modelo} ${modo} ${esc_ ? 'esc' : 'cla'}`;
    el.style.cssText = `--fundo:${p.fundo};--sup:${p.sup};--texto:${p.texto};--cor:${p.cor};--sobre:${p.sobre};--r:${L.canto}px;--tit:${f[1]};color-scheme:${esc_ ? 'dark' : 'light'}`;
    let st = $('style', el); if (!st) { st = document.createElement('style'); el.prepend(st); } el.dataset.f = L.fonte; st.textContent = `.loja[data-f="${L.fonte}"] :is(h1,h2,.lj-nome,.lj-faixa,.lj-conta b){font-family:${f[1]};${f[2]}}`;
  }
  function desenhar({ manter } = {}) {
    vez++; limpar3d(); const rolagem = el.scrollTop; estilo(); const st = $('style', el);
    ctx.primeira = L.secoes.find(s => s.tipo === 'produtos')?.id; const antes = L.secoes[0]?.tipo === 'aviso';
    const corpo = ctx.vista === 'produto' ? paginaProduto() : L.secoes.length ? L.secoes.slice(antes ? 1 : 0).map(s => `<section class="${alturaPadrao} t-${s.tipo} ${selec === s.id ? 'sel' : ''}" data-sec="${s.id}">${R[s.tipo](s, ctx)}</section>`).join('') : `<div class="lj-branco"><h2>Página em branco</h2><p>Adicione a primeira seção no painel ao lado.</p></div>`;
    el.innerHTML = (antes ? `<section data-sec="${L.secoes[0].id}" class="t-aviso ${selec === L.secoes[0].id ? 'sel' : ''}">${R.aviso(L.secoes[0])}</section>` : '') + topo() + `<main>${corpo}</main>` + rodape() + (modo === 'real' ? `<dialog class="lj-cobre" aria-label="Sacola"></dialog>` : `<div class="lj-cobre" inert></div>`); el.prepend(st);
    if (manter) el.scrollTop = rolagem; if (ctx.vista === 'home') { ligar3d(); contar_regressiva(); }
  }
  const soProdutos = () => { const s = L.secoes.find(x => x.id === ctx.primeira), sec = s && $(`[data-sec="${s.id}"]`, el); if (sec) sec.innerHTML = R.produtos(s, ctx); };
  const rolar = () => { const a = $('[data-alvo]', el); a?.scrollIntoView({ behavior: menosMovimento() ? 'auto' : 'smooth', block: 'start' }); };
  const verProduto = id => { ctx.prod = E.produtos.find(p => p.id === +id); if (!ctx.prod) return; ctx.cor = 0; ctx.tam = ctx.prod.tamanhos.length === 1 ? ctx.prod.tamanhos[0] : ''; ctx.vista = 'produto'; desenhar(); el.scrollTop = 0; if (modo === 'real') scrollTo(0, 0); };

  const A = {
    produto: b => verProduto(b.dataset.id), rolar, inicio() { const h = ctx.vista === 'home'; ctx.vista = 'home'; ctx.filtro.cat = ''; ctx.filtro.busca = ''; desenhar({ manter: h }); modo === 'real' ? scrollTo(0, 0) : el.scrollTop = 0; },
    cat(b) { ctx.filtro.cat = b.dataset.cat; ctx.filtro.busca = ''; if (ctx.vista !== 'home') { ctx.vista = 'home'; desenhar(); } else soProdutos(); if (!b.closest('.lj-filtros')) rolar(); },
    sacola: abrirGav, fechar,
    cor(b) { ctx.cor = +b.dataset.i; const c = ctx.prod.cores[ctx.cor]; $$('.lj-pp .lj-cores button', el).forEach((x, i) => x.setAttribute('aria-pressed', i === ctx.cor)); $('[data-cornome]', el).textContent = c.nome; if (!(+ctx.prod.estoque[c.nome + '|' + ctx.tam])) ctx.tam = ctx.prod.tamanhos.length === 1 ? ctx.prod.tamanhos[0] : ''; $('[data-tams]', el).innerHTML = tamanhos(); if (ctx.visor) ctx.visor.cor(c.hex); else $('[data-visor] img', el).src = c.foto; },
    tam(b) { ctx.tam = b.dataset.t; $$('[data-tams] button', el).forEach(x => x.setAttribute('aria-pressed', x === b)); $('[data-erro]', el).textContent = ''; },
    async ver3d(b) { b.disabled = true; b.lastChild.textContent = 'Carregando...'; try { const m = await import('./cenas.js'); const v = $('[data-visor]', el); ctx.visor = await m.montarGiro(v, { peca: ctx.prod.peca, cor: ctx.prod.cores[ctx.cor].hex, estampa: ctx.prod.estampa, pal: paleta(L, lojaEscura(L)), parado: menosMovimento(), perto: 1 }); ctx.tres.push({ destruir() { ctx.visor?.destruir(); ctx.visor = null; } }); b.remove(); } catch { b.disabled = false; b.lastChild.textContent = 'Não foi possível abrir o 3D'; } },
    adicionar() { const p = ctx.prod, c = p.cores[ctx.cor]; if (!ctx.tam) { $('[data-erro]', el).textContent = `Escolha uma opção em ${p.nomeTam.toLowerCase()}.`; return; } const max = +p.estoque[c.nome + '|' + ctx.tam] || 0, ja = ctx.carrinho.find(x => x.id === p.id && x.cor === c.nome && x.tam === ctx.tam); if ((ja?.q || 0) >= max) { $('[data-erro]', el).textContent = max ? `Só há ${max} em estoque.` : 'Esta combinação está esgotada.'; return; } ja ? ja.q++ : ctx.carrinho.push({ id: p.id, cor: c.nome, tam: ctx.tam, foto: c.foto, q: 1 }); contar(); ctx.passo = 'sacola'; abrirGav(); },
    mais(b) { const c = ctx.carrinho[b.dataset.i], p = E.produtos.find(x => x.id === c.id); if (c.q < (+p.estoque[c.cor + '|' + c.tam] || 0)) c.q++; contar(); abrirGav(); }, menos(b) { const c = ctx.carrinho[b.dataset.i]; if (--c.q < 1) ctx.carrinho.splice(b.dataset.i, 1); contar(); abrirGav(); },
    ircheck() { ctx.passo = 'pagar'; abrirGav(); }, voltasac() { ctx.passo = 'sacola'; abrirGav(); },
    pcor(b) { const i = +b.dataset.i; ctx.palco?.cor(i); $$('[data-p=cores] button', el).forEach((x, j) => x.setAttribute('aria-pressed', i === j)); }, pprox: () => ctx.palco?.ir(1), pant: () => ctx.palco?.ir(-1),
  };
  const aoClicar = e => {
    if (modo === 'mini') return; const sec = e.target.closest('[data-sec]');
    if (modo === 'editor' && sec && ctx.vista === 'home') { const b = e.target.closest('[data-lj]'); if (!b || !['pcor', 'pprox', 'pant', 'produto'].includes(b.dataset.lj)) { e.preventDefault(); aoSelecionar?.(sec.dataset.sec); return; } }
    const b = e.target.closest('[data-lj]'); if (b) A[b.dataset.lj]?.(b); else if (e.target.classList.contains('lj-cobre')) fechar();
  };
  const aoEntrar = e => { const t = e.target; if (t.matches('[data-lj-busca]')) { ctx.filtro.busca = t.value; ctx.filtro.cat = ''; if (ctx.vista !== 'home') { ctx.vista = 'home'; const v = t.value; desenhar(); const n = $('[data-lj-busca]', el); n.focus(); n.setSelectionRange(v.length, v.length); } else soProdutos(); } if (/^cep-/.test(t.id)) t.value = mascara.cep(t.value); };
  const aoMudar = e => { const t = e.target; if (t.matches('[data-lj-ordem]')) { ctx.filtro.ordem = t.value; soProdutos(); } if (t.dataset.ljFrete) { ctx.frete = +t.dataset.ljFrete; abrirGav(); } };
  const aoEnviar = e => {
    e.preventDefault(); const f = e.target;
    if (f.matches('[data-lj-cep]')) { const i = $('input', f), v = mascara.cep(i.value); if (v.length !== 9) { i.setCustomValidity('Digite os 8 números do CEP.'); i.reportValidity(); i.oninput = () => i.setCustomValidity(''); return; } ctx.cep = v; ctx.frete = 0; if (ctx.aberto) abrirGav(); else { const op = cotar(v, ctx.prod.peso); $('[data-fretes]', el).innerHTML = op.map(o => `<li><b>${o.nome}</b><span>até ${o.dias} dias úteis</span><b>${real(o.preco)}</b></li>`).join(''); } }
    if (f.matches('[data-lj-news]')) { f.innerHTML = `<p>${ico('certo')} E-mail cadastrado.</p>`; }
    if (f.matches('[data-lj-pagar]')) {
      const pix = f.pg.value === 'pix', op = opcoes()[ctx.frete], s = sub(), num = Math.max(1000, ...E.pedidos.map(p => p.num)) + 1;
      E.pedidos.unshift({ num, cliente: f.nome.value.trim() || 'Cliente de teste', cidade: `CEP ${ctx.cep}`, data: Date.now(), status: 'pago', itens: linhas().map(c => ({ nome: c.p.nome, op: `${c.cor}, ${c.tam}`, preco: c.p.preco, qtd: c.q, foto: c.foto.startsWith('data:') ? null : c.foto })), frete: op.preco, servico: op.nome, desconto: pix ? +(s * E.regras.pix / 100).toFixed(2) : 0, total: +(s * (pix ? 1 - E.regras.pix / 100 : 1) + op.preco).toFixed(2) });
      ctx.carrinho.forEach(c => { const p = E.produtos.find(x => x.id === c.id), k = c.cor + '|' + c.tam; p.estoque[k] = Math.max(0, p.estoque[k] - c.q); }); ctx.carrinho = []; contar(); ctx.passo = 'feito'; ctx.num = num; salvar(); abrirGav();
    }
  };
  el.addEventListener('click', aoClicar); el.addEventListener('input', aoEntrar); el.addEventListener('change', aoMudar); el.addEventListener('submit', aoEnviar);
  desenhar();
  return { atualizar(l, o = {}) { L = l; selec = o.sel ?? selec; o.soEstilo ? estilo() : desenhar({ manter: true }); }, selecionar(id, foco) { selec = id; $$('[data-sec]', el).forEach(s => s.classList.toggle('sel', s.dataset.sec === id)); if (foco) $(`[data-sec="${id}"]`, el)?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }, irInicio() { ctx.vista = 'home'; desenhar(); }, destruir() { vez++; limpar3d(); el.removeEventListener('click', aoClicar); el.removeEventListener('input', aoEntrar); el.removeEventListener('change', aoMudar); el.removeEventListener('submit', aoEnviar); el.innerHTML = ''; } };
}
