'use client';
import { useEffect, useRef, useState } from 'react';
import type { Regras } from '@/lib/modelos';
import { UFS, cpfValido, emailValido, mascara, noPix, real } from '@/lib/regras';
import { Icone } from '@/ui/icone';
import { prazoTxt } from './produto';
import { useSacola, type ItemSacola } from './sacola';

type Forma = 'pix' | 'cartao' | 'pix_chave';
type Frete = { id: string; nome: string; preco: number; prazo: number; tipo: string };
type Campos = 'nome' | 'email' | 'telefone' | 'cpf' | 'cep' | 'rua' | 'numero' | 'complemento' | 'bairro' | 'cidade' | 'uf';
const VAZIO: Record<Campos, string> = { nome: '', email: '', telefone: '', cpf: '', cep: '', rua: '', numero: '', complemento: '', bairro: '', cidade: '', uf: '' };
const CONFERE: Partial<Record<Campos, [(v: string) => boolean, string]>> = {
  nome: [v => /\S+\s+\S+/.test(v.trim()), 'Digite nome e sobrenome.'], email: [v => emailValido(v.trim()), 'Digite um e-mail válido.'], telefone: [v => v.replace(/\D/g, '').length >= 10, 'Digite o celular com DDD.'], cpf: [cpfValido, 'CPF inválido. Confira os números.'],
  cep: [v => v.replace(/\D/g, '').length === 8, 'O CEP tem 8 números.'], rua: [v => !!v.trim(), 'Digite a rua.'], numero: [v => !!v.trim(), 'Digite o número.'], bairro: [v => !!v.trim(), 'Digite o bairro.'], cidade: [v => !!v.trim(), 'Digite a cidade.'], uf: [v => UFS.includes(v), 'Escolha o estado.'],
};
const enviar = (url: string, corpo: unknown) => fetch(url, { method: 'POST', body: JSON.stringify(corpo) }).then(async r => ({ status: r.status, ...(await r.json()) })).catch(() => ({ status: 0, erro: 'Sem conexão. Confira a internet e tente de novo.' })) as Promise<any>; // eslint-disable-line

