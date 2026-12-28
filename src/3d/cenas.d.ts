export type Giro = { cor(hex: string): void; destruir(): void };
export function montarGiro(el: HTMLElement, op: { peca: string; cor: string; cores?: string[]; estampa?: string | null; parado?: boolean; perto?: number }): Promise<Giro>;
export type PecaPalco = { nome: string; peca: string; cores: { hex: string }[]; estampa?: string | null };
export type Palco = { cor(i: number): void; ir(d: 1 | -1): void; destruir(): void };
export function montarPalco<T extends PecaPalco>(el: HTMLElement, op: { lista: T[]; fonte: string; escuro: boolean; parado?: boolean; aoTrocar?: (p: T) => void }): Promise<Palco>;
