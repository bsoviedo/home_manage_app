import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'vite';
import { configureStore } from '@reduxjs/toolkit';
import { validateTransaction, todayInBogota } from '../src/utils/transactions.js';

const storage = new Map();
globalThis.localStorage = { getItem: key => storage.get(key) ?? null, setItem: (key, value) => storage.set(key, value), removeItem: key => storage.delete(key) };
const events = [];
globalThis.window = { dispatchEvent: event => events.push(event.type) };
const originalFetch = globalThis.fetch;
const server = await createServer({ configFile: false, server: { middlewareMode: true }, appType: 'custom' });
after(async () => { globalThis.fetch = originalFetch; await server.close(); });
const { api } = await server.ssrLoadModule('/src/services/api.js');
const finance = await server.ssrLoadModule('/src/store/financeSlice.js');
const pantry = await server.ssrLoadModule('/src/store/pantrySlice.js');
const valid = { concept: 'Mercado', total: 100, date: '2026-12-14' };

test('validates dates, amounts and shared payments before saving', () => {
  assert.equal(validateTransaction(valid), '');
  for (const values of [{ total: 0 }, { total: -1 }, { total: NaN }, { concept: ' ' }, { date: '2026-02-30' }, { date: '' }, { split: true, own: 80, third: 80 }, { split: true, own: NaN, third: 20 }, { items: [{ precio: -1 }] }]) {
    assert.ok(validateTransaction({ ...valid, ...values }));
  }
  assert.equal(validateTransaction({ ...valid, split: true, own: 0, third: 100 }), '');
  assert.match(todayInBogota(), /^\d{4}-\d{2}-\d{2}$/);
});

test('rejects API errors even when the HTTP status is 200', async () => {
  globalThis.fetch = async () => new Response(JSON.stringify({ ok: false, message: 'No se pudo guardar' }));
  await assert.rejects(api.updatePantryStatus(1, 'consumido'), /No se pudo guardar/);
});

test('rejects HTTP errors and invalid JSON with useful messages', async () => {
  globalThis.fetch = async () => new Response(JSON.stringify({ detail: 'Servicio temporalmente no disponible' }), { status: 503 });
  await assert.rejects(api.getDashboard(), /Servicio temporalmente/);
  globalThis.fetch = async () => new Response('<html>error</html>', { status: 500 });
  await assert.rejects(api.getDashboard(), /servidor no respondió/);
});

test('expires an invalid session instead of leaving the app unlocked', async () => {
  storage.set('pwa_token', 'expired');
  globalThis.fetch = async () => new Response('{}', { status: 401 });
  await assert.rejects(api.getDashboard(), /sesión venció/);
  assert.equal(storage.has('pwa_token'), false);
  assert.ok(events.includes('auth-expired'));
});

test('a failed pantry update does not trigger refresh or a fulfilled action', async () => {
  let calls = 0;
  globalThis.fetch = async () => { calls++; return new Response(JSON.stringify({ ok: false, message: 'Sin conexión' })); };
  const store = configureStore({ reducer: { pantry: pantry.default, finance: finance.default } });
  await assert.rejects(store.dispatch(pantry.updatePantryItem({ id: 1, estado: 'consumido' })).unwrap(), error => error.message === 'Sin conexión');
  assert.equal(calls, 1);
});

test('a late pantry search cannot overwrite the most recent result', () => {
  let state = pantry.default(undefined, pantry.fetchPantry.pending('old', { q: 'tomate' }));
  state = pantry.default(state, pantry.fetchPantry.pending('new', { q: 'leche' }));
  const data = q => ({ items: [{ id: q }], pagination: { page: 1 }, estado: 'activo', q, orden: 'fifo' });
  state = pantry.default(state, pantry.fetchPantry.fulfilled(data('leche'), 'new', {}));
  state = pantry.default(state, pantry.fetchPantry.fulfilled(data('tomate'), 'old', {}));
  assert.equal(state.searchQuery, 'leche');
  assert.equal(state.items[0].id, 'leche');
});

test('history retains filters and ignores late requests', () => {
  let state = finance.default(undefined, finance.fetchTransactions.pending('old', {}));
  const filters = { tipo: 'gasto', id_fondo: 'conjunto' };
  state = finance.default(state, finance.fetchTransactions.pending('new', filters));
  state = finance.default(state, finance.fetchTransactions.fulfilled([{ id: 2 }], 'new', filters));
  state = finance.default(state, finance.fetchTransactions.fulfilled([{ id: 1 }], 'old', {}));
  assert.equal(state.transactions[0].id, 2);
  assert.deepEqual(state.transactionParams, filters);
  assert.equal(state.loading, false);
});

