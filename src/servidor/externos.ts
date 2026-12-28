import 'server-only';
import { resolve4 } from 'node:dns/promises';
import { limpaCnpj } from '@/lib/regras';
import { config, pedir } from './config';

export type Cep = { rua: string; bairro: string; cidade: string; uf: string };
export async function buscarCep(cep: string): Promise<Cep | null> {
  const v = await pedir(`https://viacep.com.br/ws/${cep}/json/`, {}, 5000).catch(() => null);
  if (v?.ok && v.corpo?.uf) return { rua: v.corpo.logradouro || '', bairro: v.corpo.bairro || '', cidade: v.corpo.localidade || '', uf: v.corpo.uf };
  const b = await pedir(`https://brasilapi.com.br/api/cep/v2/${cep}`, {}, 5000).catch(() => null);
  return b?.ok && b.corpo?.state ? { rua: b.corpo.street || '', bairro: b.corpo.neighborhood || '', cidade: b.corpo.city || '', uf: b.corpo.state } : null;
}
/** Situação do CNPJ na Receita. "sem-resposta" não bloqueia o cadastro: a consulta é gratuita e pode falhar. */
export async function situacaoCnpj(cnpj: string): Promise<{ situacao: 'ativa' | 'inativa' | 'inexistente' | 'sem-resposta'; razao?: string }> {
  const r = await pedir(`https://brasilapi.com.br/api/cnpj/v1/${limpaCnpj(cnpj)}`, {}, 8000).catch(() => null);
  if (r?.status === 404) return { situacao: 'inexistente' };
  const s = r?.ok && String(r.corpo?.descricao_situacao_cadastral || '');
  return s ? { situacao: s.toUpperCase() === 'ATIVA' ? 'ativa' : 'inativa', razao: r!.corpo.razao_social } : { situacao: 'sem-resposta' };
}
export async function dominioLivre(nome: string): Promise<boolean | null> {
  const r = await pedir(`https://brasilapi.com.br/api/registrobr/v1/${encodeURIComponent(nome)}`, {}, 8000).catch(() => null);
  return r?.ok && r.corpo?.status ? r.corpo.status === 'AVAILABLE' : null;
}
/** O domínio já aponta para o nosso servidor? */
export async function dnsPronto(nome: string) {
  const alvo = (await config()).servidor_ip; if (!alvo) return { raiz: false, www: false, semServidor: true };
  const aponta = (n: string) => resolve4(n).then(l => l.includes(alvo)).catch(() => false);
  const [raiz, www] = await Promise.all([aponta(nome), aponta(`www.${nome}`)]);
  return { raiz, www, semServidor: false };
}
