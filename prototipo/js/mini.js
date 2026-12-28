// Miniatura viva: desenha a loja no tamanho real e reduz para caber na moldura.
import { criarLoja } from './loja.js';
export function miniatura(moldura, loja, { largura = 1280, modo = 'mini' } = {}) {
  const lona = document.createElement('div'); lona.className = 'lona'; const d = document.createElement('div'); lona.append(d); moldura.append(lona); lona.setAttribute('aria-hidden', 'true'); lona.inert = true;
  const l = criarLoja(d, { loja, modo }); const aj = () => { const w = moldura.clientWidth; if (!w) return; const base = w < 520 && largura > 900 && moldura.clientHeight > 300 ? 390 : largura, k = w / base; lona.style.width = base + 'px'; lona.style.transform = `scale(${k})`; };
  const ro = new ResizeObserver(aj); ro.observe(moldura); aj(); return { atualizar: l.atualizar, destruir() { ro.disconnect(); l.destruir(); lona.remove(); } };
}
