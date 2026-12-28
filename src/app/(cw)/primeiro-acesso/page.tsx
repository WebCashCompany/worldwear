import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { DOMINIO, PLANO, real, totalAno } from '@/lib/regras';
import { banco } from '@/servidor/banco';
import { telaPagar, type Cobranca } from '@/servidor/cobrancas';
import { config, empresaCompleta } from '@/servidor/config';
import { selo, textoContrato } from '@/servidor/contrato';
import { conta, ehAdmin } from '@/servidor/sessao';
import { sair } from '../(conta)/acoes';
import { Dados } from './dados';
import { EscolherLoja } from './loja';
import { Assinar } from './assinar';
import { Pagar } from '../pagar';

export const metadata: Metadata = { title: 'Criar loja' };
const ETAPAS = [['dados', 'Seus dados'], ['loja', 'Sua loja'], ['contrato', 'Contrato'], ['pagamento', 'Pagamento']] as const;

export default async function PrimeiroAcesso({ searchParams }: { searchParams: Promise<{ etapa?: string; nome?: string }> }) {
  const { lojista, loja, usuario } = await conta(), q = await searchParams;
  if (loja && !['cadastro', 'aguardando'].includes(loja.status)) redirect('/painel');
  if (!lojista && !loja && !q.nome && !q.etapa && (await ehAdmin())) redirect('/admin');
  const ate = !lojista ? 0 : !loja ? 1 : loja.status === 'cadastro' ? 2 : 3, pedida = ETAPAS.findIndex(e => e[0] === q.etapa), n = ate === 3 ? 3 : pedida >= 0 ? Math.min(pedida, ate) : ate;
  const c = await config(), html = n === 2 ? textoContrato(lojista!, loja!, c) : '';
  let pagar = null;
  if (n === 3) {
    const { data } = await banco().from('cobrancas').select('*').eq('loja_id', loja!.id).eq('status', 'aberta').eq('tipo', 'mensalidade').order('numero').limit(1).maybeSingle();
    if (data) pagar = await telaPagar(data as Cobranca);
  }
  return (
    <div className="acesso">
      <aside><Link className="marca dis" href="/" style={{ alignSelf: 'start' }}>cashwear</Link>
        <ol className="etapas">{ETAPAS.map(([k, t], i) => <li key={k} className={i < ate ? 'feita' : ''} aria-current={i === n ? 'step' : undefined}><i>{i < ate ? '✓' : i + 1}</i>{i <= ate && i !== n && ate < 3 ? <Link href={`/primeiro-acesso?etapa=${k}`}>{t}</Link> : t}</li>)}</ol>
        {loja && <div className="etq"><b className="dis">{loja.nome}</b><span>{loja.slug}.{DOMINIO}</span></div>}
        <form action={sair} style={loja ? undefined : { marginTop: 'auto' }}><button className="link">Sair</button></form>
      </aside>
      <main>
        {n === 0 && <Dados inicial={lojista} email={usuario.email || ''} nomeLoja={q.nome} />}
        {n === 1 && <EscolherLoja nome={loja?.nome || q.nome?.slice(0, 24) || ''} modelo={loja?.rascunho.modelo || 'essencial'} />}
        {n === 2 && <><h1 className="dis">Leia e assine o contrato</h1><p>São {PLANO.meses} meses. Você paga {real(PLANO.entrada)} nos {PLANO.mesesEntrada} primeiros e {real(PLANO.cheio)} do {PLANO.mesesEntrada + 1}º ao {PLANO.meses}º, no total de {real(totalAno())}.</p>
          {empresaCompleta(c) ? <><div className="contrato" tabIndex={0} aria-label="Texto do contrato" dangerouslySetInnerHTML={{ __html: html }} /><Assinar nome={lojista!.nome} selo={selo(html)} /></> : <p className="faixa erro" style={{ marginTop: 24 }}>O contrato ainda não está disponível: faltam os dados da empresa Cashwear. Seu cadastro está salvo. {(await ehAdmin()) && <Link href="/admin/sistema">Preencher agora</Link>}</p>}</>}
        {n === 3 && <><h1 className="dis">Pague a primeira mensalidade</h1><p>Assim que o pagamento cair, {loja!.nome} vai para o ar. As próximas vencem no mesmo dia de cada mês.</p>{pagar && <Pagar p={pagar} depois="/painel" />}<div className="pe-f"><Link className="bt vaz" href="/painel">Montar a loja enquanto isso</Link></div></>}
      </main>
    </div>
  );
}
