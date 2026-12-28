// Dados de exemplo, regras de negócio e estado do protótipo.
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const real = v => Number(v).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
export const dataBR = d => new Date(d).toLocaleDateString('pt-BR');
export const slug = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '').slice(0, 30);
export const DOMINIO = 'cashwear.com.br';
const RESERVADOS = ['www', 'app', 'api', 'admin', 'painel', 'loja', 'login', 'ajuda', 'suporte', 'blog', 'mail', 'cashwear', 'pagamento', 'checkout', 'status'];
export const slugInvalido = s => !s ? 'Digite o nome da loja.' : s.length < 3 ? 'Use pelo menos 3 letras ou números.' : RESERVADOS.includes(s) ? 'Esse endereço é reservado. Escolha outro.' : '';

/* ---------- preço e contrato ---------- */
export const PLANO = { entrada: 49.9, mesesEntrada: 3, cheio: 196.9, meses: 12, depois: 159.99, dominioNovo: 99, dominioProprio: 29, multaAtraso: .02, jurosMes: .01, diasSuspensao: 10 };
export const parcela = m => m <= PLANO.mesesEntrada ? PLANO.entrada : m <= PLANO.meses ? PLANO.cheio : PLANO.depois;
export const totalAno = () => PLANO.mesesEntrada * PLANO.entrada + (PLANO.meses - PLANO.mesesEntrada) * PLANO.cheio;
// Desconto recebido na entrada, abatido a cada mensalidade cheia já paga
export function devolucao(mesesPagos) {
  if (mesesPagos <= 0 || mesesPagos >= PLANO.meses) return 0;
  const c = v => Math.round(v * 100), desc = c(PLANO.depois) - c(PLANO.entrada), volta = c(PLANO.cheio) - c(PLANO.depois);
  return Math.max(0, Math.min(mesesPagos, PLANO.mesesEntrada) * desc - Math.max(0, mesesPagos - PLANO.mesesEntrada) * volta) / 100;
}

/* ---------- documentos ---------- */
export function cpfValido(v) {
  const d = v.replace(/\D/g, ''); if (d.length !== 11 || /^(\d)\1+$/.test(d)) return false;
  const dv = n => { let s = 0; for (let i = 0; i < n; i++) s += +d[i] * (n + 1 - i); const r = s * 10 % 11; return r === 10 ? 0 : r; };
  return dv(9) === +d[9] && dv(10) === +d[10];
}
// Aceita o CNPJ numérico e o alfanumérico: valor do caractere = código ASCII menos 48
export function cnpjValido(v) {
  const d = v.toUpperCase().replace(/[^0-9A-Z]/g, ''); if (!/^[0-9A-Z]{12}\d{2}$/.test(d) || /^(.)\1+$/.test(d)) return false;
  const dv = n => { let s = 0, p = 2; for (let i = n - 1; i >= 0; i--) { s += (d.charCodeAt(i) - 48) * p; p = p === 9 ? 2 : p + 1; } const r = s % 11; return r < 2 ? 0 : 11 - r; };
  return dv(12) === +d[12] && dv(13) === +d[13];
}
export const idade = iso => { const [a, m, d] = iso.split('-').map(Number), h = new Date(); let i = h.getFullYear() - a; if (h.getMonth() + 1 < m || (h.getMonth() + 1 === m && h.getDate() < d)) i--; return i; };
export const mascara = {
  cpf: v => v.replace(/\D/g, '').slice(0, 11).replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d{1,2})$/, '$1-$2'),
  cnpj: v => { const d = v.toUpperCase().replace(/[^0-9A-Z]/g, '').slice(0, 14); return [d.slice(0, 2), d.slice(2, 5), d.slice(5, 8)].filter(Boolean).join('.') + (d.length > 8 ? '/' + d.slice(8, 12) : '') + (d.length > 12 ? '-' + d.slice(12) : ''); },
  fone: v => { const d = v.replace(/\D/g, '').slice(0, 11); return d.length < 3 ? d : d.length < 7 ? `(${d.slice(0, 2)}) ${d.slice(2)}` : `(${d.slice(0, 2)}) ${d.slice(2, d.length > 10 ? 7 : 6)}-${d.slice(d.length > 10 ? 7 : 6)}`; },
  cep: v => v.replace(/\D/g, '').slice(0, 8).replace(/(\d{5})(\d)/, '$1-$2'),
};

