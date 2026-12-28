// Primeiro acesso: dados, loja, contrato e pagamento.
import { $, $$, E, esc, real, ico, pessoa, cpfValido, cnpjValido, idade, mascara, MODELOS, novaLoja, slug, slugInvalido, DOMINIO, PLANO, parcela, totalAno, devolucao, salvar, avisar } from './dados.js';
import { miniatura } from './mini.js';
import { textoContrato, VERSAO, selo } from './contrato.js';
const ETAPAS = ['Seus dados', 'Sua loja', 'Contrato', 'Pagamento']; let etapa = 0, forma = 'pix';
const campo = (id, rot, c, at = '', dica = '', er = '') => `<div class="cp ${c}"><label for="${id}">${rot}</label><input class="ent" type="text" id="${id}" value="${esc(pessoa[id] || '')}" ${at}>${dica ? `<small>${dica}</small>` : ''}<span class="er" id="er-${id}">${er}</span></div>`;
const EX = { nome: 'Ana Paula Martins', doc: '529.982.247-25', nasc: '1994-03-18', fone: '(19) 99555-0142', email: 'ana@exemplo.com.br', cep: '13010-000', rua: 'Rua das Magnólias', num: '120', comp: 'Sala 2', bairro: 'Centro', cidade: 'Campinas', uf: 'SP' };

