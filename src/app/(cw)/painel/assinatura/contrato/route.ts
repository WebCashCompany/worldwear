import { dataHoraBR } from '@/lib/regras';
import { banco } from '@/servidor/banco';
import { h } from '@/servidor/email';
import { exigirLoja } from '@/servidor/sessao';

/** Cópia do contrato, pronta para imprimir ou salvar em PDF pelo navegador. */
export async function GET() {
  const { loja } = await exigirLoja(), { data: c } = await banco().from('contratos').select('*').eq('loja_id', loja.id).order('assinado_em', { ascending: false }).limit(1).maybeSingle();
  if (!c) return new Response(null, { status: 404 });
  const html = `<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Contrato ${h(loja.nome)}</title><style>body{font:15px/1.55 Georgia,serif;max-width:760px;margin:32px auto;padding:0 20px;color:#111}h2{font-size:22px}h3{font-size:16px;margin:20px 0 4px}p{margin:0 0 8px}table{border-collapse:collapse;width:100%;margin:8px 0}td,th{border:1px solid #bbb;padding:5px 9px;text-align:left}.num{text-align:right}footer{margin-top:32px;border-top:2px solid #111;padding-top:12px;font-size:13px;overflow-wrap:anywhere}@media print{body{margin:0}}</style>${c.texto}<footer><p><b>Assinado eletronicamente por ${h(c.nome_assinado)}</b> em ${dataHoraBR(c.assinado_em)} (horário de Brasília).</p><p>Versão ${h(c.versao)}. Endereço IP ${h(c.ip)}. Navegador: ${h(c.navegador)}</p><p>Código de verificação (SHA-256 do texto): ${h(c.hash)}</p></footer></html>`;
  return new Response(html, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' } });
}
