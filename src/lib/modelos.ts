// Modelos de loja, seções e produtos de exemplo.
import { slugLoja } from './regras';

export type TipoSecao = 'aviso' | 'capa' | 'categorias' | 'produtos' | 'destaque' | 'faixa' | 'beneficios' | 'novidades';
export type Secao = {
  id: string; tipo: TipoSecao;
  titulo?: string; texto?: string; botao?: string;
  variante?: 'viva' | 'foto' | 'editorial' | 'drop' | 'podio' | 'mosaico';
  tons?: Record<string, { campo: string; letra: string }>; cores?: 'peca' | 'loja';
  imagem?: string; produto?: string | null; lista?: string[]; fim?: string | null;
  qtd?: number; estilo?: 'viva' | 'simples' | 'alto' | 'bloco' | 'compacto'; filtros?: boolean; inicio?: number;
};
export type Tema = 'claro' | 'escuro' | 'auto';
export type ConfigLoja = {
  nome: string; modelo: string; tema: Tema; cor: string | null; fonte: string; canto: number;
  cab: 'centro' | 'linha' | 'busca'; logo: string | null; secoes: Secao[];
};
/** Peça sem o fundo da foto. `de` é a foto de origem e `caixa` é onde o recorte fica dentro dela (x, y, largura e altura, de 0 a 1). */
export type Recorte = { src: string; de: string; r: number; pe: boolean; corta: boolean; tom: string; caixa: [number, number, number, number] };
export type Cor = { nome: string; hex: string; fotos: string[]; recorte?: Recorte | null };
export type Produto = {
  id: string; slug: string; nome: string; categoria: string; descricao: string;
  preco: number; preco_antigo: number | null; peso: number;
  comprimento: number; largura: number; altura: number;
  nome_cor: string; nome_tam: string; tamanhos: string[]; cores: Cor[];
  peca3d: string | null; estampa3d: string | null; ativo: boolean;
  estoque: Record<string, number>; // chave "cor|tamanho"
};
export type Regras = { gratis: number; pix: number };
export type Contato = { email?: string; whatsapp?: string; instagram?: string };

export const chaveEstoque = (cor: string, tam: string) => `${cor}|${tam}`;
export const totalEstoque = (p: Pick<Produto, 'estoque'>) => Object.values(p.estoque).reduce((a, b) => a + b, 0);
export const foto = (p: Pick<Produto, 'cores'> | undefined, i = 0) => p?.cores[i]?.fotos[0] || p?.cores.find(c => c.fotos[0])?.fotos[0] || SEM_FOTO;
export const SEM_FOTO = '/fotos/sem-foto.svg';

export const PECAS_3D: Record<string, string> = { camiseta: 'Camiseta', moletom: 'Moletom', regata: 'Regata', jaqueta: 'Jaqueta', vestido: 'Vestido', saia: 'Saia', calca: 'Calça', bermuda: 'Bermuda', bolsa: 'Bolsa' };

export const FONTES: Record<string, { nome: string; familia: string; estilo: { fontWeight: number; fontStretch?: string; letterSpacing: string }; css: string }> = {
  anybody: f('Anybody', '"Anybody",sans-serif', 850, '-.02em', '125%'),
  archivo: f('Archivo', '"Archivo",sans-serif', 900, '-.035em', '125%'),
  bodoni: f('Bodoni Moda', '"Bodoni Moda",serif', 500, '-.02em'),
  outfit: f('Outfit', '"Outfit",sans-serif', 600, '-.02em'),
  hanken: f('Hanken Grotesk', '"Hanken Grotesk",sans-serif', 700, '-.03em'),
  onest: f('Onest', '"Onest",sans-serif', 750, '-.03em'),
};
function f(nome: string, familia: string, peso: number, espaco: string, largura?: string) {
  return { nome, familia, estilo: { fontWeight: peso, letterSpacing: espaco, ...(largura && { fontStretch: largura }) }, css: `font-weight:${peso};letter-spacing:${espaco}${largura ? `;font-stretch:${largura}` : ''}` };
}

type Paleta = { fundo: string; sup: string; texto: string; cor: string };
type Modelo = { nome: string; frase: string; trid: boolean; fonte: string; canto: number; cab: ConfigLoja['cab']; tema: Tema; cor: string; claro: Paleta; escuro: Paleta; secoes: Omit<Secao, 'id'>[] };