export function montar(app) {
  let minis = [], pg = null; pessoa.tipo ||= 'cpf';
  function moldar() {
    minis.forEach(m => m.destruir()); minis = [];
    app.innerHTML = `<div class="acesso"><aside><a class="marca dis" href="#inicio" style="align-self:start">cashwear</a><ol class="etapas">${ETAPAS.map((t, i) => `<li class="${i < etapa ? 'feita' : ''}" ${i === etapa ? 'aria-current="step"' : ''}><i>${i < etapa ? '✓' : i + 1}</i>${t}</li>`).join('')}</ol><div class="etq"><b class="dis">${esc(E.loja.nome)}</b><span>${esc(E.loja.slug)}.${DOMINIO}</span></div></aside><main>${[dados, loja, contrato, pagamento, fim][etapa]()}</main></div>`;
    [ligaDados, ligaLoja, ligaContrato, ligaPag, () => { }][etapa](); scrollTo(0, 0);
  }
  const ir = n => { etapa = n; moldar(); $('h1', app)?.focus?.(); };
  /* 1 */
  const dados = () => { const pj = pessoa.tipo === 'cnpj'; return `<h1 class="dis" tabindex="-1">Quem é o dono da loja?</h1><p>Usamos estes dados no contrato. Neste protótipo eles ficam só nesta tela: nada é salvo nem enviado.</p>
    <form id="fd" novalidate><div class="grade-f"><div class="cp c6"><span>Abrir a loja com</span><div class="seg" style="justify-self:start"><button type="button" data-tipo="cpf" aria-pressed="${!pj}">CPF</button><button type="button" data-tipo="cnpj" aria-pressed="${pj}">CNPJ</button></div></div>
    ${pj ? campo('cnpj', 'CNPJ', 'c3', 'autocomplete="off"', 'Aceita o formato novo, com letras.', 'CNPJ inválido. Confira os 14 caracteres.') + campo('razao', 'Razão social', 'c3', 'autocomplete="organization"', '', 'Digite a razão social.') : ''}
    ${campo('nome', pj ? 'Nome completo do responsável' : 'Nome completo', 'c6', 'autocomplete="name"', '', 'Digite nome e sobrenome.')}${campo('doc', pj ? 'CPF do responsável' : 'CPF', 'c2', 'inputmode="numeric" autocomplete="off"', '', 'CPF inválido. Confira os números.')}
    <div class="cp c2"><label for="nasc">Data de nascimento</label><input class="ent" type="date" id="nasc" value="${esc(pessoa.nasc || '')}" min="1910-01-01"><span class="er" id="er-nasc">É preciso ter 18 anos ou mais.</span></div>${campo('fone', 'Celular', 'c2', 'inputmode="tel" autocomplete="tel" placeholder="(00) 00000-0000"', '', 'Digite o celular com DDD.')}
    ${campo('email', 'E-mail', 'c6', 'inputmode="email" autocomplete="email"', '', 'Digite um e-mail válido.')}${campo('cep', 'CEP', 'c2', 'inputmode="numeric" autocomplete="postal-code"', '', 'O CEP tem 8 números.')}${campo('rua', 'Rua', 'c4', 'autocomplete="address-line1"', '', 'Digite a rua.')}${campo('num', 'Número', 'c2', '', '', 'Digite o número.')}${campo('comp', 'Complemento (opcional)', 'c4')}${campo('bairro', 'Bairro', 'c2', '', '', 'Digite o bairro.')}${campo('cidade', 'Cidade', 'c2', '', '', 'Digite a cidade.')}${campo('uf', 'UF', 'c2', 'maxlength="2"', '', 'Digite a sigla.')}</div>
    <div class="pe-f"><button class="bt">Continuar para a loja</button><button type="button" class="bt vaz" id="exemplo">Preencher com exemplo</button></div></form>`; };
  function ligaDados() {
    const f = $('#fd', app); const val = {
      cnpj: v => cnpjValido(v), razao: v => v.trim().length > 2, nome: v => /\S+\s+\S+/.test(v.trim()), doc: v => cpfValido(v), nasc: v => /^\d{4}-/.test(v) && idade(v) >= 18 && idade(v) < 115, fone: v => v.replace(/\D/g, '').length >= 10, email: v => /^\S+@\S+\.\S{2,}$/.test(v), cep: v => v.replace(/\D/g, '').length === 8, rua: v => !!v.trim(), num: v => !!v.trim(), bairro: v => !!v.trim(), cidade: v => !!v.trim(), uf: v => /^(AC|AL|AP|AM|BA|CE|DF|ES|GO|MA|MT|MS|MG|PA|PB|PR|PE|PI|RJ|RN|RS|RO|RR|SC|SP|SE|TO)$/i.test(v)
    };
    const testa = i => { if (!val[i.id]) return true; const ok = val[i.id](i.value); i.closest('.cp').classList.toggle('mau', !ok); i.setAttribute('aria-invalid', !ok); ok ? i.removeAttribute('aria-describedby') : i.setAttribute('aria-describedby', 'er-' + i.id); return ok; };
    f.addEventListener('input', e => { const i = e.target, m = { doc: 'cpf', cnpj: 'cnpj', fone: 'fone', cep: 'cep' }[i.id]; if (m) i.value = mascara[m](i.value); if (i.id === 'uf') i.value = i.value.toUpperCase(); pessoa[i.id] = i.value; if (i.closest('.mau')) testa(i); });
    f.addEventListener('focusout', e => { if (e.target.matches('.ent') && e.target.value) testa(e.target); });
    f.addEventListener('submit', e => { e.preventDefault(); const maus = $$('.ent', f).filter(i => !testa(i)); if (maus.length) { maus[0].focus(); return; } ir(1); });
    f.addEventListener('click', e => { const b = e.target.closest('[data-tipo]'); if (b) { pessoa.tipo = b.dataset.tipo; moldar(); } });
    $('#exemplo', app).onclick = () => { Object.assign(pessoa, EX, pessoa.tipo === 'cnpj' ? { cnpj: '11.222.333/0001-81', razao: 'Martins Moda Ltda' } : {}); moldar(); avisar('Dados fictícios preenchidos'); };
  }
  /* 2 */
  const loja = () => `<h1 class="dis" tabindex="-1">Como vai ser a loja?</h1><p>Você pode trocar de modelo depois, sem perder produtos nem pedidos.</p><form id="fl" novalidate><div class="grade-f"><div class="cp c6"><label for="nl">Nome da loja</label><input class="ent" id="nl" type="text" maxlength="24" value="${esc(E.loja.nome)}"><small id="nl-e">Endereço: ${esc(E.loja.slug)}.${DOMINIO}</small><span class="er" id="er-nl"></span></div></div></form>
    <div class="esc-m" role="group" aria-label="Modelo">${Object.entries(MODELOS).map(([k, m]) => `<button type="button" data-m="${k}" aria-pressed="${E.loja.modelo === k}"><div class="moldura" data-mini="${k}"></div><div><b>${m.nome}</b><p>${m.frase}</p></div></button>`).join('')}</div><div class="pe-f"><button class="bt" form="fl">Continuar para o contrato</button><button type="button" class="bt vaz" data-v="0">Voltar</button></div>`;
  function ligaLoja() {
    $$('[data-mini]', app).forEach(d => minis.push(miniatura(d, novaLoja(d.dataset.mini, E.loja.nome))));
    const i = $('#nl', app); i.oninput = () => { const s = slug(i.value), er = slugInvalido(s); E.loja.nome = i.value.trim(); E.loja.slug = s; $('#nl-e', app).textContent = `Endereço: ${s || 'sualoja'}.${DOMINIO}`; $('#er-nl', app).textContent = er; i.closest('.cp').classList.toggle('mau', !!er); $('.etq b', app).textContent = E.loja.nome || 'Sua loja'; $('.etq span', app).textContent = `${s || 'sualoja'}.${DOMINIO}`; };
    $('.esc-m', app).onclick = e => { const b = e.target.closest('[data-m]'); if (!b) return; E.loja = novaLoja(b.dataset.m, E.loja.nome); $$('[data-m]', app).forEach(x => x.setAttribute('aria-pressed', x === b)); };
    $('#fl', app).onsubmit = e => { e.preventDefault(); if (slugInvalido(slug(i.value))) { i.oninput(); i.focus(); return; } salvar(); ir(2); }; $('[data-v]', app).onclick = () => ir(0);
  }
  /* 3 */
  const contrato = () => `<h1 class="dis" tabindex="-1">Leia e assine o contrato</h1><p>São ${PLANO.meses} meses. Você paga ${real(PLANO.entrada)} nos 3 primeiros e ${real(PLANO.cheio)} do 4º ao 12º, no total de ${real(totalAno())}.</p>
    <div class="contrato" tabindex="0" aria-label="Texto do contrato">${textoContrato(pessoa, E.loja)}</div><p class="nota">${ico('alerta', 18)}<span>Minuta. O texto precisa da revisão de um advogado antes do lançamento.</span></p>
    <form id="fc"><label class="aceite"><input type="checkbox" id="li"><span>Li o contrato e concordo com o prazo, os valores, a multa por atraso e a regra de saída antes de 12 meses.</span></label><div class="cp" style="max-width:420px;margin-top:18px"><label for="ass">Digite seu nome completo para assinar</label><input class="ent" type="text" id="ass" autocomplete="off"><small>${esc(pessoa.nome || 'Preencha seus dados na primeira etapa')}</small><span class="er" id="er-ass">O nome precisa ser igual ao do cadastro.</span></div><div class="pe-f"><button class="bt" ${pessoa.nome ? '' : 'disabled'}>Assinar contrato</button><button type="button" class="bt vaz" data-v="1">Voltar</button>${pessoa.nome ? '' : '<button type="button" class="link" data-v="0">Preencher dados</button>'}</div></form>`;
  function ligaContrato() {
    const n = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim().replace(/\s+/g, ' ');
    $('#fc', app).onsubmit = async e => { e.preventDefault(); const li = $('#li', app), as = $('#ass', app); if (!li.checked) { li.focus(); avisar('Marque que leu e concorda com o contrato', 'alerta'); return; } const ok = n(as.value) === n(pessoa.nome || '-'); as.closest('.cp').classList.toggle('mau', !ok); if (!ok) { as.focus(); return; } const data = Date.now(); E.contrato = { data, versao: VERSAO, hash: await selo($('.contrato', app).innerText + data) }; salvar(); avisar('Contrato assinado'); ir(3); };
    $$('[data-v]', app).forEach(b => b.onclick = () => ir(+b.dataset.v));
  }
  /* 4 */
  const falsoQR = () => { let s = ''; for (let y = 0; y < 25; y++)for (let x = 0; x < 25; x++) { const c = (a, b) => x >= a && x < a + 7 && y >= b && y < b + 7; const o = c(0, 0) || c(18, 0) || c(0, 18); if (o) { const X = x % 18, Y = y % 18; if (X === 0 || X === 6 || Y === 0 || Y === 6 || (X > 1 && X < 5 && Y > 1 && Y < 5)) s += `M${x} ${y}h1v1h-1z`; } else if ((x * 7 + y * 13 + x * y * 3) % 5 < 2) s += `M${x} ${y}h1v1h-1z`; } return `<svg viewBox="0 0 25 25" aria-hidden="true"><path d="${s}" fill="#d5c3ca"/></svg>`; };
  const pagamento = () => `<h1 class="dis" tabindex="-1">Pague a primeira mensalidade</h1><p>Primeiro mês: ${real(parcela(1))}. As próximas vencem no mesmo dia de cada mês.</p><div class="seg" style="margin-top:22px"><button data-fp="pix" aria-pressed="${forma === 'pix'}">${ico('pix', 18)}Pix</button><button data-fp="cartao" aria-pressed="${forma === 'cartao'}">Cartão</button></div>
    <div class="pagar">${forma === 'pix' ? `<div><p>Na versão final, o código Pix aparece aqui e a loja é liberada assim que o pagamento cair.</p><p class="nota">${ico('alerta', 18)}<span>Este é um protótipo. O código ao lado é ilustrativo e nada será cobrado.</span></p></div><div class="qr">${falsoQR()}<b>Exemplo</b></div>` : `<div><p>Na versão final, os dados do cartão são digitados na página segura do serviço de pagamento. A Cashwear não guarda o número.</p><p class="nota">${ico('alerta', 18)}<span>Este é um protótipo. Não há campo de cartão e nada será cobrado.</span></p></div><div></div>`}</div>
    <div class="pe-f"><button class="bt verm" id="pg">Simular pagamento de ${real(parcela(1))}</button><button class="bt vaz" data-v="2">Voltar</button></div>`;
  function ligaPag() { app.querySelector('main').onclick = e => { const b = e.target.closest('[data-fp]'); if (b) { forma = b.dataset.fp; moldar(); } const v = e.target.closest('[data-v]'); if (v) ir(2); if (e.target.closest('#pg')) { E.ativa = true; E.publicada = JSON.parse(JSON.stringify(E.loja)); salvar(); ir(4); } }; }
  const fim = () => `<div class="fim"><h1 class="dis" tabindex="-1">${esc(E.loja.nome)} está no ar</h1><p>${esc(E.loja.slug)}.${DOMINIO}</p><div><p>Comprovante de assinatura, versão ${VERSAO}, ${new Date(E.contrato?.data || Date.now()).toLocaleString('pt-BR')}</p><code class="codigo">${esc(E.contrato?.hash || '')}</code></div><div class="pe-f"><a class="bt verm" href="#painel">Ir para o painel</a><a class="bt vaz" href="#editor">Personalizar a loja</a></div></div>`;
  if (etapa === 4) etapa = 0; moldar(); return () => { minis.forEach(m => m.destruir()); if (etapa === 4) etapa = 0; };
}
