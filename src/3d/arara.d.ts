export type PecaArara = { peca: string; cor: string; estampa?: string; cores?: string[]; giro?: number; brilho?: number };
export type Arara = { nomear(t: string): void; empurrar(v: number): void; destruir(): void };
export function montarArara(el: HTMLElement, op: { nome?: string; pecas: PecaArara[]; aoClicar?: (p: PecaArara) => void; parado?: boolean }): Promise<Arara>;
