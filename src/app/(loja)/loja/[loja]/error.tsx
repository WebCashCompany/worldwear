'use client';
export default function Erro({ reset }: { reset: () => void }) {
  return <main className="lj-branco" style={{ minHeight: '60vh' }}><h1>A página não abriu</h1><p>Foi um problema nosso, não seu. Tente de novo.</p><button className="lj-bt" onClick={reset}>Tentar de novo</button></main>;
}
