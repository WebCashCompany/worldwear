import { hex } from '@/lib/regras';

/** Lê as cores que mais aparecem no logo, ignorando fundo transparente, branco e quase branco. */
export async function coresDoLogo(url: string): Promise<string[]> {
  const i = new Image(); i.src = url; await i.decode();
  const c = document.createElement('canvas'), n = 64; c.width = c.height = n; const x = c.getContext('2d', { willReadFrequently: true })!; x.drawImage(i, 0, 0, n, n);
  const d = x.getImageData(0, 0, n, n).data, b = new Map<string, { n: number; r: number; g: number; b: number }>();
  for (let j = 0; j < d.length; j += 4) {
    if (d[j + 3] < 128) continue; const [r, g, a] = [d[j], d[j + 1], d[j + 2]], mx = Math.max(r, g, a), mn = Math.min(r, g, a), k = `${r >> 5},${g >> 5},${a >> 5}`, o = b.get(k) || { n: 0, r: 0, g: 0, b: 0 }, p = mn > 235 ? 0.02 : 1 + (mx - mn) / 60;
    o.n += p; o.r += r * p; o.g += g * p; o.b += a * p; b.set(k, o);
  }
  const out: number[][] = []; for (const o of [...b.values()].sort((p, q) => q.n - p.n)) { const q = [o.r / o.n, o.g / o.n, o.b / o.n]; if (out.every(z => Math.hypot(z[0] - q[0], z[1] - q[1], z[2] - q[2]) > 60)) out.push(q); if (out.length === 5) break; }
  return out.map(q => hex(q[0], q[1], q[2]));
}
