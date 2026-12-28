'use client';
import { useRouter } from 'next/navigation';
import { useState, type ReactNode } from 'react';
import { mascara } from '@/lib/regras';
import { avisar, useAcao } from '@/ui/avisos';
import { Campo } from '@/ui/campo';
import { salvarSistema, testar } from '../acoes';

type G = { t: string; d: ReactNode; c: [string, string, string?][]; teste?: 'email' | 'r2' | 'asaas'; ligado: string[] };
export function Sistema({ inicial, tem, webhook }: { inicial: Record<string, string>; tem: string[]; webhook: string }) {
  const [rodando, rodar] = useAcao();
  const G: G[] = [
    { t: 'Empresa', ligado: ['empresa_nome', 'empresa_cnpj', 'empresa_endereco', 'empresa_email'], d: 'Aparece no contrato e no rodapé do site. Sem estes dados, ninguém consegue assinar.', c: [['empresa_nome', 'Razão social'], ['empresa_cnpj', 'CNPJ'], ['empresa_endereco', 'Endereço completo'], ['empresa_email', 'E-mail de atendimento'], ['empresa_whatsapp', 'WhatsApp de atendimento']] },
    { t: 'Receber mensalidades por Pix', ligado: ['pix_chave'], d: 'O cliente paga nesta chave e você confirma em Lojas e cobranças. Não precisa de mais nada para começar.', c: [['pix_chave', 'Chave Pix da Cashwear'], ['pix_nome', 'Nome do titular'], ['pix_cidade', 'Cidade']] },
    { t: 'Cobrança automática (Asaas)', ligado: ['asaas_chave'], teste: 'asaas', d: <>Pix, boleto e cartão que se confirmam sozinhos. No Asaas, crie a chave em Integrações e um webhook para <code>{webhook}</code> com um token inventado por você.</>, c: [['asaas_chave', 'Chave da API'], ['asaas_webhook', 'Token do webhook']] },
    { t: 'E-mails (SMTP)', ligado: ['smtp_host', 'smtp_remetente'], teste: 'email', d: 'Para os códigos de acesso, avisos de venda e de cobrança. A Hostinger dá esses dados ao criar um e-mail.', c: [['smtp_host', 'Servidor', 'smtp.hostinger.com'], ['smtp_porta', 'Porta', '465'], ['smtp_usuario', 'Usuário'], ['smtp_senha', 'Senha'], ['smtp_remetente', 'E-mail que aparece como remetente']] },
    { t: 'Fotos (Cloudflare R2)', ligado: ['r2_conta', 'r2_bucket', 'r2_chave', 'r2_segredo'], teste: 'r2', d: 'Onde ficam as fotos das lojas. Sem isto, elas ficam no disco do servidor.', c: [['r2_conta', 'ID da conta'], ['r2_bucket', 'Nome do bucket'], ['r2_chave', 'Access Key ID'], ['r2_segredo', 'Secret Access Key'], ['r2_publico', 'Endereço público (opcional)', 'https://img.cashwear.com.br']] },
    { t: 'Servidor', ligado: ['servidor_ip'], d: 'O IP da VPS, para os clientes apontarem domínios próprios. O contato técnico é enviado ao SuperFrete, que exige um.', c: [['servidor_ip', 'IP do servidor'], ['contato_tecnico', 'E-mail de contato técnico']] }];
  return <div className="duas">{G.map(g => <Grupo key={g.t} g={g} inicial={inicial} tem={tem} />)}<section className="quadro"><h2 className="h2p">Rotinas</h2><p>Rodam sozinhas: cobranças novas, avisos de vencimento, suspensão por atraso e pedidos não pagos.</p><p style={{ marginTop: 14 }}><button className="bt vaz" disabled={rodando} onClick={async () => { const x = await rodar(() => testar('rotinas')); if (x?.ok) avisar(x.texto); }}>Rodar agora</button></p></section></div>;
}
function Grupo({ g, inicial, tem }: { g: G; inicial: Record<string, string>; tem: string[] }) {
  const r = useRouter(), [v, setV] = useState<Record<string, string>>(() => Object.fromEntries(g.c.map(([k]) => [k, k === 'empresa_cnpj' ? mascara.cnpj(inicial[k] || '') : k === 'empresa_whatsapp' ? mascara.fone(inicial[k] || '') : inicial[k] || '']))), [er, setEr] = useState<Record<string, string>>({}), [rodando, rodar] = useAcao(), ligado = g.ligado.every(k => inicial[k] || tem.includes(k)), segredo = (k: string) => /senha|segredo|asaas/.test(k);
  return (
    <section className="quadro"><h2 className="h2p">{g.t} <span className={`st ${ligado ? 'ativo' : ''}`}>{ligado ? 'Pronto' : 'Falta preencher'}</span></h2><p style={{ overflowWrap: 'anywhere' }}>{g.d}</p>
      <form noValidate onSubmit={async e => { e.preventDefault(); const x = await rodar(() => salvarSistema(v), { ok: `${g.t}: salvo` }); if (x?.ok) { setEr({}); setV(y => Object.fromEntries(Object.entries(y).map(([k, z]) => [k, segredo(k) ? '' : z]))); r.refresh(); } else setEr(x?.campos || {}); }}>
        {g.c.map(([k, t, ex]) => <Campo key={k} rotulo={t} type={segredo(k) ? 'password' : 'text'} autoComplete="off" spellCheck={false} placeholder={segredo(k) && tem.includes(k) ? 'Já salvo. Preencha só para trocar.' : ex} value={v[k]} onChange={e => { const z = e.target.value; setV(y => ({ ...y, [k]: k === 'empresa_cnpj' ? mascara.cnpj(z) : k === 'empresa_whatsapp' ? mascara.fone(z) : z })); }} erro={er[k]} />)}
        <div className="acoes ini" style={{ marginTop: 16 }}><button className="bt" disabled={rodando}>Salvar</button>{g.teste && ligado && <button type="button" className="bt vaz" disabled={rodando} onClick={async () => { const x = await rodar(() => testar(g.teste!)); if (x?.ok) avisar(x.texto); }}>Testar</button>}</div></form></section>
  );
}
