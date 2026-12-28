import type { Metadata } from 'next';
import '@/css/fontes.css';
import '@/css/base.css';
import '@/css/sistema.css';
export const metadata: Metadata = { title: 'Página não encontrada' };
export default function NaoAchou() { return <html lang="pt-BR"><body><main className="tx"><h1 className="dis">Não encontramos esta página</h1><p>O endereço pode ter mudado ou foi digitado errado.</p><p style={{ marginTop: 20 }}><a className="bt" href="/">Ir para o início</a></p></main></body></html>; }