export function FormCompra({ loja, base, regras, formas }: { loja: string; base: string; regras: Regras; formas: Forma[] }) {
  const s = useSacola(), [d, setD] = useState(VAZIO), [er, setEr] = useState<Partial<Record<string, string>>>({}), [fretes, setFretes] = useState<Frete[] | null>(null), [frete, setFrete] = useState(''), [calc, setCalc] = useState(false), [forma, setForma] = useState<Forma>(formas[0]), [aviso, setAviso] = useState(''), [indo, setIndo] = useState(false), f = useRef<HTMLFormElement>(null);
  const cep = d.cep.replace(/\D/g, ''), resumo = JSON.stringify(s.itens.map(i => [i.produto_id, i.qtd])), conferida = useRef(false);

  // Ao abrir, confere se preço e estoque da sacola ainda valem
  useEffect(() => {
    if (!s.pronta || !s.itens.length || conferida.current) return; conferida.current = true;
    enviar('/api/loja/sacola', { loja, itens: s.itens.map(({ produto_id, cor, tam, qtd }) => ({ produto_id, cor, tam, qtd })) }).then(r => { if (!r.itens) return; const n: ItemSacola[] = r.itens; if (JSON.stringify(n.map(i => [i.qtd, i.preco])) !== JSON.stringify(s.itens.map(i => [i.qtd, i.preco]))) setAviso('Atualizamos a sua sacola: algum preço ou estoque mudou.'); s.trocar(n); });
  }, [s, loja]);
  useEffect(() => {
    if (cep.length !== 8 || !s.itens.length) { setFretes(null); return; }
    let vale = true; setCalc(true);
    enviar('/api/loja/frete', { loja, cep, itens: s.itens.map(i => ({ produto_id: i.produto_id, qtd: i.qtd })), endereco: true }).then(r => {
      if (!vale) return; setCalc(false); if (!r.opcoes) { setFretes([]); setAviso(r.erro || ''); return; }
      setFretes(r.opcoes); setFrete(a => (r.opcoes.some((o: Frete) => o.id === a) ? a : r.opcoes[0]?.id || ''));
      if (r.endereco) setD(x => ({ ...x, rua: x.rua || r.endereco.rua, bairro: x.bairro || r.endereco.bairro, cidade: r.endereco.cidade || x.cidade, uf: r.endereco.uf || x.uf }));
    });
    return () => { vale = false; };
  }, [cep, resumo, loja]); // eslint-disable-line

  const op = fretes?.find(o => o.id === frete), retira = op?.tipo === 'retirada', pix = forma !== 'cartao', sub = s.total, desc = pix && regras.pix ? sub - noPix(sub, regras.pix) : 0, total = sub - desc + (op?.preco || 0);
  const usa = (k: Campos) => !(retira && ['rua', 'numero', 'complemento', 'bairro', 'cidade', 'uf'].includes(k));
  const muda = (k: Campos, v: string) => { const m = { cpf: mascara.cpf, telefone: mascara.fone, cep: mascara.cep }[k as 'cpf']; const n = m ? m(v) : v; setD(x => ({ ...x, [k]: n })); if (er[k] && CONFERE[k]![0](n)) setEr(e => ({ ...e, [k]: undefined })); };
  const campo = (k: Campos, rot: string, cls: string, at: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <label className={cls}>{rot}<input name={k} value={d[k]} onChange={e => muda(k, e.target.value)} onBlur={() => d[k] && CONFERE[k] && !CONFERE[k]![0](d[k]) && setEr(e => ({ ...e, [k]: CONFERE[k]![1] }))} aria-invalid={!!er[k]} {...at} />{er[k] && <small>{er[k]}</small>}</label>);

  async function comprar(ev: React.FormEvent) {
    ev.preventDefault(); setAviso('');
    const e: Record<string, string> = {}; for (const k of Object.keys(CONFERE) as Campos[]) if (usa(k) && !CONFERE[k]![0](d[k])) e[k] = CONFERE[k]![1];
    setEr(e); const um = Object.keys(e)[0]; if (um) { f.current?.querySelector<HTMLElement>(`[name=${um}]`)?.focus(); return; }
    if (!op) return setAviso('Escolha a entrega para continuar.');
    setIndo(true); const { nome, email, telefone, cpf, ...endereco } = d;
    const r = await enviar('/api/loja/pedido', { loja, itens: s.itens.map(({ produto_id, cor, tam, qtd }) => ({ produto_id, cor, tam, qtd })), cliente: { nome, email, telefone, cpf }, endereco: retira ? null : endereco, envio: op.id, pagamento: forma });
    if (r.pedido) { s.trocar([]); location.href = r.pagar || `${base}/pedido/${r.pedido}`; return; }
    setIndo(false); setAviso(r.erro || 'Não foi possível fechar o pedido. Tente de novo.'); if (r.itens) { s.trocar(r.itens); }
    if (r.campos) { const c: Record<string, string> = {}; for (const [k, v] of Object.entries(r.campos)) c[k.split('.').pop()!] = v as string; setEr(c); }
  }
  if (!s.pronta) return <p>Abrindo a sua sacola…</p>;
  if (indo && !s.itens.length) return <p>Pedido criado. Abrindo o pagamento…</p>;
  if (!s.itens.length) return <div className="lj-branco"><h2>Sua sacola está vazia</h2><a className="lj-bt" href={`${base}/produtos`}>Escolher peças</a></div>;
  return (
    <form className="lj-cmp" ref={f} onSubmit={comprar} noValidate>
      <div>
        <fieldset><legend>Quem compra</legend><div className="lj-f">{campo('nome', 'Nome completo', '', { autoComplete: 'name' })}{campo('email', 'E-mail', 'm', { type: 'email', autoComplete: 'email', inputMode: 'email' })}{campo('telefone', 'Celular', 'm', { autoComplete: 'tel-national', inputMode: 'tel', placeholder: '(00) 00000-0000' })}{campo('cpf', 'CPF', 'm', { inputMode: 'numeric', autoComplete: 'off' })}</div></fieldset>
        <fieldset><legend>Entrega</legend><div className="lj-f">{campo('cep', 'CEP', 'm', { autoComplete: 'postal-code', inputMode: 'numeric', placeholder: '00000-000' })}</div>
          <div style={{ marginTop: 14 }} aria-live="polite">{calc ? <p>Calculando a entrega…</p> : fretes && (fretes.length ? <div className="lj-esc">{fretes.map(o => <label key={o.id}><input type="radio" name="envio" checked={frete === o.id} onChange={() => setFrete(o.id)} /><b>{o.nome}</b><b className="v">{o.preco ? real(o.preco) : 'Grátis'}</b><span>{prazoTxt(o)}</span></label>)}</div> : <p className="lj-nota">Não encontramos entrega para este CEP. Confira o número ou fale com a loja.</p>)}</div>
          {!retira && !!fretes?.length && <div className="lj-f" style={{ marginTop: 16 }}>{campo('rua', 'Rua', 'g', { autoComplete: 'address-line1' })}{campo('numero', 'Número', 't', {})}{campo('complemento', 'Complemento (opcional)', 'm', { autoComplete: 'address-line2' })}{campo('bairro', 'Bairro', 'm')}{campo('cidade', 'Cidade', 'g', { autoComplete: 'address-level2' })}
            <label className="t">Estado<select name="uf" value={d.uf} onChange={e => muda('uf', e.target.value)} aria-invalid={!!er.uf}><option value="" />{UFS.map(u => <option key={u}>{u}</option>)}</select>{er.uf && <small>{er.uf}</small>}</label></div>}</fieldset>
        <fieldset><legend>Pagamento</legend><div className="lj-esc">{formas.map(x => <label key={x}><input type="radio" name="forma" checked={forma === x} onChange={() => setForma(x)} /><b>{x === 'cartao' ? 'Cartão de crédito' : 'Pix'}</b><b className="v">{real(sub - (x !== 'cartao' && regras.pix ? sub - noPix(sub, regras.pix) : 0) + (op?.preco || 0))}</b><span>{x === 'cartao' ? 'Em até 6x, na página segura do Mercado Pago' : x === 'pix' ? 'Confirma em segundos' : 'A loja confere e confirma o pagamento'}{x !== 'cartao' && regras.pix > 0 && `, com ${regras.pix}% de desconto nas peças`}</span></label>)}</div></fieldset>
      </div>
      <aside className="lj-lado"><h2 style={{ fontSize: 21 }}>Seu pedido</h2>
        <ul className="lj-itens">{s.itens.map(i => <li key={i.produto_id + i.cor + i.tam}><img src={i.foto} alt="" /><div><b>{i.nome}</b><span>{i.cor}, {i.tam}{i.qtd > 1 && `, ${i.qtd} unidades`}</span></div><b>{real(i.preco * i.qtd)}</b></li>)}</ul>
        <button type="button" className="lj-volta" onClick={s.abrir}>Mudar a sacola</button>
        <div className="lj-contas"><div><span>Peças</span><span>{real(sub)}</span></div>{desc > 0 && <div><span>Desconto no Pix</span><span>−{real(desc)}</span></div>}<div><span>Entrega</span><span>{op ? (op.preco ? real(op.preco) : 'Grátis') : 'digite o CEP'}</span></div><div className="tt"><b>Total</b><b>{real(total)}</b></div></div>
        {aviso && <p className="lj-erro" role="alert">{aviso}</p>}
        <button className="lj-bt cheio" disabled={indo || calc}>{indo ? 'Fechando o pedido…' : forma === 'cartao' ? 'Ir para o cartão' : 'Fechar pedido e pagar com Pix'}</button>
        <small style={{ display: 'flex', gap: 6 }}><Icone n="cadeado" t={16} />Seus dados são usados só para este pedido.</small></aside>
    </form>
  );
}
