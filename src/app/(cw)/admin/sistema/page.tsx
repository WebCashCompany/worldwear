import type { Metadata } from 'next';
import { CAMPOS, ENDERECO, config, type Config } from '@/servidor/config';
import { exigirAdmin } from '@/servidor/sessao';
import { Moldura } from '../moldura';
import { Sistema } from './sistema';

export const metadata: Metadata = { title: 'Configurações' };
export default async function PaginaSistema() {
  await exigirAdmin(); const c = await config(), segredos = Object.keys(CAMPOS).filter(k => CAMPOS[k as keyof Config]), vistos = Object.fromEntries(Object.entries(c).filter(([k]) => !segredos.includes(k))), tem = segredos.filter(k => c[k as keyof Config]);
  return <Moldura em="sistema"><div className="cab-p"><div><h1 className="dis">Configurações</h1><p>Tudo que o sistema precisa para funcionar. As senhas ficam cifradas e nunca aparecem de novo.</p></div></div><Sistema inicial={vistos} tem={tem} webhook={`${ENDERECO()}/api/webhooks/asaas`} /></Moldura>;
}
