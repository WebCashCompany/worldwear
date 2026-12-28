'use client';
import { useState } from 'react';
import { useAcao } from '@/ui/avisos';
import { Campo } from '@/ui/campo';
import { ativarAdmin } from '../acoes';

export function Ativar() {
  const [c, setC] = useState(''), [er, setEr] = useState(''), [rodando, rodar] = useAcao();
  return <form noValidate style={{ maxWidth: 420, display: 'grid', gap: 18 }} onSubmit={async e => { e.preventDefault(); const x = await rodar(() => ativarAdmin(c), { calado: true }); if (x?.ok) location.assign('/admin/sistema'); else if (x) setEr(x.erro); }}><p>Digite o código que está em CODIGO_ADMIN, no arquivo de configuração do servidor. Ele funciona uma vez só.</p><Campo rotulo="Código" type="password" autoComplete="off" value={c} onChange={e => { setC(e.target.value); setEr(''); }} erro={er} /><p><button className="bt verm" disabled={rodando}>Ativar</button></p></form>;
}
