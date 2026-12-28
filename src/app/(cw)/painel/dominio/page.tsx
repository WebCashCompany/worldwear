import type { Metadata } from 'next';
import { DOMINIO, real } from '@/lib/regras';
import { banco } from '@/servidor/banco';
import { telaPagar, valoresDaLoja, type Cobranca } from '@/servidor/cobrancas';
import { config } from '@/servidor/config';
import { exigirLoja, type Dominio } from '@/servidor/sessao';
import { Pagar } from '../../pagar';
import { Cab } from '../partes';
import { PedirDominio, RemoverDominio, VerificarDominio } from './formularios';

export const metadata: Metadata = { title: 'Domínio' };
const SIT = { pagar: 'Falta pagar', registrar: 'Em registro', dns: 'Falta apontar', ativo: 'No ar' };
export default async function PaginaDominio() {
  const { loja } = await exigirLoja(), b = banco(), [dr, v, c] = await Promise.all([b.from('dominios').select('*').eq('loja_id', loja.id).maybeSingle(), valoresDaLoja(loja.id), config()]), d = dr.data as Dominio | null;
  const cob = d?.status === 'pagar' ? (await b.from('cobrancas').select('*').eq('loja_id', loja.id).eq('tipo', 'dominio').eq('status', 'aberta').order('criado_em', { ascending: false }).limit(1).maybeSingle()).data as Cobranca | null : null;
  return (
    <><Cab t="Domínio" /><section className="quadro"><h2 className="h2p">Endereço incluído no plano</h2><p style={{ fontSize: 21, color: 'var(--tinta)', overflowWrap: 'anywhere' }}><b>{loja.slug}.{DOMINIO}</b></p><p>Com certificado de segurança. Continua funcionando mesmo com domínio próprio.</p></section>
      {!d ? <div className="duas" style={{ borderTop: '1px solid var(--linha)', paddingTop: 24 }}>
        <section><h2 className="h2p">Quero um domínio novo</h2><p>{real(v.dominioNovo)} por ano. Registrado no seu CPF ou CNPJ, continua seu se você sair da Cashwear.</p><PedirDominio tipo="novo" sugestao={`${loja.slug}.com.br`} /></section>
        <section><h2 className="h2p">Já tenho um domínio</h2><p>{real(v.dominioProprio)}, uma única vez.</p><PedirDominio tipo="proprio" /></section></div>
        : <section className="quadro"><h2 className="h2p">{d.nome} <span className={`st ${d.status}`}>{SIT[d.status]}</span></h2>
          {d.status === 'pagar' && cob && <Pagar p={await telaPagar(cob)} />}
          {d.status === 'registrar' && <p>Pagamento confirmado. A Cashwear registra o domínio no seu CPF ou CNPJ em até 2 dias úteis. O Registro.br pode mandar um e-mail pedindo a sua confirmação.</p>}
          {d.status === 'dns' && (d.tipo === 'novo' ? <p>O domínio já é seu. Estamos apontando para a loja, o que pode levar até 24 horas.</p> : <><p>Entre no site onde o domínio foi registrado, abra a área de DNS e crie estes dois registros. Se já houver outros do tipo A com nome vazio ou @, apague. Pode levar algumas horas para valer.</p>
            <div className="tab"><table className="dns" style={{ marginTop: 14, maxWidth: 640 }}><thead><tr><th>Tipo</th><th>Nome</th><th>Valor</th></tr></thead><tbody><tr><td>A</td><td>@</td><td>{c.servidor_ip || 'peça ao suporte'}</td></tr><tr><td>A</td><td>www</td><td>{c.servidor_ip || 'peça ao suporte'}</td></tr></tbody></table></div></>)}
          {d.status === 'ativo' && <p>Sua loja abre em <a href={`https://${d.nome}`} target="_blank" rel="noreferrer">{d.nome}</a>.</p>}
          <div className="acoes ini" style={{ marginTop: 18 }}>{d.status === 'dns' && <VerificarDominio />}{(d.status === 'pagar' || d.tipo === 'proprio') && <RemoverDominio nome={d.nome} pago={d.status !== 'pagar'} />}</div></section>}</>
  );
}
