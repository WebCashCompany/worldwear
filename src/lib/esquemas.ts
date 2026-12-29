// Validação de tudo que chega de fora. O servidor nunca confia na tela.
import { z } from 'zod';
import { UFS, cpfValido, cnpjValido, digitos, emailValido, idade, limpaCnpj } from './regras';
import { FONTES, MODELOS, PECAS_3D } from './modelos';

const txt = (max: number, min = 0) => z.string().trim().min(min).max(max);
const chaves = <T extends object>(o: T) => Object.keys(o) as [string, ...string[]];
export const cor = z.string().regex(/^#[0-9a-f]{6}$/i);
/** Só imagens do próprio sistema: as prontas ou as enviadas pela loja. */
export const imagem = z.string().max(200).regex(/^\/(fotos\/[\w-]+\.(webp|svg)|imagens\/lojas\/[0-9a-f-]{36}\/[0-9a-f-]{36}-g\.webp)$/);

const fracao = z.number().min(-0.01).max(1.01);
export const esquemaRecorte = z.object({ src: imagem, de: imagem, r: z.number().min(0.02).max(50), pe: z.boolean(), corta: z.boolean(), tom: cor, caixa: z.tuple([fracao, fracao, fracao, fracao]) });

export const esquemaConfig = z.object({
  nome: txt(24, 1), modelo: z.enum(chaves(MODELOS)), tema: z.enum(['claro', 'escuro', 'auto']), cor: cor.nullable(),
  fonte: z.enum(chaves(FONTES)), canto: z.number().int().min(0).max(28), cab: z.enum(['centro', 'linha', 'busca']), logo: imagem.nullable(),
  secoes: z.array(z.object({
    id: z.string().regex(/^[\w-]{1,24}$/), tipo: z.enum(['aviso', 'capa', 'categorias', 'produtos', 'destaque', 'faixa', 'beneficios', 'novidades']),
    titulo: z.string().max(90).optional(), texto: z.string().max(400).optional(), botao: z.string().max(30).optional(),
    variante: z.enum(['viva', 'foto', 'editorial', 'drop', 'podio', 'mosaico']).optional(), imagem: imagem.optional(),
    produto: z.string().max(40).nullable().optional(), lista: z.array(z.string().max(40)).max(8).optional(), fim: z.iso.datetime().nullable().optional(),
    qtd: z.number().int().min(1).max(40).optional(), estilo: z.enum(['viva', 'simples', 'alto', 'bloco', 'compacto']).optional(), filtros: z.boolean().optional(), cores: z.enum(['peca', 'loja']).optional(),
    tons: z.record(z.string().max(40), z.object({ campo: cor, letra: cor })).refine(o => Object.keys(o).length <= 40).optional(), inicio: z.number().int().min(0).max(40).optional(),
  })).max(30),
});

const fone = z.string().transform(digitos).pipe(z.string().regex(/^\d{10,11}$/, 'Digite o celular com DDD.'));
const cep = z.string().transform(digitos).pipe(z.string().length(8, 'O CEP tem 8 números.'));
export const esquemaEndereco = z.object({
  cep, rua: txt(120, 1), numero: txt(20, 1), complemento: txt(80).default(''), bairro: txt(80, 1), cidade: txt(80, 1), uf: z.enum(UFS as [string, ...string[]]),
});
export const esquemaLojista = esquemaEndereco.extend({
  tipo: z.enum(['cpf', 'cnpj']), nome: txt(120).regex(/\S+\s+\S+/, 'Digite nome e sobrenome.'),
  cpf: z.string().transform(digitos).refine(cpfValido, 'CPF inválido. Confira os números.'),
  cnpj: z.string().default('').transform(limpaCnpj), razao: txt(160).default(''),
  nascimento: z.iso.date().refine(d => idade(d) >= 18 && idade(d) < 115, 'É preciso ter 18 anos ou mais.'), telefone: fone,
}).superRefine((d, c) => {
  if (d.tipo !== 'cnpj') return;
  if (!cnpjValido(d.cnpj)) c.addIssue({ code: 'custom', path: ['cnpj'], message: 'CNPJ inválido. Confira os 14 caracteres.' });
  if (d.razao.length < 3) c.addIssue({ code: 'custom', path: ['razao'], message: 'Digite a razão social.' });
});

export const esquemaProduto = z.object({
  id: z.uuid().nullable(), nome: txt(80, 1), categoria: txt(40, 1), descricao: txt(4000),
  preco: z.number().int().min(1).max(99999999), preco_antigo: z.number().int().max(99999999).nullable(),
  peso: z.number().int().min(1).max(30000), comprimento: z.number().int().min(1).max(100), largura: z.number().int().min(1).max(100), altura: z.number().int().min(1).max(100),
  nome_cor: txt(20, 1), nome_tam: txt(20, 1), tamanhos: z.array(txt(20, 1)).min(1).max(20),
  cores: z.array(z.object({ nome: txt(30, 1).refine(s => !s.includes('|')), hex: cor, fotos: z.array(imagem).max(8), recorte: esquemaRecorte.nullish() })).min(1).max(20),
  peca3d: z.enum(chaves(PECAS_3D)).nullable(), estampa3d: imagem.nullable(),
  estoque: z.array(z.object({ cor: txt(30, 1), tam: txt(20, 1), qtd: z.number().int().min(0).max(99999), antes: z.number().int().min(0).max(99999) })).max(400),
}).refine(p => !p.preco_antigo || p.preco_antigo > p.preco, { path: ['preco_antigo'], message: 'O preço antigo precisa ser maior que o atual.' })
  .refine(p => new Set(p.cores.map(c => c.nome)).size === p.cores.length, { path: ['cores'], message: 'Há duas opções com o mesmo nome.' });
export type EntradaProduto = z.input<typeof esquemaProduto>;

export const esquemaItens = z.array(z.object({ produto_id: z.uuid(), cor: z.string().max(30), tam: z.string().max(20), qtd: z.number().int().min(1).max(99) })).min(1).max(50);
export const esquemaCompra = z.object({
  loja: z.uuid(), itens: esquemaItens,
  cliente: z.object({
    nome: txt(120).regex(/\S+\s+\S+/, 'Digite nome e sobrenome.'), email: z.string().trim().refine(emailValido, 'Digite um e-mail válido.'),
    telefone: fone, cpf: z.string().transform(digitos).refine(cpfValido, 'CPF inválido. Confira os números.'),
  }),
  endereco: esquemaEndereco.nullable(), envio: z.string().max(40), pagamento: z.enum(['pix', 'cartao', 'pix_chave']),
}).refine(c => c.envio === 'retirada' || c.endereco, { path: ['endereco.cep'], message: 'Preencha o endereço de entrega.' });

/** Primeiro erro de cada campo, em texto simples. */
export function erros(e: z.ZodError) {
  const o: Record<string, string> = {};
  for (const i of e.issues) { const k = i.path.join('.') || 'geral'; o[k] ??= i.code === 'custom' || i.message.match(/[áéíóúãç.]$/) ? i.message : 'Confira este campo.'; }
  return o;
}
