const I = {
  sacola: 'M6 8h12l1 12H5L6 8Zm3 0V6.5a3 3 0 0 1 6 0V8', busca: 'M11 5a6 6 0 1 0 0 12 6 6 0 0 0 0-12Zm4.5 10.5L20 20', fecha: 'M6 6l12 12M18 6 6 18', caixa: 'M4 8l8-4 8 4v9l-8 4-8-4V8Zm0 0 8 4 8-4M12 12v9',
  pix: 'M12 3l9 9-9 9-9-9 9-9Zm-4 9 4 4 4-4-4-4-4 4Z', troca: 'M4 9h13l-3-3M20 15H7l3 3', casa: 'M4 11l8-7 8 7v9h-5v-6H9v6H4v-9Z', etiqueta: 'M4 4h8l8 8-8 8-8-8V4Zm4 4h.01',
  pessoas: 'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Zm-6 9c0-4 2.5-6 6-6s6 2 6 6M16 4.5a3.5 3.5 0 0 1 0 6.5M18 14.5c2 .8 3 2.6 3 5.5', camiao: 'M3 6h11v10H3V6Zm11 4h4l3 3v3h-7v-6ZM7 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4Zm10 0a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z',
  pincel: 'M14 4l6 6-9 9H5v-6l9-9Zm-3 3 6 6', globo: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Zm-9 9h18M12 3c3 3 3 15 0 18-3-3-3-15 0-18', recibo: 'M6 3h12v18l-3-2-3 2-3-2-3 2V3Zm3 5h6M9 12h6', sol: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8Zm0-5v2m0 14v2M3 12h2m14 0h2M5.6 5.6 7 7m10 10 1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4',
  lua: 'M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5Z', sobe: 'M6 15l6-6 6 6', desce: 'M6 9l6 6 6-6', lixo: 'M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13', mais: 'M12 5v14M5 12h14', desfaz: 'M9 7 4 12l5 5M4 12h10a6 6 0 0 1 6 6', refaz: 'M15 7l5 5-5 5M20 12H10a6 6 0 0 0-6 6',
  celular: 'M7 3h10v18H7V3Zm4 15h2', tela: 'M3 5h18v11H3V5Zm6 15h6M12 16v4', certo: 'M5 12.5 10 17 19 7', alerta: 'M12 4 2.5 20h19L12 4Zm0 6v5m0 2.5v.01', olho: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Zm10-3a3 3 0 1 0 0 6 3 3 0 0 0 0-6', esq: 'M15 5l-7 7 7 7', dir: 'M9 5l7 7-7 7',
  cubo: 'M12 3l8 4.5v9L12 21l-8-4.5v-9L12 3Zm0 9 8-4.5M12 12v9M12 12 4 7.5', lapis: 'M4 20l1-5L16 4l4 4L9 19l-5 1Z', loja: 'M4 9l1.5-5h13L20 9M4 9v11h16V9M4 9a2.7 2.7 0 0 0 5.300 0 2.700 2.700 0 0 0 5.400 0A2.700 2.700 0 0 0 20 9M10 20v-6h4v6', sair: 'M14 4H5v16h9M10 12h10m-3-3 3 3-3 3', cadeado: 'M6 11h12v9H6v-9Zm2.500 0V8a3.500 3.500 0 0 1 7 0v3', copiar: 'M9 9h11v11H9V9Zm-3 6H4V4h11v2', fone: 'M5 4h4l2 5-2.500 1.500a11 11 0 0 0 5 5L15 13l5 2v4c0 1-1 2-2 2A14 14 0 0 1 3 6c0-1 1-2 2-2Z',
};
export type NomeIcone = keyof typeof I;
export const Icone = ({ n, t = 20 }: { n: NomeIcone; t?: number }) => (
  <svg className="ico" width={t} height={t} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={I[n]} /></svg>
);
