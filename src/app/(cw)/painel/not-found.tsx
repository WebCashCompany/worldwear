import Link from 'next/link';
export default function NaoAchou() { return <div className="vazio"><h1 className="h2p">Não encontramos o que você abriu</h1><p>Pode ter sido excluído ou o endereço está errado.</p><p style={{ marginTop: 14 }}><Link className="bt" href="/painel">Voltar ao início</Link></p></div>; }
