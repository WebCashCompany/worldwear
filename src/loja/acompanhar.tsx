'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

/** Enquanto espera o pagamento, pergunta ao servidor e atualiza a página quando a situação mudar. */
export function Acompanhar({ token, status, vivo }: { token: string; status: string; vivo: boolean }) {
  const r = useRouter();
  useEffect(() => {
    if (!vivo) return; let n = 0;
    const t = setInterval(async () => { if (document.hidden || ++n > 400) return; const x = await fetch(`/api/loja/pedido/${token}`).then(y => y.json()).catch(() => null); if (x?.status && x.status !== status) r.refresh(); }, 6000);
    return () => clearInterval(t);
  }, [token, status, vivo, r]);
  return null;
}
export function Copiar({ texto, classe = 'lj-bt', rotulo = 'Copiar código Pix' }: { texto: string; classe?: string; rotulo?: string }) {
  const [ok, setOk] = useState(false);
  return <button type="button" className={classe} onClick={async () => { try { await navigator.clipboard.writeText(texto); } catch { const a = document.createElement('textarea'); a.value = texto; document.body.append(a); a.select(); document.execCommand('copy'); a.remove(); } setOk(true); setTimeout(() => setOk(false), 2500); }}>{ok ? 'Código copiado' : rotulo}</button>;
}