export const MODELOS: Record<string, Modelo> = {
  viva: {
    nome: 'Capa viva', frase: 'Capa de revista que se mexe: o nome gigante atrás da peça e uma cor para cada uma.', trid: false, fonte: 'onest', canto: 0, cab: 'linha', tema: 'claro', cor: '#17151a',
    claro: { fundo: '#ffffff', sup: '#f1f0f3', texto: '#17151a', cor: '#17151a' }, escuro: { fundo: '#131216', sup: '#232127', texto: '#f6f4f8', cor: '#f6f4f8' },
    secoes: [
      { tipo: 'capa', variante: 'viva', titulo: '', botao: 'Comprar', lista: [], cores: 'peca' },
      { tipo: 'produtos', titulo: 'Novidades', qtd: 6, estilo: 'viva' }, { tipo: 'categorias', titulo: 'Compre por categoria' }, { tipo: 'beneficios' },
      { tipo: 'novidades', titulo: 'Receba as novidades', texto: 'Avisamos quando chegar coleção nova.' }],
  },
  essencial: {
    nome: 'Essencial', frase: 'Loja simples e direta, a mais leve de todas.', trid: false, fonte: 'outfit', canto: 10, cab: 'centro', tema: 'claro', cor: '#b3245e',
    claro: { fundo: '#ffffff', sup: '#f8eef1', texto: '#2b1a21', cor: '#b3245e' }, escuro: { fundo: '#1c1317', sup: '#2b1e24', texto: '#f9edf1', cor: '#f07ba6' },
    secoes: [
      { tipo: 'capa', variante: 'foto', titulo: 'Peças novas para a semana toda', texto: 'Chegaram vestidos, saias e conjuntos em cores fáceis de combinar.', botao: 'Ver novidades', imagem: '/fotos/grupo-1.webp' },
      { tipo: 'categorias', titulo: 'Compre por categoria' }, { tipo: 'produtos', titulo: 'Novidades', qtd: 8, estilo: 'simples' }, { tipo: 'beneficios' },
      { tipo: 'novidades', titulo: 'Receba as novidades', texto: 'Avisamos quando chegar coleção nova.' }],
  },
  atelie: {
    nome: 'Ateliê', frase: 'Fotos grandes e ritmo de revista para moda feminina.', trid: false, fonte: 'bodoni', canto: 0, cab: 'linha', tema: 'claro', cor: '#5b1f33',
    claro: { fundo: '#ffffff', sup: '#edd3da', texto: '#2a1219', cor: '#5b1f33' }, escuro: { fundo: '#220f16', sup: '#3b1b27', texto: '#f7e6eb', cor: '#eeb4c4' },
    secoes: [
      { tipo: 'capa', variante: 'editorial', titulo: 'Vestir devagar', texto: 'Cortes amplos, tecidos leves e cores que duram mais de uma estação.', botao: 'Ver a coleção', imagem: '/fotos/vestido-vermelho.webp' },
      { tipo: 'produtos', titulo: 'A coleção', qtd: 4, estilo: 'alto' },
      { tipo: 'destaque', titulo: 'Três peças, uma semana de looks', texto: 'Regata, calça ampla e bolsa. Combine entre si ou com o que você já tem.', botao: 'Montar o look', imagem: '/fotos/look-1.webp' },
      { tipo: 'produtos', titulo: 'Para o dia a dia', qtd: 4, estilo: 'alto', inicio: 4 },
      { tipo: 'novidades', titulo: 'Cartas do ateliê', texto: 'Uma mensagem por mês, com as peças que acabaram de sair.' }],
  },
  drop: {
    nome: 'Drop', frase: 'Lançamento com contagem regressiva e peça girando em 3D.', trid: true, fonte: 'archivo', canto: 0, cab: 'linha', tema: 'escuro', cor: '#ffffff',
    claro: { fundo: '#e9ebfb', sup: '#cfd4f7', texto: '#10186b', cor: '#1c2bd9' }, escuro: { fundo: '#1c2bd9', sup: '#2f3ee6', texto: '#ffffff', cor: '#ffffff' },
    secoes: [
      { tipo: 'capa', variante: 'drop', titulo: 'Drop 01', texto: 'Tiragem única. Quando acabar, não volta.', botao: 'Comprar agora', produto: null, fim: null },
      { tipo: 'produtos', titulo: 'Nesta leva', qtd: 6, estilo: 'bloco' }, { tipo: 'faixa', texto: 'Sem reposição' },
      { tipo: 'destaque', titulo: 'O look inteiro', texto: 'Moletom vinho com bermuda areia. Leve os dois.', botao: 'Ver as peças', imagem: '/fotos/look-2.webp' },
      { tipo: 'novidades', titulo: 'Saiba antes', texto: 'Quem está na lista fica sabendo primeiro.' }],
  },
  podio: {
    nome: 'Pódio', frase: 'Um salão 3D: o cliente gira a peça e troca a cor.', trid: true, fonte: 'hanken', canto: 14, cab: 'linha', tema: 'escuro', cor: '#ffb27a',
    claro: { fundo: '#f6f1ec', sup: '#e8ddd2', texto: '#2b2019', cor: '#9a4a14' }, escuro: { fundo: '#1a1310', sup: '#2a201b', texto: '#f8efe8', cor: '#ffb27a' },
    secoes: [
      { tipo: 'capa', variante: 'podio', titulo: 'Gire. Troque a cor. Leve.', botao: 'Comprar', lista: [] },
      { tipo: 'produtos', titulo: 'Em exposição', qtd: 8, estilo: 'bloco' },
      { tipo: 'destaque', titulo: 'Veja de todos os lados', texto: 'As peças podem ser giradas antes da compra. Costura, barra e caimento, sem surpresa.', botao: 'Ver peças', imagem: '/fotos/look-3.webp' }, { tipo: 'beneficios' }],
  },
  vitrine: {
    nome: 'Vitrine', frase: 'Catálogo grande com busca, filtros e muitas peças na tela.', trid: false, fonte: 'onest', canto: 6, cab: 'busca', tema: 'claro', cor: '#0b5d57',
    claro: { fundo: '#ffffff', sup: '#eef0ee', texto: '#17211f', cor: '#0b5d57' }, escuro: { fundo: '#121917', sup: '#1f2a27', texto: '#edf4f2', cor: '#6fd3c7' },
    secoes: [{ tipo: 'capa', variante: 'mosaico', titulo: 'Tudo da estação' }, { tipo: 'produtos', titulo: 'Todos os produtos', qtd: 20, estilo: 'compacto', filtros: true }, { tipo: 'beneficios' }],
  },
  zero: {
    nome: 'Começar do zero', frase: 'Página em branco para montar seção por seção.', trid: false, fonte: 'onest', canto: 8, cab: 'linha', tema: 'claro', cor: '#2b1a21',
    claro: { fundo: '#ffffff', sup: '#f2f0f1', texto: '#1f1719', cor: '#2b1a21' }, escuro: { fundo: '#171214', sup: '#262022', texto: '#f6f1f2', cor: '#f6f1f2' }, secoes: [],
  },
};
export const TIPOS: Record<TipoSecao, string> = { aviso: 'Aviso no topo', capa: 'Capa', categorias: 'Categorias', produtos: 'Produtos', destaque: 'Imagem com texto', faixa: 'Frase grande', beneficios: 'Vantagens', novidades: 'Cadastro de e-mail' };
export const VARIANTES = { viva: 'Capa viva', foto: 'Foto', editorial: 'Editorial', drop: 'Lançamento em 3D', podio: 'Salão em 3D', mosaico: 'Mosaico de categorias' } as const;
export const FOTOS_PRONTAS = [['/fotos/grupo-1.webp', 'Quatro peças'], ['/fotos/look-1.webp', 'Look com calça e bolsa'], ['/fotos/look-2.webp', 'Look com moletom'], ['/fotos/look-3.webp', 'Look com saia'], ['/fotos/vestido-vermelho.webp', 'Vestido vermelho'], ['/fotos/jaqueta-verde.webp', 'Jaqueta'], ['/fotos/camiseta-estampada.webp', 'Camiseta estampada'], ['/fotos/bolsa-cru.webp', 'Bolsa']];

