import type { Metadata } from 'next';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { DOMINIO, comAtraso, dataBR, hojeSP, real } from '@/lib/regras';
import { banco } from '@/servidor/banco';
import { valoresDaLoja } from '@/servidor/cobrancas';
import { urlLoja } from '@/servidor/config';
import { ehAdmin, exigirLoja, type Dominio } from '@/servidor/sessao';
import { Icone } from '@/ui/icone';
import { BotaoTema } from '@/ui/tema';
import { sair } from '../(conta)/acoes';
import { Menu } from './menu';

export const metadata: Metadata = { title: { default: 'Painel', template: '%s | Painel Cashwear' }, robots: { index: false } };
export default async function Painel({ children }: { children: ReactNode }) {
  const { loja } = await exigirLoja(), b = banco();
  const [enviar, dom, cob, adm] = await Promise.all([
    b.from('pedidos').select('id', { count: 'exact', head: true }).eq('loja_id', loja.id).eq('status', 'pago'), b.from('dominios').select('nome,status').eq('loja_id', loja.id).maybeSingle(),
    b.from('cobrancas').select('valor,vencimento,numero').eq('loja_id', loja.id).eq('status', 'aberta').eq('tipo', 'mensalidade').order('vencimento').limit(1).maybeSingle(), ehAdmin()]);
  const d = dom.data as Dominio | null, c = cob.data, hoje = hojeSP(), url = urlLoja(loja.slug, d), vencida = c && c.vencimento < hoje;
  const aviso = loja.status === 'aguardando' ? { t: 'A loja vai para o ar quando a primeira mensalidade for paga. Enquanto isso, monte tudo por aqui.', l: '/primeiro-acesso', b: 'Pagar agora' }
    : loja.status === 'suspensa' ? { t: 'A loja está fora do ar por mensalidade em atraso. Os seus dados estão guardados e ela volta assim que o pagamento cair.', l: '/painel/assinatura', b: 'Pagar e reativar', mau: true }
      : loja.status === 'cancelada' ? { t: 'Contrato encerrado. Baixe produtos, pedidos e clientes antes de os dados serem excluídos.', l: '/painel/assinatura', b: 'Ver detalhes', mau: true }
        : vencida ? { t: `A mensalidade venceu em ${dataBR(c.vencimento)}. Hoje o valor é ${real(comAtraso(c.valor, c.vencimento, hoje, await valoresDaLoja(loja.id)))}.`, l: '/painel/assinatura', b: 'Pagar agora', mau: true } : null;
  return (
    <div className="painel">
      <aside className="lat"><Link className="marca dis" href="/painel">cashwear</Link><Menu enviar={enviar.count || 0} />
        <div className="ver"><b>{loja.nome}</b>{loja.status === 'ativa' ? <a href={url} target="_blank" rel="noreferrer">{d?.status === 'ativo' ? d.nome : <>{loja.slug}<wbr />.{DOMINIO}</>}</a> : <span>{loja.slug}<wbr />.{DOMINIO}</span>}
          {adm && <Link href="/admin">Administração Cashwear</Link>}<div className="sair"><form action={sair}><button><Icone n="sair" t={18} />Sair</button></form><BotaoTema classe="" /></div></div></aside>
      <main className="area">{aviso && <div className={`faixa ${aviso.mau ? 'erro' : ''}`}><p>{aviso.t}</p><Link className="bt p" href={aviso.l}>{aviso.b}</Link></div>}{children}</main>
    </div>
  );
}
