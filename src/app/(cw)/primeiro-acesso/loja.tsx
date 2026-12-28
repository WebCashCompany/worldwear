'use client';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { MODELOS, novaConfig } from '@/lib/modelos';
import { DOMINIO, slugInvalido, slugLoja } from '@/lib/regras';
import { useAcao } from '@/ui/avisos';
import { Campo } from '@/ui/campo';
import { Miniatura } from '@/ui/mini';
import { nomeLivre, salvarLoja } from './acoes';

export function EscolherLoja({ nome: n0, modelo: m0 }: { nome: string; modelo: string }) {
  const r = useRouter(), [nome, setNome] = useState(n0), [modelo, setModelo] = useState(m0), [erro, setErro] = useState(''), [livre, setLivre] = useState<boolean | null>(null), [rodando, rodar] = useAcao(), slug = slugLoja(nome);
  useEffect(() => { setLivre(null); if (slugInvalido(slug)) return; let vale = true; const t = setTimeout(() => nomeLivre(slug).then(x => vale && x.ok && setLivre(x.livre)).catch(() => {}), 450); return () => { vale = false; clearTimeout(t); }; }, [slug]);
  useEffect(() => { if (!n0) try { const g = sessionStorage.getItem('cw-nome'); if (g) setNome(g.slice(0, 24)); } catch { /* sem nome guardado */ } }, [n0]);
  const minis = useMemo(() => Object.entries(MODELOS).map(([k, m]) => [k, m, novaConfig(k, n0 || 'Sua loja')] as const), [n0]);
  const mau = erro || (livre === false ? `${slug}.${DOMINIO} já está em uso. Tente outro nome.` : '');
  const envia = async (e: React.FormEvent) => { e.preventDefault(); const m = slugInvalido(slug); setErro(m); if (m || livre === false) return document.getElementById('nl')?.focus(); const x = await rodar(() => salvarLoja(nome, modelo), { calado: true }); if (x?.ok) r.push('/primeiro-acesso?etapa=contrato'); else if (x) { setErro(x.erro); document.getElementById('nl')?.focus(); } };
  return (
    <><h1 className="dis">Como vai ser a loja?</h1><p>Você pode trocar de modelo depois, sem perder produtos nem pedidos.</p>
      <form id="fl" onSubmit={envia} noValidate><div className="grade-f"><Campo id="nl" rotulo="Nome da loja" c="c6" maxLength={24} autoComplete="off" value={nome} onChange={e => { setNome(e.target.value); setErro(''); }} erro={mau} dica={<>Endereço: {slug || 'sualoja'}.{DOMINIO}{livre && <span className="t-ok"> disponível</span>}</>} /></div></form>
      <div className="esc-m" role="group" aria-label="Modelo">{minis.map(([k, m, c]) => <div className={`it ${modelo === k ? 'sel' : ''}`} key={k}><Miniatura config={c} /><div><b>{m.nome}</b><p>{m.frase}</p></div><button type="button" aria-label={`Escolher o modelo ${m.nome}`} onClick={() => setModelo(k)} aria-pressed={modelo === k} /></div>)}</div>
      <div className="pe-f"><button className="bt" form="fl" disabled={rodando}>{rodando ? 'Salvando…' : 'Continuar para o contrato'}</button><button type="button" className="bt vaz" onClick={() => r.push('/primeiro-acesso?etapa=dados')}>Voltar</button></div></>
  );
}
