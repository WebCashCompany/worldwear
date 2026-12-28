import { banco } from '@/servidor/banco';
export async function GET() { const { error } = await banco().from('rotinas').select('nome').limit(1); return Response.json({ ok: !error }, { status: error ? 503 : 200, headers: { 'cache-control': 'no-store' } }); }
