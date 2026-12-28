'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import type { StatusPedido } from '@/lib/regras';
import { real } from '@/lib/regras';
import { confirmar, useAcao } from '@/ui/avisos';
import { Campo } from '@/ui/campo';
import { cancelarEtiqueta, cancelarPedido, confirmarPix, gerarEtiqueta, imprimirEtiqueta, marcarEntregue, marcarEnviado } from '../../acoes';

type P = { id: string; numero: number; status: StatusPedido; pagamento: string; tipo: string; envio: string; custo: number; total: string; etiqueta: boolean; rastreio: string | null; pago: boolean };
export function AcoesPedido({ p, superfrete }: { p: P; superfrete: boolean }) {
  const r = useRouter(), [rodando, rodar] = useAcao(), [cod, setCod] = useState(p.rastreio || ''), [manual, setManual] = useState(false);
  const faz = async (f: () => ReturnType<typeof marcarEntregue>, ok: string) => { const x = await rodar(f, { ok }); if (x) r.refresh(); };
  const sf = p.tipo === 'superfrete' && superfrete, retira = p.tipo === 'retirada';
  const imprimir = async () => { const j = window.open('', '_blank'); const x = await rodar(() => imprimirEtiqueta(p.id)); if (x?.ok) { if (j) j.location.href = x.url; else location.href = x.url; } else j?.close(); r.refresh(); };
  const etiqueta = async () => { if (await confirmar({ titulo: 'Gerar a etiqueta?', texto: `${p.envio}: cerca de ${real(p.custo)}, descontados do saldo da sua conta no SuperFrete.`, acao: 'Gerar etiqueta' })) faz(() => gerarEtiqueta(p.id), 'Etiqueta pronta para imprimir'); };
  const cancelar = async () => { if (await confirmar({ titulo: `Cancelar o pedido nº ${p.numero}?`, texto: p.pago ? `As peças voltam para o estoque e o cliente é avisado. A devolução de ${p.total} é feita por você, na sua conta de pagamento.` : 'As peças voltam para o estoque e o cliente é avisado.', acao: 'Cancelar pedido', perigo: true })) faz(() => cancelarPedido(p.id), 'Pedido cancelado'); };
  const envio = <form onSubmit={e => { e.preventDefault(); faz(() => marcarEnviado(p.id, cod), retira ? 'Cliente avisado para retirar' : 'Pedido marcado como enviado'); }} style={{ display: 'grid', gap: 14, maxWidth: 380 }}>{!retira && <Campo rotulo="Código de rastreio (opcional)" value={cod} onChange={e => setCod(e.target.value.toUpperCase())} dica="O cliente recebe por e-mail." />}<div className="acoes"><button className="bt verm" disabled={rodando}>{retira ? 'Avisar que está pronto' : 'Marcar como enviado'}</button></div></form>;
  const X = ({ children }: { children: string }) => <button className="link" onClick={cancelar} disabled={rodando}>{children}</button>;
  if (p.status === 'cancelado' || p.status === 'entregue') return null;
  return (
    <section className="passo-p" aria-label="Próximo passo">
      {p.status === 'aguardando' && (p.pagamento === 'pix_chave' ? <><h2>Confira se o Pix de {p.total} caiu na sua conta</h2><p>Confirme só depois de ver o dinheiro no extrato. Comprovante sozinho não garante.</p><div className="acoes"><button className="bt verm" disabled={rodando} onClick={async () => { if (await confirmar({ titulo: 'O dinheiro já está na conta?', texto: `Confirme que ${p.total} caíram na sua conta. O cliente será avisado.`, acao: 'Sim, confirmar pagamento' })) faz(() => confirmarPix(p.id), 'Pagamento confirmado'); }}>O Pix caiu</button><X>Cancelar pedido</X></div></>
        : <><h2>Esperando o cliente pagar</h2><p>O Mercado Pago avisa sozinho quando o pagamento cair. Se não for pago no prazo, o pedido é cancelado e o estoque volta.</p><div className="acoes"><X>Cancelar pedido</X></div></>)}
      {p.status === 'pago' && (sf && !manual ? <><h2>Gere a etiqueta e cole no pacote</h2><p>{p.envio}, com o saldo da sua conta no SuperFrete.</p><div className="acoes"><button className="bt verm" onClick={etiqueta} disabled={rodando}>{rodando ? 'Gerando…' : 'Gerar etiqueta'}</button><button className="link" onClick={() => setManual(true)}>Enviar de outro jeito</button><X>Cancelar pedido</X></div></>
        : <><h2>{retira ? 'Separe as peças para a retirada' : 'Envie o pedido'}</h2>{envio}<X>Cancelar pedido</X></>)}
      {p.status === 'etiqueta' && <><h2>Imprima, cole e poste</h2><p>Depois de postar, marque como enviado. O cliente recebe o rastreio.</p><div className="acoes"><button className="bt verm" onClick={imprimir} disabled={rodando}>Imprimir etiqueta</button><button className="bt" onClick={() => faz(() => marcarEnviado(p.id, cod), 'Pedido marcado como enviado')} disabled={rodando}>Já postei</button><button className="link" disabled={rodando} onClick={async () => { if (await confirmar({ titulo: 'Cancelar a etiqueta?', texto: 'O valor volta para o seu saldo no SuperFrete, segundo as regras deles. O pedido continua pago e você pode gerar outra.', acao: 'Cancelar etiqueta', perigo: true })) faz(() => cancelarEtiqueta(p.id), 'Etiqueta cancelada'); }}>Cancelar etiqueta</button></div></>}
      {p.status === 'enviado' && <><h2>{retira ? 'Esperando a retirada' : 'A caminho do cliente'}</h2><div className="acoes"><button className="bt" onClick={() => faz(() => marcarEntregue(p.id), 'Pedido entregue')} disabled={rodando}>{retira ? 'O cliente retirou' : 'Marcar como entregue'}</button></div></>}
    </section>
  );
}
