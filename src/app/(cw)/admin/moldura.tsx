import Link from 'next/link';
import type { ReactNode } from 'react';
import { exigirAdmin } from '@/servidor/sessao';
import { Icone } from '@/ui/icone';
import { BotaoTema } from '@/ui/tema';
import { sair } from '../(conta)/acoes';

/** Moldura das telas da Cashwear. Só abre para quem é da administração. */
export async function Moldura({ em, children }: { em: 'lojas' | 'sistema'; children: ReactNode }) {
  const u = await exigirAdmin();
  return (
    <div className="painel"><aside className="lat"><Link className="marca dis" href="/admin">cashwear</Link><nav aria-label="Administração"><Link href="/admin" aria-current={em === 'lojas' ? 'page' : undefined}><Icone n="loja" />Lojas e cobranças</Link><Link href="/admin/sistema" aria-current={em === 'sistema' ? 'page' : undefined}><Icone n="cadeado" />Configurações</Link></nav>
      <div className="ver"><span>{u.email}</span><div className="sair"><form action={sair}><button><Icone n="sair" t={18} />Sair</button></form><BotaoTema classe="" /></div></div></aside><main className="area">{children}</main></div>
  );
}
