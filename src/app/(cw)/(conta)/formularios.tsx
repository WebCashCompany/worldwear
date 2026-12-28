'use client';
import Link from 'next/link';
import { useRef, useState } from 'react';
import { useAcao } from '@/ui/avisos';
import { Campo, focarErro } from '@/ui/campo';
import { Icone } from '@/ui/icone';
import { confirmarConta, criarConta, entrar, pedirNovaSenha, trocarSenha } from './acoes';

const Senha = ({ nova, erro, ...r }: { nova?: boolean; erro?: string } & React.InputHTMLAttributes<HTMLInputElement>) => {
  const [ve, setVe] = useState(false);
  return <div className="senha"><Campo rotulo={nova ? 'Crie uma senha' : 'Senha'} dica={nova ? 'Pelo menos 8 caracteres.' : undefined} type={ve ? 'text' : 'password'} autoComplete={nova ? 'new-password' : 'current-password'} erro={erro} {...r} /><button type="button" className="iq" onClick={() => setVe(!ve)} aria-label={ve ? 'Esconder senha' : 'Mostrar senha'} aria-pressed={ve}><Icone n="olho" /></button></div>;
};
export function Conta({ modo }: { modo: 'entrar' | 'criar' | 'recuperar' }) {
  const [fase, setFase] = useState<'dados' | 'codigo'>('dados'), [email, setEmail] = useState(''), [senha, setSenha] = useState(''), [codigo, setCodigo] = useState(''), [er, setEr] = useState<Record<string, string>>({}), [aviso, setAviso] = useState(''), [rodando, rodar] = useAcao(), f = useRef<HTMLFormElement>(null);
  const ver = (r: { ok: boolean; erro?: string; campos?: Record<string, string>; ir?: string; codigo?: boolean } | null) => {
    if (!r) return; if (!r.ok) { setEr(r.campos || {}); setAviso(r.campos ? '' : r.erro || ''); if (r.campos) focarErro(f.current); return; }
    setEr({}); setAviso(''); if (r.ir) location.assign(r.ir); else if (r.codigo) { setCodigo(''); setFase('codigo'); }
  };
  const envia = async (e?: React.FormEvent) => {
    e?.preventDefault(); const q = { calado: true };
    if (fase === 'codigo') return ver(await rodar(() => (modo === 'recuperar' ? trocarSenha(email, codigo, senha) : confirmarConta(email, codigo, senha)), q));
    if (modo === 'recuperar') { const r = await rodar(() => pedirNovaSenha(email), q); return ver(r?.ok ? { ok: true, codigo: true } : r); }
    ver(await rodar<{ ir?: string; codigo?: boolean }>(() => (modo === 'criar' ? criarConta(email, senha) : entrar(email, senha)), q));
  };
  const reenviar = async () => { const r = modo === 'recuperar' ? await rodar(() => pedirNovaSenha(email), { ok: 'Código novo enviado' }) : await rodar(() => criarConta(email, senha), { ok: 'Código novo enviado' }); if (r?.ok) setCodigo(''); };
  const T = fase === 'codigo' ? { t: 'Veja o seu e-mail', s: `${modo === 'recuperar' ? 'Se houver uma conta com' : 'Mandamos um código para'} ${email}${modo === 'recuperar' ? ', o código chega em instantes' : ''}. Olhe também a caixa de spam.`, b: modo === 'recuperar' ? 'Trocar a senha' : 'Confirmar e-mail' }
    : { entrar: { t: 'Entrar', s: 'Acesse o painel da sua loja.', b: 'Entrar' }, criar: { t: 'Crie a sua conta', s: 'Leva um minuto. Depois você preenche os dados, escolhe a loja e assina o contrato.', b: 'Criar conta' }, recuperar: { t: 'Trocar a senha', s: 'Digite o e-mail da sua conta. Vamos mandar um código.', b: 'Receber código' } }[modo];
  return (
    <form ref={f} onSubmit={envia} noValidate>
      <div><h1 className="dis">{T.t}</h1><p className="sub" style={{ margin: 0 }}>{T.s}</p></div>
      {fase === 'dados' && <Campo rotulo="E-mail" type="email" inputMode="email" autoComplete="email" autoFocus value={email} onChange={e => setEmail(e.target.value)} erro={er.email} />}
      {fase === 'codigo' && <Campo rotulo="Código" inputMode="numeric" autoComplete="one-time-code" maxLength={10} autoFocus value={codigo} onChange={e => setCodigo(e.target.value.replace(/\D/g, ''))} erro={er.codigo} style={{ fontSize: 24, letterSpacing: 6 }} />}
      {((fase === 'dados' && modo !== 'recuperar') || (fase === 'codigo' && modo === 'recuperar')) && <Senha nova={modo !== 'entrar'} value={senha} onChange={e => setSenha(e.target.value)} erro={er.senha} />}
      {aviso && <p className="t-mau" role="alert">{aviso}</p>}
      <button className="bt verm" disabled={rodando}>{rodando ? 'Um instante…' : T.b}</button>
      {fase === 'codigo' ? <div style={{ display: 'flex', gap: 20, flexWrap: 'wrap' }}><button type="button" className="link" onClick={reenviar} disabled={rodando}>Enviar outro código</button><button type="button" className="link" onClick={() => setFase('dados')}>Usar outro e-mail</button></div>
        : modo === 'entrar' ? <div style={{ display: 'flex', gap: 20, flexWrap: 'wrap' }}><Link className="link" href="/criar-conta">Criar uma conta</Link><Link className="link" href="/recuperar">Esqueci a senha</Link></div>
          : <p>{modo === 'criar' ? <>Já tem conta? <Link className="link" href="/entrar">Entrar</Link><br /><small>Ao criar a conta, você aceita os <Link href="/termos">termos de uso</Link> e a <Link href="/privacidade">política de privacidade</Link>.</small></> : <Link className="link" href="/entrar">Voltar para entrar</Link>}</p>}
    </form>
  );
}
