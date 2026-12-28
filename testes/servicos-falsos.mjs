// Dublês do SuperFrete, Mercado Pago, Asaas e R2, para testar o sistema inteiro sem conta e sem cobrança.
// Uso: node testes/servicos-falsos.mjs  (porta 4010). GET /estado mostra tudo; POST /pagar-mp/:pedido e /pagar-asaas/:cobranca simulam pagamentos.
import { createServer } from 'node:http';

const E = { mp: {}, prefs: {}, sf: {}, asaas: {}, clientes: {}, r2: {}, saldo: 100, n: 1000, chamadas: [] };
const token = r => (r.headers.authorization || '').replace('Bearer ', '');
createServer(async (req, res) => {
  const b = []; for await (const p of req) b.push(p); const cru = Buffer.concat(b), u = new URL(req.url, 'http://x'), c = u.pathname, m = req.method;
  let d = {}; try { d = JSON.parse(cru.toString() || '{}'); } catch { /* binário */ }
  const ok = (o, s = 200) => { res.writeHead(s, { 'content-type': 'application/json' }); res.end(JSON.stringify(o)); };
  if (!c.startsWith('/estado')) E.chamadas.push({ m, c, d: c.startsWith('/r2') ? cru.length : d });
  if (c === '/estado') return ok({ ...E, r2: Object.keys(E.r2) });
  if (c === '/zerar') { E.saldo = Number(u.searchParams.get('saldo') ?? 100); return ok({}); }
  // R2
  if (c.startsWith('/r2/')) { if (!/^AWS4-HMAC-SHA256/.test(req.headers.authorization || '')) return ok({}, 403); if (m === 'PUT') { E.r2[c] = cru; return ok({}); } const f = E.r2[c]; if (!f) return ok({}, 404); res.writeHead(200, { 'content-type': 'image/webp' }); return res.end(f); }
  // SuperFrete
  if (c.startsWith('/sf/')) {
    if (token(req) !== 'token-superfrete') return ok({ message: 'Unauthenticated.' }, 401); if (!/\(.+@.+\)/.test(req.headers['user-agent'] || '')) return ok({ message: 'User-Agent inválido' }, 400);
    if (c.endsWith('/user')) return ok({ firstname: 'Marina', lastname: 'Souza' });
    if (c.endsWith('/calculator')) { const kg = d.products.reduce((a, p) => a + p.weight * p.quantity, 0), pac = { dimensions: { height: '10', width: '24', length: '30' }, weight: String(kg) }; return ok([{ id: 1, name: 'PAC', price: (18.5 + kg * 4).toFixed(2), delivery_time: 6, delivery_range: { min: 5, max: 6 }, packages: [pac], has_error: false }, { id: 2, name: 'SEDEX', price: (31.9 + kg * 6).toFixed(2), delivery_time: 2, delivery_range: { min: 1, max: 2 }, packages: [pac], has_error: false }, { id: 17, name: 'Mini Envios', error: 'Peso acima do limite', has_error: true }].filter(s => d.services.split(',').includes(String(s.id)))); }
    if (c.endsWith('/cart')) { if (!d.to?.document || !d.from?.postal_code || !d.volumes?.weight) return ok({ message: 'Dados incompletos' }, 422); const id = `sf${++E.n}`; E.sf[id] = { ...d, id, status: 'pending', price: 22.1 }; return ok({ id, price: 22.1, status: 'pending' }); }
    if (c.endsWith('/checkout')) { const o = E.sf[d.orders[0]]; if (E.saldo < o.price) return ok({ message: 'Saldo insuficiente' }, 409); E.saldo -= o.price; o.status = 'released'; o.tracking = `OY${++E.n}56789BR`; return ok({ success: true, purchase: { orders: [{ id: o.id, tracking: o.tracking }] } }); }
    if (c.endsWith('/tag/print')) return ok({ url: `https://etiquetas.exemplo/${d.orders[0]}.pdf` });
    if (c.includes('/order/info/')) { const o = E.sf[c.split('/').pop()]; return o ? ok(o) : ok({}, 404); }
    if (c.endsWith('/order/cancel')) { const o = E.sf[d.order.id]; if (!o) return ok({}, 404); o.status = 'canceled'; E.saldo += o.price; return ok({ [o.id]: { canceled: true } }); }
  }
  // Mercado Pago
  if (c.startsWith('/mp/')) {
    if (!token(req).startsWith('APP_USR-bom')) return ok({ message: 'invalid token' }, 401);
    if (c.endsWith('/users/me')) return ok({ id: 1, nickname: 'BRUMODAS', site_id: 'MLB' });
    if (c.endsWith('/v1/payments') && m === 'POST') { const id = ++E.n; E.mp[id] = { id, status: 'pending', transaction_amount: d.transaction_amount, external_reference: d.external_reference, payment_method_id: 'pix' }; return ok({ ...E.mp[id], point_of_interaction: { transaction_data: { qr_code: `00020126PIXFALSO${id}` } } }, 201); }
    if (c.endsWith('/checkout/preferences')) { const id = `pref${++E.n}`; E.prefs[id] = d; return ok({ id, init_point: `http://127.0.0.1:4010/mp-pagina/${id}` }, 201); }
    if (c.endsWith('/payments/search')) return ok({ results: Object.values(E.mp).filter(p => p.external_reference === u.searchParams.get('external_reference')) });
    if (c.includes('/v1/payments/')) { const p = E.mp[c.split('/').pop()]; return p ? ok(p) : ok({}, 404); }
  }
  if (c.startsWith('/pagar-mp/')) { const r = c.split('/').pop(), v = u.searchParams.get('valor'); let p = Object.values(E.mp).find(x => x.external_reference === r); if (!p) { const f = Object.values(E.prefs).find(x => x.external_reference === r); if (!f) return ok({}, 404); const id = ++E.n; p = E.mp[id] = { id, status: 'pending', transaction_amount: f.items[0].unit_price, external_reference: r }; } p.status = u.searchParams.get('status') || 'approved'; if (v) p.transaction_amount = Number(v); return ok(p); }
  // Asaas
  if (c.startsWith('/asaas/v3')) {
    if (req.headers.access_token !== 'chave-asaas') return ok({ errors: [{ description: 'Chave inválida' }] }, 401); const r = c.slice(9);
    if (r === '/customers' && m === 'GET') return ok({ data: Object.values(E.clientes).filter(x => x.externalReference === u.searchParams.get('externalReference')) });
    if (r === '/customers') { const id = `cus${++E.n}`; E.clientes[id] = { ...d, id }; return ok(E.clientes[id]); }
    if (r === '/payments' && m === 'GET') return ok({ data: Object.values(E.asaas).filter(x => x.externalReference === u.searchParams.get('externalReference')) });
    if (r === '/payments') { const id = `pay_${++E.n}`; E.asaas[id] = { ...d, id, status: 'PENDING', invoiceUrl: `https://sandbox.asaas.com/i/${id}` }; return ok(E.asaas[id]); }
    if (r.endsWith('/pixQrCode')) return ok({ payload: `00020126ASAAS${r.split('/')[2]}`, encodedImage: '' });
    const p = E.asaas[r.split('/')[2]]; if (!p) return ok({}, 404); if (m === 'DELETE') { p.status = 'DELETED'; return ok({ deleted: true }); } return ok(p);
  }
  if (c.startsWith('/pagar-asaas/')) { const p = Object.values(E.asaas).find(x => x.externalReference === c.split('/').pop()); if (!p) return ok({}, 404); p.status = 'RECEIVED'; p.billingType = 'PIX'; return ok(p); }
  ok({ erro: 'rota desconhecida' }, 404);
}).listen(4010, () => console.log('Serviços falsos na porta 4010'));
