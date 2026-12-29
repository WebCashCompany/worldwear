'use client';
import type { Recorte } from '@/lib/modelos';
/** Tira o fundo de uma foto já enviada. Com `contorno`, vale o que a pessoa pintou. */
export async function recortarFoto(url: string, contorno?: Blob): Promise<Recorte> {
  const d = new FormData(); d.append('foto', url); if (contorno) d.append('mascara', contorno, 'contorno.png');
  const r = await fetch('/api/recorte', { method: 'POST', body: d }).catch(() => { throw new Error('Sem conexão. Confira a internet e tente de novo.'); }), j = await r.json().catch(() => ({}));
  if (!r.ok || !j.recorte) throw new Error(j.erro || 'Não foi possível tirar o fundo. Tente de novo.'); return j.recorte;
}
