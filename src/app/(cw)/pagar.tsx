'use client';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { real } from '@/lib/regras';
import { Copiar } from '@/loja/acompanhar';
import { avisar } from '@/ui/avisos';
import { jaPagou } from './primeiro-acesso/acoes';

export type DadosPagar = { id: string; modo: 'asaas' | 'pix' | 'nenhum'; copia: string | null; link: string | null; valor: number; qr: string | null; descricao: string; vencimento: string; whatsapp?: string };
/** Tela de pagamento da Cashwear: Pix na hora e, com o Asaas ligado, cartão ou boleto. */
export function Pagar({ p, depois }: { p: DadosPagar; depois?: string }) {
  const r = useRouter(), [vendo, setVendo] = useState(false), zap = p.whatsapp && `https://wa.me/55${p.whatsapp.replace(/\D/g, '')}`;
  useEffect(() => { if (p.modo !== 'asaas') return; let n = 0; const t = setInterval(async () => { if (document.hidden || ++n > 200) return; if (await jaPagou(p.id).catch(() => false)) { clearInterval(t); avisar('Pagamento confirmado'); if (depois) r.push(depois); r.refresh(); } }, 8000); return () => clearInterval(t); }, [p.id, p.modo, depois, r]);
  if (p.modo === 'nenhum') return <p className="faixa erro" style={{ marginTop: 22 }}>O pagamento da Cashwear ainda não foi ligado. {zap ? <a href={zap}>Fale com a gente no WhatsApp</a> : 'Fale com o suporte.'}</p>;
  return (
    <div className="pg-pix">
      {p.qr ? <div className="qr" role="img" aria-label="QR Code do Pix" dangerouslySetInnerHTML={{ __html: p.qr }} /> : <div />}
      <div><p>{p.descricao}: <b style={{ fontSize: 22 }}>{real(p.valor)}</b><br />Vence em {p.vencimento}</p>
        {p.copia && <><code className="codigo">{p.copia}</code><Copiar texto={p.copia} classe="bt verm" /></>}
        {p.link && <a className="bt vaz" href={p.link} target="_blank" rel="noreferrer">Pagar com cartão ou boleto</a>}
        {p.modo === 'asaas' ? <p>A tela muda sozinha quando o Pix cair. <button className="link" disabled={vendo} onClick={async () => { setVendo(true); const ok = await jaPagou(p.id).catch(() => false); setVendo(false); if (ok) { if (depois) r.push(depois); r.refresh(); } else avisar('O pagamento ainda não caiu', 'alerta'); }}>Já paguei</button></p>
          : <p>A Cashwear confere este Pix e libera em até 1 dia útil. {zap && <>Para agilizar, <a href={zap} target="_blank" rel="noreferrer">mande o comprovante no WhatsApp</a>.</>}</p>}</div>
    </div>
  );
}
