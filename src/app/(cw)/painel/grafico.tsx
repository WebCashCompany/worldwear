'use client';
import { useEffect, useRef, useState } from 'react';
import { real, realCurto } from '@/lib/regras';

type Dia = { dia: string; curto: string; total: number; pedidos: number };
/** Vendas por dia, em barras. Também dá para ler em tabela. */
export function Grafico({ dados: s }: { dados: Dia[] }) {
  const svg = useRef<SVGSVGElement>(null), [W, setW] = useState(0), [i, setI] = useState<number | null>(null);
  useEffect(() => { const ro = new ResizeObserver(e => setW(e[0].contentRect.width)); ro.observe(svg.current!); return () => ro.disconnect(); }, []);
  const topo = Math.max(10000, ...s.map(d => d.total)), passo = [100, 200, 250, 500, 1000, 2000, 2500, 5000, 10000, 20000, 50000, 100000, 500000, 1e6, 5e6].map(x => x * 100).find(x => x * 2 >= topo) || topo / 2, max = passo * 2;
  const H = 250, b = 26, tp = 22, x0 = 58, pw = (W - x0) / s.length, bw = Math.min(24, pw - 4), y = (v: number) => tp + (H - b - tp) * (1 - v / max), maior = s.reduce((m, d, k) => (d.total > s[m].total ? k : m), 0), fim = s.length - 1;
  return (
    <div className="graf"><svg ref={svg} role="img" aria-label={`Vendas por dia nos últimos ${s.length} dias`}>{W > 0 && <>
      {[0, passo, max].map(v => <g key={v}><line x1={x0} x2={W} y1={y(v)} y2={y(v)} stroke="var(--linha)" /><text x={x0 - 8} y={y(v) + 4} textAnchor="end">{Math.round(v / 100).toLocaleString('pt-BR')}</text></g>)}
      {s.map((d, k) => { const x = x0 + pw * k + (pw - bw) / 2, h = H - b - y(d.total), r = Math.min(4, h); return (
        <g key={d.dia} tabIndex={0} aria-label={`${d.dia}: ${real(d.total)}`} onPointerEnter={() => setI(k)} onPointerLeave={() => setI(null)} onFocus={() => setI(k)} onBlur={() => setI(null)}><rect x={x0 + pw * k} y={tp} width={pw} height={H - tp} fill="transparent" />
          {h > 0.5 && <path className={`bar ${k === fim ? 'hj' : ''}`} d={`M${x} ${H - b}v${-(h - r)}q0 ${-r} ${r} ${-r}h${bw - 2 * r}q${r} 0 ${r} ${r}v${h - r}z`} />}
          {(k === fim || (k % (W < 520 ? 4 : 2) === 0 && k < fim - 1)) && <text x={x + bw / 2} y={H - 6} textAnchor={k === fim && W < 520 ? 'end' : 'middle'}>{k === fim ? 'hoje' : d.curto}</text>}
          {k === maior && d.total > 0 && <text x={x + bw / 2} y={y(d.total) - 7} textAnchor="middle" style={{ fill: 'var(--tinta)', fontWeight: 600 }}>{realCurto(d.total)}</text>}</g>); })}</>}</svg>
      {i !== null && <div className="dica" style={{ opacity: 1, left: Math.max(70, Math.min(W - 70, x0 + pw * i + pw / 2)), top: y(s[i].total) - 10 }}>{s[i].dia}<br /><b>{real(s[i].total)}</b>, {s[i].pedidos} {s[i].pedidos === 1 ? 'pedido' : 'pedidos'}</div>}
      <details><summary>Ver em tabela (valores em reais)</summary><table><thead><tr><th>Dia</th><th className="num">Pedidos</th><th className="num">Vendas</th></tr></thead><tbody>{s.map(d => <tr key={d.dia}><td>{d.dia}</td><td className="num">{d.pedidos}</td><td className="num">{real(d.total)}</td></tr>)}</tbody></table></details>
    </div>
  );
}