export function novaSecao(tipo: TipoSecao, id: string): Secao {
  const base: Record<TipoSecao, Partial<Secao>> = {
    aviso: { texto: 'Escreva seu aviso' },
    capa: { variante: 'foto', titulo: 'Título da sua loja', texto: 'Conte em uma frase o que você vende.', botao: 'Ver produtos', imagem: '/fotos/grupo-1.webp' },
    categorias: { titulo: 'Categorias' }, produtos: { titulo: 'Produtos', qtd: 4, estilo: 'simples' },
    destaque: { titulo: 'Conte uma história', texto: 'Fale sobre uma peça, uma coleção ou a sua marca.', botao: 'Ver mais', imagem: '/fotos/look-1.webp' },
    faixa: { texto: 'Sua frase aqui' }, beneficios: {}, novidades: { titulo: 'Receba novidades', texto: 'Deixe seu e-mail para saber das próximas coleções.' },
  };
  return { id, tipo, ...base[tipo] };
}
export function novaConfig(modelo: string, nome: string): ConfigLoja {
  const m = MODELOS[modelo] || MODELOS.essencial;
  return { nome, modelo: MODELOS[modelo] ? modelo : 'essencial', tema: m.tema, cor: null, fonte: m.fonte, canto: m.canto, cab: m.cab, logo: null, secoes: m.secoes.map((s, i) => ({ ...s, id: `s${i + 1}` })) };
}

