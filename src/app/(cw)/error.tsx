'use client';
export default function Erro({ reset }: { reset: () => void }) { return <main className="tx"><h1 className="dis">A página não abriu</h1><p>Foi um problema nosso, não seu. Nada do que você salvou se perdeu.</p><p style={{ marginTop: 20 }}><button className="bt" onClick={reset}>Tentar de novo</button></p></main>; }
