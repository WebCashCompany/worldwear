'use client';
import { useId, type InputHTMLAttributes, type ReactNode } from 'react';

type Base = { rotulo: ReactNode; erro?: string; dica?: ReactNode; c?: string };
export function Campo({ rotulo, erro, dica, c = '', id, className, ...r }: Base & InputHTMLAttributes<HTMLInputElement>) {
  const auto = useId(), i = id || auto;
  return <div className={`cp ${c} ${erro ? 'mau' : ''}`}><label htmlFor={i}>{rotulo}</label><input className={`ent ${className || ''}`} type="text" id={i} aria-invalid={!!erro} aria-describedby={erro ? `${i}-e` : dica ? `${i}-d` : undefined} {...r} />{dica && <small id={`${i}-d`}>{dica}</small>}{erro && <span className="er" id={`${i}-e`}>{erro}</span>}</div>;
}
export function Area({ rotulo, erro, dica, c = '', ...r }: Base & React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const i = useId(); return <div className={`cp ${c} ${erro ? 'mau' : ''}`}><label htmlFor={i}>{rotulo}</label><textarea className="ent" id={i} aria-invalid={!!erro} {...r} />{dica && <small>{dica}</small>}{erro && <span className="er">{erro}</span>}</div>;
}
export function Escolha({ rotulo, erro, dica, c = '', opcoes, ...r }: Base & React.SelectHTMLAttributes<HTMLSelectElement> & { opcoes: readonly (readonly [string | number, string])[] }) {
  const i = useId(); return <div className={`cp ${c} ${erro ? 'mau' : ''}`}><label htmlFor={i}>{rotulo}</label><select className="ent" id={i} aria-invalid={!!erro} {...r}>{opcoes.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select>{dica && <small>{dica}</small>}{erro && <span className="er">{erro}</span>}</div>;
}
export const Chave = ({ ligada, rotulo, ...r }: { ligada: boolean; rotulo: string } & React.ButtonHTMLAttributes<HTMLButtonElement>) => <button type="button" className="chave" role="switch" aria-checked={ligada} aria-label={rotulo} {...r} />;
/** Leva o foco ao primeiro campo com erro. */
export const focarErro = (f: HTMLElement | null) => setTimeout(() => f?.querySelector<HTMLElement>('[aria-invalid=true]')?.focus(), 30);
