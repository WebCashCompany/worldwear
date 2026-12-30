/** Liga as rotinas automáticas quando o servidor sobe. */
export async function register() {
  if (process.env.NEXT_RUNTIME !== 'nodejs' || process.env.ROTINAS === '0' || process.env.NEXT_PHASE === 'phase-production-build') return;
  const g = globalThis as { rotinasCW?: ReturnType<typeof setInterval> }; if (g.rotinasCW) return;
  const { rodarRotinas } = await import('./servidor/rotinas'); let ocupado = false;
  g.rotinasCW = setInterval(async () => { if (ocupado || (process.env.NODE_ENV !== 'production' && !process.env.SUPABASE_CHAVE_SECRETA)) return; ocupado = true; try { await rodarRotinas(); } catch (e) { console.error('Rotinas:', (e as Error).message); } finally { ocupado = false; } }, 60_000); g.rotinasCW.unref?.();
}