/* ---------- produtos de exemplo: site, editor sem produtos e testes ---------- */
const C: Record<string, [string, string]> = { vermelho: ['Vermelho', '#c4122f'], preto: ['Preto', '#26222a'], oliva: ['Oliva', '#6d6f45'], branco: ['Branco', '#f3f0ec'], rosa: ['Rosa', '#f0a3bf'], cinza: ['Cinza mescla', '#a9a8ad'], vinho: ['Vinho', '#6b1730'], caramelo: ['Caramelo', '#b47c48'], jeans: ['Azul jeans', '#5f7a9f'], areia: ['Areia', '#d8c7ac'], verde: ['Verde militar', '#5e6448'], lilas: ['Lilás', '#b7a3d6'], marrom: ['Marrom', '#6a4632'], cru: ['Cru', '#e8dcc4'] };
const L = ['P', 'M', 'G', 'GG'], N = ['36', '38', '40', '42', '44'];
function ex(n: number, nome: string, categoria: string, peca: string, preco: number, cores: string[], tamanhos: string[], peso: number, descricao: string, antigo?: number): Produto {
  const estoque: Record<string, number> = {};
  cores.forEach((c, i) => tamanhos.forEach((t, j) => { estoque[chaveEstoque(C[c][0], t)] = 2 + ((n * 7 + i * 5 + j * 3) % 9); }));
  return {
    id: `exemplo-${n}`, slug: nome.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-'), nome, categoria, descricao, preco, preco_antigo: antigo ?? null, peso,
    comprimento: 30, largura: 24, altura: peso > 500 ? 10 : 5, nome_cor: 'Cor', nome_tam: 'Tamanho', tamanhos, ativo: true, peca3d: peca, estampa3d: null, estoque,
    cores: cores.map((c, i) => ({ nome: C[c][0], hex: C[c][1], fotos: [`/fotos/${peca}-${c}.webp`, ...(i ? [] : [`/fotos/${peca}-${c}-2.webp`])] })),
  };
}
export const EXEMPLOS: Produto[] = [
  ex(1, 'Vestido midi Aurora', 'Vestidos', 'vestido', 18990, ['vermelho', 'preto', 'oliva'], L, 380, 'Vestido midi de alças finas, com cintura marcada e saia ampla. Tecido leve, com caimento solto.', 22990),
  ex(2, 'Camiseta oversized', 'Blusas', 'camiseta', 7990, ['branco', 'preto', 'rosa'], L, 220, 'Camiseta de algodão com modelagem ampla e ombro caído.'),
  ex(3, 'Moletom canguru', 'Casacos', 'moletom', 16990, ['cinza', 'preto', 'vinho'], L, 720, 'Moletom com capuz, bolso canguru e punhos em ribana.'),
  ex(4, 'Saia plissada', 'Saias', 'saia', 12990, ['rosa', 'caramelo', 'preto'], N, 310, 'Saia plissada com cós alto. As pregas acompanham o movimento.'),
  ex(5, 'Calça wide leg', 'Calças', 'calca', 15990, ['jeans', 'preto', 'areia'], N, 540, 'Calça de cintura alta e perna larga, com vinco frontal.'),
  ex(6, 'Jaqueta bomber', 'Casacos', 'jaqueta', 24990, ['verde', 'preto', 'vinho'], L, 680, 'Jaqueta com zíper, bolsos laterais e barra em ribana.', 29990),
  ex(7, 'Regata cropped', 'Blusas', 'regata', 5990, ['branco', 'lilas', 'vermelho'], ['P', 'M', 'G'], 140, 'Regata curta de malha canelada, ajustada ao corpo.'),
  ex(8, 'Bermuda de alfaiataria', 'Calças', 'bermuda', 11990, ['areia', 'marrom'], N, 360, 'Bermuda de cintura alta com botão e bolsos laterais.'),
  ex(9, 'Bolsa tote de lona', 'Acessórios', 'bolsa', 9990, ['cru', 'vermelho'], ['Único'], 420, 'Bolsa grande de lona firme, com duas alças de ombro.'),
  { ...ex(10, 'Camiseta Pôr do sol', 'Blusas', 'camiseta', 8990, ['branco'], L, 220, 'Camiseta oversized com estampa frontal.'), cores: [{ nome: 'Branco', hex: '#f3f0ec', fotos: ['/fotos/camiseta-estampada.webp', '/fotos/camiseta-estampada-2.webp'] }], estampa3d: '/fotos/estampa-sol.webp' },
];
/** Peças de exemplo da Capa viva, já recortadas. Fotos do Unsplash (veja o README). */
const viva = (n: number, k: string, id: number, nome: string, categoria: string, preco: number, cor: string, tom: string, peso: number, descricao: string, r: Omit<Recorte, 'src' | 'de'>): Produto => ({
  ...ex(20 + n, nome, categoria, k, preco, ['preto'], L, peso, descricao), id: `exemplo-${k}${id}`, peca3d: null, estoque: Object.fromEntries(L.map((t, i) => [chaveEstoque(cor, t), 3 + ((n + i) % 5)])),
  cores: [{ nome: cor, hex: tom, fotos: [`/fotos/viva-${k}.webp`], recorte: { src: `/fotos/viva-${k}-r.webp`, de: `/fotos/viva-${k}.webp`, ...r } }],
});
export const EXEMPLOS_VIVA: Produto[] = [
  viva(1, 'casaco', 7, 'Casaco Babado', 'Casacos', 45990, 'Preto', '#2b2628', 780, 'Casaco de lã com babado no fecho e botões de pérola.', { r: 0.4344, pe: true, corta: false, tom: '#332c2f', caixa: [0.22049, 0.145, 0.57906, 0.855] }),
  viva(2, 'conjunto', 3, 'Conjunto Sol', 'Conjuntos', 28990, 'Amarelo', '#f0b400', 690, 'Moletom curto com capuz e calça com punho.', { r: 0.3314, pe: false, corta: false, tom: '#d58f04', caixa: [0.33103, 0.05714, 0.4002, 0.87286] }),
  viva(3, 'macacao', 13, 'Macacão Petróleo', 'Macacões', 32990, 'Petróleo', '#01718e', 520, 'Macacão frente única com lapela de cetim e bolsos.', { r: 0.5487, pe: true, corta: false, tom: '#01718e', caixa: [0.00673, 0.06786, 0.80359, 0.93214] }),
  viva(4, 'pantalona', 8, 'Pantalona Risca', 'Calças', 25990, 'Preto', '#14201b', 480, 'Pantalona de cintura alta com risca branca.', { r: 0.8088, pe: false, corta: false, tom: '#030c09', caixa: [0.1123, 0.31214, 0.82353, 0.68] }),
  viva(5, 'blazer', 9, 'Blazer Camel', 'Casacos', 39990, 'Caramelo', '#b97f52', 720, 'Blazer de lã com dois botões e bolsos com aba.', { r: 0.6449, pe: true, corta: false, tom: '#d4d1ce', caixa: [0.06538, 0.06071, 0.9089, 0.93929] }),
  viva(6, 'vestido', 5, 'Vestido Nuvem', 'Vestidos', 34990, 'Rosa', '#e3c3d2', 560, 'Vestido de tule com poás e mangas bufantes.', { r: 0.6713, pe: true, corta: true, tom: '#d4c8d6', caixa: [0, 0.13286, 0.8754, 0.86714] }),
];
/** Peças de exemplo que combinam com o modelo. */
export const exemplosDe = (c: Pick<ConfigLoja, 'secoes'>) => (c.secoes.some(s => s.variante === 'viva' || s.estilo === 'viva') ? EXEMPLOS_VIVA : EXEMPLOS);
export const REGRAS_EXEMPLO: Regras = { gratis: 29900, pix: 5 };
export const enderecoLoja = (nome: string) => slugLoja(nome) || 'sualoja';
