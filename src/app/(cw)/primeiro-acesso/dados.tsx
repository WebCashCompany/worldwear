'use client';
import { useRouter } from 'next/navigation';
import { useRef, useState } from 'react';
import { UFS, cnpjValido, cpfValido, idade, mascara } from '@/lib/regras';
import type { Lojista } from '@/servidor/sessao';
import { useAcao } from '@/ui/avisos';
import { Campo, Escolha, focarErro } from '@/ui/campo';
import { consultarCep, consultarCnpj, salvarDados } from './acoes';

const NOMES = ['nome', 'cpf', 'cnpj', 'razao', 'nascimento', 'telefone', 'cep', 'rua', 'numero', 'complemento', 'bairro', 'cidade', 'uf'] as const;
type K = (typeof NOMES)[number];
const M: Partial<Record<K, (v: string) => string>> = { cpf: mascara.cpf, cnpj: mascara.cnpj, telefone: mascara.fone, cep: mascara.cep };
const cheio = (t: string) => (v: string) => (v.trim() ? '' : t);
const OK: Record<K, (v: string) => string> = {
  nome: v => (/\S+\s+\S+/.test(v.trim()) ? '' : 'Digite nome e sobrenome.'), cpf: v => (cpfValido(v) ? '' : 'CPF inválido. Confira os números.'), cnpj: v => (cnpjValido(v) ? '' : 'CNPJ inválido. Confira os 14 caracteres.'), razao: v => (v.trim().length > 2 ? '' : 'Digite a razão social.'),
  nascimento: v => (/^\d{4}-/.test(v) && idade(v) >= 18 && idade(v) < 115 ? '' : 'É preciso ter 18 anos ou mais.'), telefone: v => (v.replace(/\D/g, '').length >= 10 ? '' : 'Digite o celular com DDD.'), cep: v => (v.replace(/\D/g, '').length === 8 ? '' : 'O CEP tem 8 números.'),
  rua: cheio('Digite a rua.'), numero: cheio('Digite o número.'), complemento: () => '', bairro: cheio('Digite o bairro.'), cidade: cheio('Digite a cidade.'), uf: v => (UFS.includes(v) ? '' : 'Escolha o estado.'),
};
export function Dados({ inicial, email, nomeLoja }: { inicial: Lojista | null; email: string; nomeLoja?: string }) {
  const r = useRouter(), f = useRef<HTMLFormElement>(null), [rodando, rodar] = useAcao(), [tipo, setTipo] = useState<'cpf' | 'cnpj'>(inicial?.tipo || 'cpf'), [er, setEr] = useState<Record<string, string>>({});
  const [d, setD] = useState<Record<K, string>>(() => Object.fromEntries(NOMES.map(k => { const v = String(inicial?.[k] ?? ''); return [k, M[k] && v ? M[k]!(v) : v]; })) as Record<K, string>);
  const usa = (k: K) => tipo === 'cnpj' || (k !== 'cnpj' && k !== 'razao');
  const muda = (k: K, v0: string) => {
    const v = M[k] ? M[k]!(v0) : v0; setD(x => ({ ...x, [k]: v })); if (er[k] && !OK[k](v)) setEr(e => ({ ...e, [k]: '' }));
    if (k === 'cep' && v.length === 9 && v !== d.cep) consultarCep(v).then(x => { if (x.ok) setD(y => ({ ...y, rua: x.cep.rua || y.rua, bairro: x.cep.bairro || y.bairro, cidade: x.cep.cidade, uf: x.cep.uf })); }).catch(() => {});
    if (k === 'cnpj' && cnpjValido(v) && v !== d.cnpj) consultarCnpj(v).then(x => { if (x.ok) { if (x.razao) setD(y => ({ ...y, razao: x.razao })); } else if (x.erro) setEr(e => ({ ...e, cnpj: x.erro })); }).catch(() => {});
  };
  const cp = (k: K, rotulo: string, c: string, at: React.InputHTMLAttributes<HTMLInputElement> & { dica?: string } = {}) => <Campo rotulo={rotulo} c={c} name={k} value={d[k]} onChange={e => muda(k, e.target.value)} onBlur={() => d[k] && setEr(e => ({ ...e, [k]: OK[k](d[k]) || (k === 'cnpj' ? e.cnpj : '') }))} erro={er[k]} {...at} />;
  const envia = async (e: React.FormEvent) => {
    e.preventDefault(); const m: Record<string, string> = {}; for (const k of NOMES) if (usa(k)) { const t = OK[k](d[k]); if (t) m[k] = t; }
    setEr(m); if (Object.keys(m).length) return focarErro(f.current);
    const x = await rodar(() => salvarDados({ ...d, tipo }), { calado: false }); if (x && !x.ok) { setEr(x.campos || {}); focarErro(f.current); } if (x?.ok) r.push(`/primeiro-acesso?etapa=loja${nomeLoja ? `&nome=${encodeURIComponent(nomeLoja)}` : ''}`);
  };
  const pj = tipo === 'cnpj';
  return (
    <><h1 className="dis">Quem é o dono da loja?</h1><p>Estes dados entram no contrato e no rodapé da loja, como a lei pede. A conta é de {email}.</p>
      <form ref={f} onSubmit={envia} noValidate><div className="grade-f">
        <div className="cp c6"><span>Abrir a loja com</span><div className="seg" style={{ justifySelf: 'start' }}>{(['cpf', 'cnpj'] as const).map(t => <button key={t} type="button" aria-pressed={tipo === t} onClick={() => { setTipo(t); setEr({}); }}>{t.toUpperCase()}</button>)}</div></div>
        {pj && cp('cnpj', 'CNPJ', 'c3', { autoComplete: 'off', dica: 'Precisa estar ativo. Aceita o formato novo, com letras.' })}{pj && cp('razao', 'Razão social', 'c3', { autoComplete: 'organization' })}
        {cp('nome', pj ? 'Nome completo do responsável' : 'Nome completo', 'c6', { autoComplete: 'name' })}{cp('cpf', pj ? 'CPF do responsável' : 'CPF', 'c2', { inputMode: 'numeric', autoComplete: 'off' })}{cp('nascimento', 'Data de nascimento', 'c2', { type: 'date', autoComplete: 'bday', min: '1912-01-01' })}{cp('telefone', 'Celular', 'c2', { inputMode: 'tel', autoComplete: 'tel-national', placeholder: '(00) 00000-0000' })}
        {cp('cep', 'CEP', 'c2', { inputMode: 'numeric', autoComplete: 'postal-code' })}{cp('rua', 'Rua', 'c4', { autoComplete: 'address-line1' })}{cp('numero', 'Número', 'c2')}{cp('complemento', 'Complemento (opcional)', 'c4', { autoComplete: 'address-line2' })}{cp('bairro', 'Bairro', 'c2')}{cp('cidade', 'Cidade', 'c2', { autoComplete: 'address-level2' })}
        <Escolha rotulo="Estado" c="c2" name="uf" value={d.uf} onChange={e => muda('uf', e.target.value)} erro={er.uf} opcoes={[['', 'Escolha'], ...UFS.map(u => [u, u] as const)]} />
      </div><div className="pe-f"><button className="bt" disabled={rodando}>{rodando ? 'Salvando…' : 'Continuar para a loja'}</button></div></form></>
  );
}
