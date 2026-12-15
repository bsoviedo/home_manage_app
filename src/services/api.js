// API Client for FastAPI Backend
const API_BASE = import.meta.env.VITE_API_URL || '/api';

async function readResponse(res) {
  if (res.status === 401 || res.status === 403) {
    if (!res.url.includes('/auth/verify')) {
      localStorage.removeItem('pwa_token');
      window.dispatchEvent(new Event('auth-expired'));
    }
    throw new Error('La sesión venció o el PIN es incorrecto. Vuelve a ingresar.');
  }
  let data;
  try { data = await res.json(); } catch { throw new Error('El servidor no respondió correctamente. Intenta de nuevo.'); }
  if (!res.ok || data.ok === false) {
    const detail = typeof data.detail === 'string' ? data.detail : '';
    throw new Error(data.message || detail || 'No se pudo completar la operación. Intenta de nuevo.');
  }
  return data;
}

function getHeaders() {
  const token = localStorage.getItem('pwa_token') || '';
  return {
    'Content-Type': 'application/json',
    'Authorization': token ? `Bearer ${token}` : ''
  };
}

export const api = {
  // Auth
  async verifyPin(pin) {
    const res = await fetch(`${API_BASE}/auth/verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pin })
    });
    return readResponse(res);
  },

  async getCreditCards() {
    return readResponse(await fetch(`${API_BASE}/credit-cards`, { headers: getHeaders() }));
  },
  async createCreditCard(data) {
    return readResponse(await fetch(`${API_BASE}/credit-cards`, {method:'POST', headers:getHeaders(), body:JSON.stringify(data)}));
  },
  async updateCreditCard(id, data) {
    return readResponse(await fetch(`${API_BASE}/credit-cards/${encodeURIComponent(id)}`, {method:'PUT', headers:getHeaders(), body:JSON.stringify(data)}));
  },
  // Funds & Categories
  async getFunds() {
    const res = await fetch(`${API_BASE}/funds`, { headers: getHeaders() });
    return readResponse(res);
  },

  async setFundBaseline(fundId, saldoInicial) {
    const res = await fetch(`${API_BASE}/funds/${fundId}/baseline`, {
      method: 'PUT',
      headers: getHeaders(),
      body: JSON.stringify({ saldo_inicial: Number(saldoInicial) })
    });
    return readResponse(res);
  },

  async rechargeFund(fundId, data) {
    const res = await fetch(`${API_BASE}/funds/${fundId}/recharge`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(data)
    });
    return readResponse(res);
  },

  async resetFundCycle(fundId, data) {
    const res = await fetch(`${API_BASE}/funds/${fundId}/reset-cycle`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(data)
    });
    return readResponse(res);
  },

  async getCategories(tipo = 'gasto') {
    const res = await fetch(`${API_BASE}/categories?tipo=${tipo}`, { headers: getHeaders() });
    return readResponse(res);
  },

  // Dashboard & Analytics
  async getDashboard() {
    const res = await fetch(`${API_BASE}/dashboard`, { headers: getHeaders() });
    return readResponse(res);
  },

  async getAnalytics(params = 'month') {
    const query = typeof params === 'string'
      ? `period=${params}`
      : new URLSearchParams(params).toString();
    const res = await fetch(`${API_BASE}/analytics?${query}`, { headers: getHeaders() });
    return readResponse(res);
  },

  async getCategoryDrilldown(categoryId, params = 'month') {
    const query = typeof params === 'string'
      ? `period=${params}`
      : new URLSearchParams(params).toString();
    const res = await fetch(`${API_BASE}/analytics/category/${categoryId}?${query}`, { headers: getHeaders() });
    return readResponse(res);
  },

  async compareCategories(data) {
    const res = await fetch(`${API_BASE}/analytics/compare`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(data)
    });
    return readResponse(res);
  },

  // Transactions
  async getTransactions(params = {}) {
    const query = new URLSearchParams(params).toString();
    const res = await fetch(`${API_BASE}/transactions?${query}`, { headers: getHeaders() });
    return readResponse(res);
  },

  async getTransaction(txId) {
    const res = await fetch(`${API_BASE}/transactions/${txId}`, { headers: getHeaders() });
    return readResponse(res);
  },

  async createTransaction(data) {
    const res = await fetch(`${API_BASE}/transactions`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(data)
    });
    return readResponse(res);
  },

  async updateTransaction(txId, data) {
    const res = await fetch(`${API_BASE}/transactions/${txId}`, {
      method: 'PUT',
      headers: getHeaders(),
      body: JSON.stringify(data)
    });
    return readResponse(res);
  },

  async deleteTransaction(txId) {
    const res = await fetch(`${API_BASE}/transactions/${txId}`, {
      method: 'DELETE',
      headers: getHeaders()
    });
    return readResponse(res);
  },

  async processText(text) {
    const res = await fetch(`${API_BASE}/transactions/process-text`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ text })
    });
    return readResponse(res);
  },

  async scanReceipt(file) {
    const formData = new FormData();
    formData.append('file', file);
    const token = localStorage.getItem('pwa_token') || '';
    const res = await fetch(`${API_BASE}/transactions/scan-receipt`, {
      method: 'POST',
      headers: { 'Authorization': token ? `Bearer ${token}` : '' },
      body: formData
    });
    return readResponse(res);
  },

  // Pantry (FIFO)
  async getPantry(arg = {}) {
    const opts = typeof arg === 'string' ? { estado: arg } : (arg || {});
    const {
      estado = 'activo',
      q = '',
      page = 1,
      page_size = 24,
      orden = 'fifo',
      categoria_producto = ''
    } = opts;
    const params = new URLSearchParams({
      estado,
      page: String(page),
      page_size: String(page_size),
      orden
    });
    if (q && q.trim()) {
      params.set('q', q.trim());
    }
    if (categoria_producto) params.set('categoria_producto', categoria_producto);
    const res = await fetch(`${API_BASE}/pantry?${params.toString()}`, { headers: getHeaders() });
    return readResponse(res);
  },

  async updatePantryBulk(payload) {
    let res;
    try {
      res = await fetch(`${API_BASE}/pantry/bulk`, {
        method: 'POST', headers: getHeaders(), body: JSON.stringify(payload)
      });
    } catch {
      throw new Error('No se pudo conectar con el servidor. Comprueba la conexión y vuelve a intentar.');
    }
    if (res.status === 404 || res.status === 405) {
      throw new Error('El backend todavía no tiene las operaciones en grupo. Actualízalo o reinícialo y vuelve a intentar.');
    }
    return readResponse(res);
  },

  async updatePantryCategory(id, categoria_producto) {
    const res = await fetch(`${API_BASE}/pantry/${id}/category`, {
      method: 'PATCH', headers: getHeaders(), body: JSON.stringify({ categoria_producto })
    });
    return readResponse(res);
  },

  async updatePantryStatus(id_item, estado) {
    const res = await fetch(`${API_BASE}/pantry/update`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ id_item, estado })
    });
    return readResponse(res);
  },

  // Financial Calendar & Payment Dates
  async getCalendarMonth(year, month) {
    const query = year && month ? `?year=${year}&month=${month}` : '';
    const res = await fetch(`${API_BASE}/calendar/month${query}`, { headers: getHeaders() });
    return readResponse(res);
  },

  async getCalendarEvents() {
    const res = await fetch(`${API_BASE}/calendar/events`, { headers: getHeaders() });
    return readResponse(res);
  },

  async saveCalendarEvent(eventData) {
    const res = await fetch(`${API_BASE}/calendar/events`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(eventData)
    });
    return readResponse(res);
  },

  async deleteCalendarEvent(eventId) {
    const res = await fetch(`${API_BASE}/calendar/events/${eventId}`, {
      method: 'DELETE',
      headers: getHeaders()
    });
    return readResponse(res);
  }
};
