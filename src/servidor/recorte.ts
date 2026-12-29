import 'server-only';
import sharp from 'sharp';
import { compor } from '@/lib/compor';
import type { Recorte } from '@/lib/modelos';
import { Aviso } from './config';
import { guardarPar, ler, temEspaco } from './imagens';

const URL_RECORTE = () => process.env.RECORTE_URL || '';
const LADO = 1400;
/** Tira o fundo de uma foto já enviada pela loja. Com `mascara`, usa o contorno corrigido à mão. */
export async function recortar(loja: string, url: string, mascara?: Buffer): Promise<Recorte> {
  if (!new RegExp(`^/imagens/lojas/${loja}/[0-9a-f-]{36}-g\\.webp$`).test(url)) throw new Aviso('Envie a foto de novo para tirar o fundo.');
  await temEspaco(loja);
  const corpo = await ler(url.slice('/imagens/'.length)); if (!corpo) throw new Aviso('A foto não foi encontrada. Envie de novo.');
  const foto = Buffer.from(await new Response(corpo).arrayBuffer()), { data, info } = await sharp(foto).resize(LADO, LADO, { fit: 'inside', withoutEnlargement: true }).ensureAlpha().raw().toBuffer({ resolveWithObject: true }), { width: w, height: h } = info, n = w * h;
  const rgb = new Uint8Array(n * 3), alfa = new Uint8Array(n); let vazios = 0;
  for (let i = 0; i < n; i++) { rgb[i * 3] = data[i * 4]; rgb[i * 3 + 1] = data[i * 4 + 1]; rgb[i * 3 + 2] = data[i * 4 + 2]; if ((alfa[i] = data[i * 4 + 3]) < 12) vazios++; }
  const cinza = (b: Buffer) => sharp(b, { limitInputPixels: 20_000_000 }).resize(w, h, { fit: 'fill' }).removeAlpha().extractChannel(0).raw().toBuffer().catch(() => { throw new Aviso('Não foi possível ler o contorno. Tente de novo.'); });
  const pronta = !mascara && vazios > n * 0.04, m = mascara ? await cinza(mascara) : pronta ? alfa : await cinza(await pedirMascara(foto)); // PNG que já veio sem fundo é usado como está
  const c = compor(rgb, m, w, h, !!mascara || pronta); if (!c) throw new Aviso('Não achamos a peça nesta foto. Tente outra, com a peça inteira e bem iluminada.');
  const faz = (lado: number, q: number) => sharp(c.rgba, { raw: { width: c.w, height: c.h, channels: 4 } }).resize(lado, lado, { fit: 'inside', withoutEnlargement: true }).webp({ quality: q, alphaQuality: 90 }).toBuffer();
  return { src: await guardarPar(loja, await faz(LADO, 84), await faz(640, 80)), de: url, r: c.r, pe: c.pe, corta: c.corta, tom: c.tom, caixa: c.caixa };
}
async function pedirMascara(foto: Buffer) {
  const fora = () => new Aviso('O recorte automático está fora do ar. Tente de novo em instantes ou envie um PNG sem fundo.'); if (!URL_RECORTE()) throw fora();
  const r = await fetch(URL_RECORTE(), { method: 'POST', body: new Uint8Array(foto), signal: AbortSignal.timeout(45_000) }).catch(e => { console.error('Recorte não respondeu', (e as Error).message); throw fora(); });
  if (r.status === 503) throw new Aviso('Há muitas fotos na fila do recorte. Tente de novo em um minuto.'); if (!r.ok) { console.error('Recorte recusou', r.status); throw r.status === 422 ? new Aviso('Não foi possível ler esta foto. Use JPG, PNG ou WebP.') : fora(); }
  return Buffer.from(await r.arrayBuffer());
}
