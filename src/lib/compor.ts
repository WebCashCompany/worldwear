// Junta foto e máscara: limpa sobras, tira o halo do fundo antigo nas bordas, enquadra e descobre a cor da peça.
export type Composto = { rgba: Uint8Array; w: number; h: number; caixa: [number, number, number, number]; r: number; pe: boolean; corta: boolean; tom: string };
const claro = (v: number) => (v < 0 ? 0 : v > 255 ? 255 : v);

export function compor(rgb: Uint8Array, mascara: Uint8Array, w: number, h: number, feitaAMao = false): Composto | null {
  const n = w * h, a = new Uint8Array(n), dono = new Int32Array(n), fila = new Int32Array(n), tam = [0];
  for (let i = 0; i < n; i++) a[i] = feitaAMao ? mascara[i] : claro((mascara[i] - 26) * 1.2);
  // partes separadas: fica a maior e as que têm tamanho de verdade, como bolsa e sapato
  for (let i = 0; i < n; i++) {
    if (a[i] <= 90 || dono[i]) continue; const k = tam.length; let s = 0, e = 0; fila[e++] = i; dono[i] = k;
    while (s < e) { const p = fila[s++], x = p % w; if (x && a[p - 1] > 90 && !dono[p - 1]) { dono[p - 1] = k; fila[e++] = p - 1; } if (x < w - 1 && a[p + 1] > 90 && !dono[p + 1]) { dono[p + 1] = k; fila[e++] = p + 1; } if (p >= w && a[p - w] > 90 && !dono[p - w]) { dono[p - w] = k; fila[e++] = p - w; } if (p < n - w && a[p + w] > 90 && !dono[p + w]) { dono[p + w] = k; fila[e++] = p + w; } }
    tam.push(e);
  }
  const maior = Math.max(...tam); if (maior < n * 0.004) return null; const vale = tam.map(t => t >= maior * (feitaAMao ? 0.002 : 0.035));
  // borda macia só perto do que ficou; manchas soltas somem
  const perto = new Uint8Array(n); let s = 0, e = 0; for (let i = 0; i < n; i++) if (dono[i] && vale[dono[i]]) { perto[i] = 1; fila[e++] = i; }
  while (s < e) { const p = fila[s++], v = perto[p]; if (v > 9) continue; const x = p % w; for (const t of [x ? p - 1 : -1, x < w - 1 ? p + 1 : -1, p - w, p + w]) if (t >= 0 && t < n && !perto[t] && a[t] > 0 && !dono[t]) { perto[t] = v + 1; fila[e++] = t; } }
  for (let i = 0; i < n; i++) if (!perto[i]) a[i] = 0;
  // cor da borda vem de dentro da peça, para não sobrar o fundo antigo no contorno
  const c = new Uint8Array(rgb), ok = new Uint8Array(n); let frente: number[] = []; for (let i = 0; i < n; i++) if (a[i] >= 246) ok[i] = 1;
  for (let i = 0; i < n; i++) if (a[i] && !ok[i]) { const x = i % w; if ((x && ok[i - 1]) || (x < w - 1 && ok[i + 1]) || ok[i - w] || ok[i + w]) frente.push(i); }
  for (let v = 0; v < 12 && frente.length; v++) {
    const prox: number[] = [], pinta: number[] = [];
    for (const i of frente) { if (ok[i]) continue; const x = i % w; let q = 0, r = 0, g = 0, b = 0; for (const t of [x ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) { if (t < 0 || t >= n) continue; if (ok[t]) { q++; r += c[t * 3]; g += c[t * 3 + 1]; b += c[t * 3 + 2]; } else if (a[t]) prox.push(t); } if (q) pinta.push(i, r / q, g / q, b / q); }
    for (let k = 0; k < pinta.length; k += 4) { const i = pinta[k]; ok[i] = 1; c[i * 3] = pinta[k + 1]; c[i * 3 + 1] = pinta[k + 2]; c[i * 3 + 2] = pinta[k + 3]; } frente = prox;
  }
  let x0 = w, x1 = -1, y0 = h, y1 = -1; for (let i = 0; i < n; i++) if (a[i] > 40) { const x = i % w, y = (i / w) | 0; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } if (x1 < x0) return null;
  const W = x1 - x0 + 1, H = y1 - y0 + 1, rgba = new Uint8Array(W * H * 4); let pe = 0, lado = 0;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = (y + y0) * w + x + x0, o = (y * W + x) * 4; rgba[o] = c[i * 3]; rgba[o + 1] = c[i * 3 + 1]; rgba[o + 2] = c[i * 3 + 2]; rgba[o + 3] = a[i]; }
  for (let x = 0; x < w; x++) if (a[(h - 3) * w + x] > 90) pe++; for (let y = 0; y < h; y++) { if (a[y * w + 2] > 90) lado++; if (a[y * w + w - 3] > 90) lado++; }
  return { rgba, w: W, h: H, caixa: [x0 / w, y0 / h, W / w, H / h].map(v => +v.toFixed(5)) as Composto['caixa'], r: +(W / H).toFixed(4), pe: pe > W * 0.1, corta: lado > H * 0.04, tom: tomDaPeca(rgba, W, H) };
}
/** Cor que mais aparece no meio do recorte. Pele pesa pouco, para ganhar a roupa. */
function tomDaPeca(p: Uint8Array, w: number, h: number) {
  const m = new Map<number, [number, number, number, number]>(), passo = Math.max(1, Math.round(Math.sqrt((w * h) / 40000)));
  for (let y = Math.round(h * 0.22); y < h * 0.8; y += passo) for (let x = 0; x < w; x += passo) {
    const i = (y * w + x) * 4; if (p[i + 3] < 230) continue; const r = p[i], g = p[i + 1], b = p[i + 2], mx = Math.max(r, g, b), mn = Math.min(r, g, b), pele = r > g && g > b * 0.95 && mx > 70 && (mx - mn) / mx > 0.14 && (mx - mn) / mx < 0.62 && r - g < 90 && r - g > 12, q = pele ? 0.2 : 1 + (mx - mn) / 200, k = ((r >> 5) << 10) | ((g >> 5) << 5) | (b >> 5), o = m.get(k) || [0, 0, 0, 0];
    o[0] += q; o[1] += r * q; o[2] += g * q; o[3] += b * q; m.set(k, o);
  }
  const v = [...m.values()].sort((a, b) => b[0] - a[0])[0] || [1, 120, 120, 120]; return '#' + [1, 2, 3].map(i => Math.round(v[i] / v[0]).toString(16).padStart(2, '0')).join('');
}
