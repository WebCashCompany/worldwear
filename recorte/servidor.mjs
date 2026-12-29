// Recebe uma foto e devolve a máscara da pessoa ou da peça em PNG cinza. Só o sistema fala com este serviço, pela rede interna.
import { createServer } from 'node:http';
import ort from 'onnxruntime-node';
import sharp from 'sharp';

const N = 1024, MODELO = process.env.MODELO || new URL('./modelo.onnx', import.meta.url).pathname, PORTA = +(process.env.PORT || 7000), DESCANSO = 4 * 60_000, FILA = 12, LIMITE = 12 * 1024 * 1024;
sharp.concurrency(1);
let sessao = null, dorme = null, fila = Promise.resolve(), esperando = 0;
const abrir = () => (sessao ??= ort.InferenceSession.create(MODELO, { enableCpuMemArena: false, enableMemPattern: false, intraOpNumThreads: +(process.env.NUCLEOS || 2), interOpNumThreads: 1, logSeverityLevel: 3 }));
/** Sem fotos por alguns minutos, solta a memória do modelo. Volta sozinho em cerca de um segundo. */
const descansar = () => { clearTimeout(dorme); dorme = setTimeout(async () => { const s = sessao; sessao = null; await (await s)?.release().catch(() => {}); globalThis.gc?.(); }, DESCANSO); dorme.unref(); };

async function mascara(bruto) {
  const px = await sharp(bruto, { limitInputPixels: 60_000_000 }).rotate().resize(N, N, { fit: 'fill' }).flatten({ background: '#ffffff' }).removeAlpha().toColourspace('srgb').raw().toBuffer(), x = new Float32Array(3 * N * N);
  for (let i = 0; i < N * N; i++) for (let c = 0; c < 3; c++) x[c * N * N + i] = px[i * 3 + c] / 255;
  const s = await abrir(), o = await s.run({ [s.inputNames[0]]: new ort.Tensor('float32', x, [1, 3, N, N]) }), r = o[s.outputNames[0]].data, b = Buffer.alloc(N * N);
  let a = Infinity, z = -Infinity; for (let i = 0; i < N * N; i++) { if (r[i] < a) a = r[i]; if (r[i] > z) z = r[i]; }
  for (let i = 0; i < N * N; i++) b[i] = ((r[i] - a) / (z - a || 1)) * 255;
  return sharp(b, { raw: { width: N, height: N, channels: 1 } }).png({ compressionLevel: 3 }).toBuffer();
}
const ler = req => new Promise((ok, mau) => { const l = []; let n = 0; req.on('data', d => { n += d.length; if (n > LIMITE) { mau(Object.assign(new Error('grande'), { codigo: 413 })); req.destroy(); } else l.push(d); }); req.on('end', () => ok(Buffer.concat(l))); req.on('error', mau); });

const servidor = createServer(async (req, res) => {
  const fim = (c, t) => { if (!res.headersSent) res.writeHead(c, { 'content-type': 'text/plain; charset=utf-8' }); res.end(t); };
  if (req.method === 'GET' && req.url === '/saude') return fim(200, 'ok');
  if (req.method !== 'POST') return fim(404, 'nada aqui');
  if (esperando >= FILA) return fim(503, 'fila cheia');
  esperando++;
  try {
    const foto = await ler(req), vez = fila.then(() => (res.destroyed ? null : mascara(foto))); fila = vez.catch(() => {}); // uma por vez: a memória não dobra
    const m = await vez; if (m) { res.writeHead(200, { 'content-type': 'image/png' }); res.end(m); }
  } catch (e) { console.error(e.message); fim(e.codigo || 422, 'foto ilegível'); }
  finally { esperando--; descansar(); }
});
servidor.requestTimeout = 60_000; servidor.listen(PORTA, () => console.log(`Recorte pronto na porta ${PORTA}`));
for (const s of ['SIGTERM', 'SIGINT']) process.on(s, () => { servidor.close(() => process.exit(0)); setTimeout(() => process.exit(0), 3000).unref(); });