/* ---------- cores ---------- */
export const rgb = h => { h = h.replace('#', ''); if (h.length === 3) h = [...h].map(c => c + c).join(''); return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)); };
const lum = h => { const [r, g, b] = rgb(h).map(v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * r + .7152 * g + .0722 * b; };
export const contraste = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
export const sobre = cor => contraste(cor, '#ffffff') >= contraste(cor, '#1a1014') ? '#ffffff' : '#1a1014';
export const hex = (r, g, b) => '#' + [r, g, b].map(v => Math.round(v).toString(16).padStart(2, '0')).join('');

/* ---------- produtos ---------- */
const C = { vermelho: ['Vermelho', '#c4122f'], preto: ['Preto', '#26222a'], oliva: ['Oliva', '#6d6f45'], branco: ['Branco', '#f3f0ec'], rosa: ['Rosa', '#f0a3bf'], cinza: ['Cinza mescla', '#a9a8ad'], vinho: ['Vinho', '#6b1730'], caramelo: ['Caramelo', '#b47c48'], jeans: ['Azul jeans', '#5f7a9f'], areia: ['Areia', '#d8c7ac'], verde: ['Verde militar', '#5e6448'], lilas: ['Lilás', '#b7a3d6'], marrom: ['Marrom', '#6a4632'], cru: ['Cru', '#e8dcc4'] };
const L = ['P', 'M', 'G', 'GG'], N = ['36', '38', '40', '42', '44'];
const prod = (id, nome, cat, peca, preco, cores, tamanhos, peso, desc, de, extra = {}) => {
  const p = { id, nome, cat, peca, preco, de: de || null, peso, desc, tamanhos, nomeCor: 'Cor', nomeTam: 'Tamanho', medidas: [30, 24, peso > 500 ? 10 : 5], cores: cores.map(c => ({ nome: C[c][0], hex: C[c][1], foto: `fotos/${peca}-${c}.webp` })), ativo: true, estoque: {}, ...extra };
  p.cores.forEach((c, i) => tamanhos.forEach((t, j) => { p.estoque[c.nome + '|' + t] = (id * 7 + i * 5 + j * 3) % 9; })); p.verso = `fotos/${peca}-${cores[0]}-2.webp`; return p;
};
export const produtosIniciais = () => [
  prod(1, 'Vestido midi Aurora', 'Vestidos', 'vestido', 189.9, ['vermelho', 'preto', 'oliva'], L, 380, 'Vestido midi de alças finas, com cintura marcada e saia ampla. Tecido leve, com caimento solto.', 229.9),
  prod(2, 'Camiseta oversized', 'Blusas', 'camiseta', 79.9, ['branco', 'preto', 'rosa'], L, 220, 'Camiseta de algodão com modelagem ampla e ombro caído.'),
  prod(3, 'Moletom canguru', 'Casacos', 'moletom', 169.9, ['cinza', 'preto', 'vinho'], L, 720, 'Moletom com capuz, bolso canguru e punhos em ribana.'),
  prod(4, 'Saia plissada', 'Saias', 'saia', 129.9, ['rosa', 'caramelo', 'preto'], N, 310, 'Saia plissada com cós alto. As pregas acompanham o movimento.'),
  prod(5, 'Calça wide leg', 'Calças', 'calca', 159.9, ['jeans', 'preto', 'areia'], N, 540, 'Calça de cintura alta e perna larga, com vinco frontal.'),
  prod(6, 'Jaqueta bomber', 'Casacos', 'jaqueta', 249.9, ['verde', 'preto', 'vinho'], L, 680, 'Jaqueta com zíper, bolsos laterais e barra em ribana.', 299.9),
  prod(7, 'Regata cropped', 'Blusas', 'regata', 59.9, ['branco', 'lilas', 'vermelho'], ['P', 'M', 'G'], 140, 'Regata curta de malha canelada, ajustada ao corpo.'),
  prod(8, 'Bermuda de alfaiataria', 'Calças', 'bermuda', 119.9, ['areia', 'marrom'], N, 360, 'Bermuda de cintura alta com botão e bolsos laterais.'),
  prod(9, 'Bolsa tote de lona', 'Acessórios', 'bolsa', 99.9, ['cru', 'vermelho'], ['Único'], 420, 'Bolsa grande de lona firme, com duas alças de ombro.'),
  prod(10, 'Camiseta Pôr do sol', 'Blusas', 'camiseta', 89.9, ['branco'], L, 220, 'Camiseta oversized com estampa frontal.', null, { cores: [{ nome: 'Branco', hex: '#f3f0ec', foto: 'fotos/camiseta-estampada.webp' }], estampa: true }),
];
export const totalEstoque = p => Object.values(p.estoque).reduce((a, b) => a + (+b || 0), 0);

/* ---------- modelos de loja ---------- */
export const FONTES = {
  anybody: ['Anybody', '"Anybody",sans-serif', 'font-weight:850;font-stretch:125%;letter-spacing:-.02em'],
  archivo: ['Archivo', '"Archivo",sans-serif', 'font-weight:900;font-stretch:125%;letter-spacing:-.035em'],
  bodoni: ['Bodoni Moda', '"Bodoni Moda",serif', 'font-weight:500;letter-spacing:-.02em'],
  outfit: ['Outfit', '"Outfit",sans-serif', 'font-weight:600;letter-spacing:-.02em'],
  hanken: ['Hanken Grotesk', '"Hanken Grotesk",sans-serif', 'font-weight:700;letter-spacing:-.03em'],
  onest: ['Onest', '"Onest",sans-serif', 'font-weight:750;letter-spacing:-.03em'],
};
let sid = 0; const S = (tipo, p = {}) => ({ id: 's' + (++sid) + Math.random().toString(36).slice(2, 5), tipo, ...p });
export const MODELOS = {
  essencial: {
    nome: 'Essencial', frase: 'Loja simples e direta, a mais leve de todas.', trid: false, fonte: 'outfit', canto: 10, cab: 'centro', tema: 'claro', cor: '#b3245e',
    claro: { fundo: '#ffffff', sup: '#f8eef1', texto: '#2b1a21', cor: '#b3245e' }, escuro: { fundo: '#1c1317', sup: '#2b1e24', texto: '#f9edf1', cor: '#f07ba6' },
    secoes: () => [S('aviso', { texto: 'Frete grátis acima de R$ 299' }), S('capa', { variante: 'foto', titulo: 'Peças novas para a semana toda', texto: 'Chegaram vestidos, saias e conjuntos em cores fáceis de combinar.', botao: 'Ver novidades', imagem: 'grupo-1' }), S('categorias', { titulo: 'Compre por categoria', estilo: 'redondo' }), S('produtos', { titulo: 'Mais vendidos', qtd: 8, estilo: 'simples' }), S('beneficios'), S('novidades', { titulo: 'Receba as novidades', texto: 'Avisamos quando chegar coleção nova.' })],
  },
  atelie: {
    nome: 'Ateliê', frase: 'Fotos grandes e ritmo de revista para moda feminina.', trid: false, fonte: 'bodoni', canto: 0, cab: 'linha', tema: 'claro', cor: '#5b1f33',
    claro: { fundo: '#ffffff', sup: '#edd3da', texto: '#2a1219', cor: '#5b1f33' }, escuro: { fundo: '#220f16', sup: '#3b1b27', texto: '#f7e6eb', cor: '#eeb4c4' },
    secoes: () => [S('capa', { variante: 'editorial', titulo: 'Vestir devagar', texto: 'Cortes amplos, tecidos leves e cores que duram mais de uma estação.', botao: 'Ver a coleção', imagem: 'vestido-vermelho' }), S('produtos', { titulo: 'A coleção', qtd: 4, estilo: 'alto' }), S('destaque', { titulo: 'Três peças, uma semana de looks', texto: 'Regata, calça ampla e bolsa. Combine entre si ou com o que você já tem.', botao: 'Montar o look', imagem: 'look-1' }), S('produtos', { titulo: 'Para o dia a dia', qtd: 4, estilo: 'alto', inicio: 4 }), S('novidades', { titulo: 'Cartas do ateliê', texto: 'Uma mensagem por mês, com as peças que acabaram de sair.' })],
  },
  drop: {
    nome: 'Drop', frase: 'Lançamento com contagem regressiva e peça girando em 3D.', trid: true, fonte: 'archivo', canto: 0, cab: 'linha', tema: 'escuro', cor: '#ffffff',
    claro: { fundo: '#e9ebfb', sup: '#cfd4f7', texto: '#10186b', cor: '#1c2bd9' }, escuro: { fundo: '#1c2bd9', sup: '#2f3ee6', texto: '#ffffff', cor: '#ffffff' },
    secoes: () => [S('capa', { variante: 'drop', titulo: 'Drop 07', texto: 'Moletom pesado, tiragem única. Quando acabar, não volta.', botao: 'Comprar agora', produto: 3 }), S('produtos', { titulo: 'Nesta leva', qtd: 6, estilo: 'bloco' }), S('faixa', { texto: 'Sem reposição' }), S('destaque', { titulo: 'O look inteiro', texto: 'Moletom vinho com bermuda areia. Leve os dois.', botao: 'Ver as peças', imagem: 'look-2' }), S('novidades', { titulo: 'Saiba antes', texto: 'Quem está na lista recebe o link uma hora antes.' })],
  },
  podio: {
    nome: 'Pódio', frase: 'Um salão 3D: o cliente gira a peça e troca a cor.', trid: true, fonte: 'hanken', canto: 14, cab: 'linha', tema: 'escuro', cor: '#ffb27a',
    claro: { fundo: '#f6f1ec', sup: '#e8ddd2', texto: '#2b2019', cor: '#9a4a14' }, escuro: { fundo: '#1a1310', sup: '#2a201b', texto: '#f8efe8', cor: '#ffb27a' },
    secoes: () => [S('capa', { variante: 'podio', titulo: 'Gire. Troque a cor. Leve.', texto: '', botao: 'Comprar', lista: [1, 6, 3, 5, 9] }), S('produtos', { titulo: 'Em exposição', qtd: 8, estilo: 'bloco' }), S('destaque', { titulo: 'Veja de todos os lados', texto: 'As peças da loja podem ser giradas antes da compra. Costura, barra e caimento, sem surpresa.', botao: 'Ver peças', imagem: 'look-3' }), S('beneficios')],
  },
  vitrine: {
    nome: 'Vitrine', frase: 'Catálogo grande com busca, filtros e muitas peças na tela.', trid: false, fonte: 'onest', canto: 6, cab: 'busca', tema: 'claro', cor: '#0b5d57',
    claro: { fundo: '#ffffff', sup: '#eef0ee', texto: '#17211f', cor: '#0b5d57' }, escuro: { fundo: '#121917', sup: '#1f2a27', texto: '#edf4f2', cor: '#6fd3c7' },
    secoes: () => [S('aviso', { texto: '5% de desconto no Pix em toda a loja' }), S('capa', { variante: 'mosaico', titulo: 'Tudo da estação', texto: '', botao: 'Ver tudo' }), S('produtos', { titulo: 'Todos os produtos', qtd: 10, estilo: 'compacto', filtros: true }), S('beneficios')],
  },
  zero: {
    nome: 'Começar do zero', frase: 'Página em branco para montar seção por seção.', trid: false, fonte: 'onest', canto: 8, cab: 'linha', tema: 'claro', cor: '#2b1a21',
    claro: { fundo: '#ffffff', sup: '#f2f0f1', texto: '#1f1719', cor: '#2b1a21' }, escuro: { fundo: '#171214', sup: '#262022', texto: '#f6f1f2', cor: '#f6f1f2' }, secoes: () => [],
  },
};
export const TIPOS = { aviso: 'Aviso no topo', capa: 'Capa', categorias: 'Categorias', produtos: 'Produtos', destaque: 'Imagem com texto', faixa: 'Frase grande', beneficios: 'Vantagens', novidades: 'Cadastro de e-mail' };
export const VARIANTES = { foto: 'Foto', editorial: 'Editorial', drop: 'Lançamento em 3D', podio: 'Salão em 3D', mosaico: 'Mosaico de categorias' };
export const novaSecao = t => S(t, { aviso: { texto: 'Escreva seu aviso' }, capa: { variante: 'foto', titulo: 'Título da sua loja', texto: 'Conte em uma frase o que você vende.', botao: 'Ver produtos', imagem: 'grupo-1', produto: 3, lista: [1, 6, 3, 5, 9] }, categorias: { titulo: 'Categorias', estilo: 'redondo' }, produtos: { titulo: 'Produtos', qtd: 4, estilo: 'simples' }, destaque: { titulo: 'Conte uma história', texto: 'Fale sobre uma peça, uma coleção ou a sua marca.', botao: 'Ver mais', imagem: 'look-1' }, faixa: { texto: 'Sua frase aqui' }, beneficios: {}, novidades: { titulo: 'Receba novidades', texto: 'Deixe seu e-mail para saber das próximas coleções.' } }[t]);
export const novaLoja = (modelo, nome = 'Brumodas') => { const m = MODELOS[modelo]; return { nome, slug: slug(nome), modelo, tema: m.tema, cor: null, fonte: m.fonte, canto: m.canto, cab: m.cab, logo: null, secoes: m.secoes() }; };

/* ---------- frete (valores de exemplo; na versão real vêm do SuperFrete) ---------- */
export function cotar(cep, pesoG, total = 0) {
  const d = cep.replace(/\D/g, ''); if (d.length !== 8) return null; const z = +d[0], longe = [1, 1, 1.25, 1.3, 1.55, 1.6, 1.85, 1.5, 1.3, 1.35][z], k = Math.max(pesoG, 300) / 1000;
  return [['PAC', 15.4, 4.2, 5], ['SEDEX', 22.9, 8.6, 1], ['Mini Envios', 10.9, 0, 7]].filter(s => s[0] !== 'Mini Envios' || pesoG <= 300).map(([nome, b, kg, dias]) => ({ nome, preco: +((b + kg * k) * longe).toFixed(2), dias: Math.round(dias * longe) + 1 })).sort((a, b) => a.preco - b.preco);
}

/* ---------- pedidos ---------- */
const dia = n => { const d = new Date(); d.setHours(10 + (n * 5) % 9, (n * 17) % 60, 0, 0); d.setDate(d.getDate() - n); return d.getTime(); };
const ped = (num, cliente, cidade, d, st, itens, frete, serv) => ({ num, cliente, cidade, data: dia(d), status: st, itens, frete, servico: serv, total: +(itens.reduce((a, i) => a + i.preco * i.qtd, 0) + frete).toFixed(2) });
const it = (nome, op, preco, qtd = 1, foto) => ({ nome, op, preco, qtd, foto });
export const STATUS = { pago: 'Pago, falta enviar', etiqueta: 'Etiqueta pronta', enviado: 'Enviado', entregue: 'Entregue', aguardando: 'Aguardando Pix' };
const pedidosIniciais = () => [
  ped(1048, 'Marina Lopes', 'Campinas, SP', 0, 'pago', [it('Vestido midi Aurora', 'Vermelho, M', 189.9, 1, 'fotos/vestido-vermelho.webp')], 17.0, 'PAC'),
  ped(1047, 'Taís Ribeiro', 'Recife, PE', 0, 'pago', [it('Saia plissada', 'Caramelo, 38', 129.9, 1, 'fotos/saia-caramelo.webp'), it('Regata cropped', 'Branco, P', 59.9, 1, 'fotos/regata-branco.webp')], 28.8, 'PAC'),
  ped(1046, 'Júlia Andrade', 'Belo Horizonte, MG', 0, 'aguardando', [it('Moletom canguru', 'Cinza mescla, G', 169.9, 1, 'fotos/moletom-cinza.webp')], 23.98, 'PAC'),
  ped(1045, 'Camila Duarte', 'Curitiba, PR', 1, 'etiqueta', [it('Calça wide leg', 'Azul jeans, 40', 159.9, 1, 'fotos/calca-jeans.webp')], 21.9, 'PAC'),
  ped(1044, 'Renata Farias', 'Santos, SP', 2, 'enviado', [it('Bolsa tote de lona', 'Cru, Único', 99.9, 1, 'fotos/bolsa-cru.webp'), it('Camiseta oversized', 'Preto, M', 79.9, 2, 'fotos/camiseta-preto.webp')], 26.7, 'SEDEX'),
  ped(1043, 'Bianca Moreira', 'Goiânia, GO', 4, 'enviado', [it('Jaqueta bomber', 'Verde militar, M', 249.9, 1, 'fotos/jaqueta-verde.webp')], 27.4, 'PAC'),
  ped(1042, 'Larissa Prado', 'Niterói, RJ', 6, 'entregue', [it('Vestido midi Aurora', 'Preto, G', 189.9, 1, 'fotos/vestido-preto.webp')], 21.2, 'PAC'),
  ped(1041, 'Marina Lopes', 'Campinas, SP', 9, 'entregue', [it('Bermuda de alfaiataria', 'Areia, 40', 119.9, 1, 'fotos/bermuda-areia.webp')], 16.8, 'PAC'),
];
const SERIE = [320.4, 189.9, 0, 412.7, 136.7, 548.6, 259.8, 211.1, 389.7, 277.3, 149.9, 286.4, 181.8]; // 13 dias anteriores a hoje
export const pagos = p => p.status !== 'aguardando';
export function serieVendas(pedidos) { const hoje = new Date().toDateString(); const h = pedidos.filter(p => pagos(p) && new Date(p.data).toDateString() === hoje).reduce((a, p) => a + p.total, 0); return [...SERIE, +h.toFixed(2)].map((v, i) => { const d = new Date(); d.setDate(d.getDate() - 13 + i); return { d, v }; }); }

/* ---------- estado ---------- */
const CHAVE = 'cashwear-proto-1';
const inicial = () => { const l = novaLoja('essencial'); return { loja: l, publicada: JSON.parse(JSON.stringify(l)), produtos: produtosIniciais(), pedidos: pedidosIniciais(), ativa: false, contrato: null, frete: { conectado: false, cep: '' }, regras: { gratis: 299, pix: 5 }, dominio: null }; };
export let E = inicial();
try { const s = JSON.parse(localStorage.getItem(CHAVE)); if (s?.loja?.secoes && s.produtos) E = { ...E, ...s }; } catch { }
export const salvar = () => { try { localStorage.setItem(CHAVE, JSON.stringify(E)); return true; } catch { return false; } };
export const reiniciar = () => { try { localStorage.removeItem(CHAVE); } catch { } E = inicial(); };
// Dados pessoais ficam só na memória desta aba: não são salvos nem enviados.
export const pessoa = {};

/* ---------- interface ---------- */
const I = { sacola: 'M6 8h12l1 12H5L6 8Zm3 0V6.5a3 3 0 0 1 6 0V8', busca: 'M11 5a6 6 0 1 0 0 12 6 6 0 0 0 0-12Zm4.5 10.5L20 20', menu: 'M4 7h16M4 12h16M4 17h16', fecha: 'M6 6l12 12M18 6 6 18', caixa: 'M4 8l8-4 8 4v9l-8 4-8-4V8Zm0 0 8 4 8-4M12 12v9', pix: 'M12 3l9 9-9 9-9-9 9-9Zm-4 9 4 4 4-4-4-4-4 4Z', troca: 'M4 9h13l-3-3M20 15H7l3 3', casa: 'M4 11l8-7 8 7v9h-5v-6H9v6H4v-9Z', etiqueta: 'M4 4h8l8 8-8 8-8-8V4Zm4 4h.01', pessoas: 'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Zm-6 9c0-4 2.500-6 6-6s6 2 6 6M16 4.500a3.500 3.500 0 0 1 0 6.500M18 14.500c2 .8 3 2.600 3 5.500', camiao: 'M3 6h11v10H3V6Zm11 4h4l3 3v3h-7v-6ZM7 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4Zm10 0a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z', pincel: 'M14 4l6 6-9 9H5v-6l9-9Zm-3 3 6 6', globo: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Zm-9 9h18M12 3c3 3 3 15 0 18-3-3-3-15 0-18', recibo: 'M6 3h12v18l-3-2-3 2-3-2-3 2V3Zm3 5h6M9 12h6', sol: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8Zm0-5v2m0 14v2M3 12h2m14 0h2M5.600 5.600 7 7m10 10 1.400 1.400M5.600 18.400 7 17M17 7l1.400-1.400', lua: 'M20 14.500A8.500 8.500 0 0 1 9.500 4 8.500 8.500 0 1 0 20 14.500Z', sobe: 'M6 15l6-6 6 6', desce: 'M6 9l6 6 6-6', lixo: 'M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13', mais: 'M12 5v14M5 12h14', desfaz: 'M9 7 4 12l5 5M4 12h10a6 6 0 0 1 6 6', refaz: 'M15 7l5 5-5 5M20 12H10a6 6 0 0 0-6 6', celular: 'M7 3h10v18H7V3Zm4 15h2', tela: 'M3 5h18v11H3V5Zm6 15h6M12 16v4', certo: 'M5 12.500 10 17 19 7', alerta: 'M12 4 2.500 20h19L12 4Zm0 6v5m0 2.500v.01', olho: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Zm10-3a3 3 0 1 0 0 6 3 3 0 0 0 0-6', esq: 'M15 5l-7 7 7 7', dir: 'M9 5l7 7-7 7', cubo: 'M12 3l8 4.500v9L12 21l-8-4.500v-9L12 3Zm0 9 8-4.500M12 12v9M12 12 4 7.500', lapis: 'M4 20l1-5L16 4l4 4L9 19l-5 1Z' };
export const ico = (n, t = 20) => `<svg class="ico" width="${t}" height="${t}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${I[n]}"/></svg>`;
export function avisar(txt, tipo = 'certo') {
  const c = $('#avisos'), d = document.createElement('div'); d.className = 'torrada'; d.innerHTML = ico(tipo === 'certo' ? 'certo' : 'alerta', 18) + `<span>${esc(txt)}</span>`; c.replaceChildren(d); if (c.showPopover) { if (c.matches(':popover-open')) c.hidePopover(); c.showPopover(); } setTimeout(() => d.classList.add('sai'), 3600); setTimeout(() => d.remove(), 4000);
}
export function confirmar({ titulo, texto, acao, perigo }) {
  return new Promise(ok => { const d = document.createElement('dialog'); d.className = 'caixa'; d.innerHTML = `<h2>${esc(titulo)}</h2><p>${esc(texto)}</p><div class="acoes"><button class="bt vaz" value="">Cancelar</button><button class="bt ${perigo ? 'per' : ''}" value="1">${esc(acao)}</button></div>`; document.body.append(d); d.addEventListener('click', e => { const b = e.target.closest('button'); if (b) { d.close(b.value); } else if (e.target === d) d.close(''); }); d.addEventListener('close', () => { ok(!!d.returnValue); d.remove(); }); d.showModal(); });
}
export const menosMovimento = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export const temWebGL = (() => { let r; return () => r ??= (() => { try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2')); } catch { return false; } })(); })();
