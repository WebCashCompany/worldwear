import 'server-only';
import { AwsClient } from 'aws4fetch';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';
import sharp from 'sharp';
import { banco, certo } from './banco';
import { Aviso, config, type Config } from './config';

sharp.concurrency(1); // servidor pequeno: uma foto por vez não trava a loja
const PASTA = process.env.PASTA_IMAGENS || join(/*turbopackIgnore: true*/ process.cwd(), 'dados', 'imagens');
export const LIMITE_IMAGENS = 6000;
export const r2Ligado = (c: Config) => !!(c.r2_conta && c.r2_bucket && c.r2_chave && c.r2_segredo);
const r2 = (c: Config) => ({ cliente: new AwsClient({ accessKeyId: c.r2_chave!, secretAccessKey: c.r2_segredo!, service: 's3', region: 'auto' }), base: `${process.env.R2_URL || `https://${c.r2_conta}.r2.cloudflarestorage.com`}/${c.r2_bucket}/` });

export async function gravar(chave: string, dados: Buffer, c: Config) {
  if (r2Ligado(c)) {
    const { cliente, base } = r2(c);
    const r = await cliente.fetch(base + chave, { method: 'PUT', body: new Uint8Array(dados), headers: { 'content-type': 'image/webp', 'cache-control': 'public, max-age=31536000, immutable' }, signal: AbortSignal.timeout(20_000) });
    if (!r.ok) { console.error('R2 recusou o envio', r.status, (await r.text()).slice(0, 300)); throw new Aviso('Não foi possível guardar a foto agora. Tente de novo em instantes.'); }
    return;
  }
  const arq = join(/*turbopackIgnore: true*/ PASTA, chave); await mkdir(join(arq, '..'), { recursive: true }); await writeFile(arq, dados);
}
export async function ler(chave: string): Promise<BodyInit | null> {
  const c = await config();
  if (r2Ligado(c)) { const { cliente, base } = r2(c); const r = await cliente.fetch(base + chave, { signal: AbortSignal.timeout(15_000) }); if (r.ok) return r.body; }
  return readFile(join(/*turbopackIgnore: true*/ PASTA, chave)).then(b => new Uint8Array(b)).catch(() => null);
}

export async function temEspaco(loja: string) {
  const { count } = await banco().from('imagens').select('chave', { count: 'exact', head: true }).eq('loja_id', loja);
  if ((count || 0) >= LIMITE_IMAGENS) throw new Aviso('A loja chegou ao limite de fotos. Fale com o suporte da Cashwear.');
}
/** Recebe a foto, confere se é imagem de verdade, tira localização e outros dados, reduz e guarda em dois tamanhos. */
export async function guardarImagem(loja: string, arquivo: File, uso: 'foto' | 'logo') {
  if (arquivo.size > 15 * 1024 * 1024) throw new Aviso('A foto passa de 15 MB. Escolha uma menor.');
  await temEspaco(loja);
  const bruto = Buffer.from(await arquivo.arrayBuffer());
  const reduz = (lado: number, q: number) => sharp(bruto, { limitInputPixels: 60_000_000, failOn: 'error' }).rotate().resize(lado, lado, { fit: 'inside', withoutEnlargement: true }).webp({ quality: q }).toBuffer();
  let g: Buffer, p: Buffer;
  try {
    const m = await sharp(bruto, { limitInputPixels: 60_000_000 }).metadata();
    if (!['jpeg', 'png', 'webp', 'heif', 'gif', 'svg', 'tiff', 'avif'].includes(m.format || '')) throw 0;
    [g, p] = [await reduz(uso === 'logo' ? 480 : 1500, 82), await reduz(uso === 'logo' ? 240 : 560, 78)];
  } catch { throw new Aviso('Não foi possível ler esta foto. Use JPG, PNG ou WebP.'); }
  return guardarPar(loja, g, p);
}
/** Guarda a versão grande e a pequena com o mesmo nome. */
export async function guardarPar(loja: string, g: Buffer, p: Buffer) {
  const c = await config(), id = randomUUID(), chave = `lojas/${loja}/${id}-g.webp`;
  await Promise.all([gravar(chave, g, c), gravar(`lojas/${loja}/${id}-p.webp`, p, c)]);
  await certo(banco().from('imagens').insert({ chave, loja_id: loja, bytes: g.length + p.length }).select('chave'));
  return `/imagens/${chave}`;
}
/** Troca o caminho interno pelo endereço público do R2, para a foto sair direto da rede da Cloudflare. */
export function comEnderecoPublico<T>(dado: T, c: Config): T {
  if (!c.r2_publico || !r2Ligado(c)) return dado;
  return JSON.parse(JSON.stringify(dado).replaceAll('"/imagens/', `"${c.r2_publico.replace(/\/$/, '')}/`));
}
