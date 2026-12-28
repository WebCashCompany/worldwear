'use client';
/** Reduz a foto no próprio aparelho antes de enviar: gasta menos internet e sobe mais rápido. */
async function reduzir(f: File): Promise<Blob> {
  if (!/^image\/(jpeg|png|webp|heic|heif|avif)$/.test(f.type)) return f;
  try {
    const i = await createImageBitmap(f, { imageOrientation: 'from-image' }), k = Math.min(1, 1800 / Math.max(i.width, i.height)); if (k === 1 && f.size < 1.5e6) return f;
    const c = document.createElement('canvas'); c.width = Math.round(i.width * k); c.height = Math.round(i.height * k); c.getContext('2d')!.drawImage(i, 0, 0, c.width, c.height); i.close();
    const b = await new Promise<Blob | null>(ok => c.toBlob(ok, 'image/webp', 0.9)); return b && b.size < f.size ? b : f;
  } catch { return f; } // o servidor ainda tenta ler o original
}
export async function enviarFoto(f: File, uso: 'foto' | 'logo' = 'foto'): Promise<string> {
  const d = new FormData(); d.append('arquivo', await reduzir(f), 'foto'); d.append('uso', uso);
  const r = await fetch('/api/envio', { method: 'POST', body: d }).catch(() => { throw new Error('Sem conexão. Confira a internet e tente de novo.'); }), j = await r.json().catch(() => ({}));
  if (!r.ok || !j.url) throw new Error(j.erro || 'Não foi possível enviar a foto. Tente de novo.'); return j.url;
}