test('finance failures stop the loading state and expose a retryable error', () => {
  let state = finance.default(undefined, finance.fetchInitialFinanceData.pending('request'));
  state = finance.default(state, finance.fetchInitialFinanceData.rejected(new Error('Offline'), 'request'));
  assert.equal(state.loading, false);
  assert.match(state.error, /conexión/);
});


test('pantry category is filtered on server and manual changes use a dedicated patch', async () => {
  const requests = [];
  globalThis.fetch = async (url, options) => {
    requests.push({ url, options });
    return new Response(JSON.stringify({ ok: true, data: [] }));
  };
  await api.getPantry({ categoria_producto: 'aseo_hogar', page: 2 });
  assert.equal(new URL(requests[0].url, 'http://localhost').searchParams.get('categoria_producto'), 'aseo_hogar');
  await api.updatePantryCategory(15, 'otros');
  assert.match(requests[1].url, /pantry\/15\/category$/);
  assert.equal(requests[1].options.method, 'PATCH');
  assert.deepEqual(JSON.parse(requests[1].options.body), { categoria_producto: 'otros' });
});

test('failed category changes preserve current pantry items', async () => {
  const store = configureStore({ reducer: { pantry: pantry.default, finance: finance.default } });
  const before = store.getState().pantry;
  let calls = 0;
  globalThis.fetch = async () => { calls++; return new Response(JSON.stringify({ ok: false, message: 'Error al guardar' })); };
  await assert.rejects(store.dispatch(pantry.recategorizePantryItem({ id: 1, categoria_producto: 'otros' })).unwrap(),
    error => error.message === 'Error al guardar');
  assert.equal(calls, 1);
  assert.deepEqual(store.getState().pantry.items, before.items);
});


test('bulk updates use one write, preserve the category filter and refresh once', async () => {
  const requests = [];
  globalThis.fetch = async (url, options = {}) => {
    requests.push({ url, options });
    return new Response(JSON.stringify(url.includes('/pantry/bulk')
      ? { ok: true, data: [{ id: 1 }], updated: 1, skipped: 0 }
      : { ok: true, data: [] }));
  };
  const store = configureStore({ reducer: { pantry: pantry.default, finance: finance.default } });
  await store.dispatch(pantry.fetchPantry({ categoria_producto: 'aseo_hogar' })).unwrap();
  requests.length = 0;
  const result = await store.dispatch(pantry.bulkUpdatePantry({ ids: [1, 2], accion: 'consumir' })).unwrap();
  assert.equal(result.updated, 1);
  const writes = requests.filter(request => request.options.method === 'POST');
  assert.equal(writes.length, 1);
  assert.deepEqual(JSON.parse(writes[0].options.body), { ids: [1, 2], accion: 'consumir' });
  const refreshes = requests.filter(request => request.url.includes('/pantry?'));
  assert.equal(refreshes.length, 1);
  assert.equal(new URL(refreshes[0].url, 'http://localhost').searchParams.get('categoria_producto'), 'aseo_hogar');
});

test('a failed batch retains the inventory and performs no refresh', async () => {
  const store = configureStore({ reducer: { pantry: pantry.default, finance: finance.default } });
  const before = store.getState().pantry;
  let calls = 0;
  globalThis.fetch = async () => { calls++; return new Response(JSON.stringify({ ok: false, message: 'Sin conexión' })); };
  await assert.rejects(store.dispatch(pantry.bulkUpdatePantry({ ids: [1], accion: 'consumir' })).unwrap(), error => error.message === 'Sin conexión');
  assert.equal(calls, 1);
  assert.deepEqual(store.getState().pantry.items, before.items);
});


test('an old backend gives an actionable bulk error without individual write fallbacks', async () => {
  let calls = 0;
  globalThis.fetch = async () => { calls++; return new Response(JSON.stringify({ detail: 'Not Found' }), { status: 404 }); };
  await assert.rejects(api.updatePantryBulk({ ids: [1], accion: 'consumir' }), /backend.*operaciones en grupo/);
  assert.equal(calls, 1);
});

test('a successful bulk write with failed refresh stays successful to avoid duplicate changes', async () => {
  let writes = 0;
  globalThis.fetch = async (url) => {
    if (url.includes('/pantry/bulk')) { writes++; return new Response(JSON.stringify({ ok: true, updated: 2, skipped: 0 })); }
    return new Response(JSON.stringify({ detail: 'Offline' }), { status: 503 });
  };
  const store = configureStore({ reducer: { pantry: pantry.default, finance: finance.default } });
  const result = await store.dispatch(pantry.bulkUpdatePantry({ ids: [1, 2], accion: 'consumir' })).unwrap();
  assert.equal(result.updated, 2);
  assert.equal(result.refreshFailed, true);
  assert.equal(writes, 1);
  assert.match(store.getState().pantry.error, /No se pudo cargar/);
});
