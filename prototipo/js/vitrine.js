// Loja publicada, como o cliente final vê.
import { E, avisar } from './dados.js';
import { criarLoja } from './loja.js';
export function montar(app) { const d = document.createElement('div'); app.append(d); const l = criarLoja(d, { loja: E.publicada, modo: 'real' }); return () => l.destruir(); }
