import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { api } from '../services/api';

export const fetchInitialFinanceData = createAsyncThunk('finance/fetchInitial', async () => {
  const [fundsRes, catExpRes, catIncRes, dashRes, cardsRes] = await Promise.all([
    api.getFunds(),
    api.getCategories('gasto'),
    api.getCategories('ingreso'),
    api.getDashboard(),
    api.getCreditCards()
  ]);
  return {
    funds: fundsRes.data || [],
    categoriesExpense: catExpRes.data || [],
    categoriesIncome: catIncRes.data || [],
    creditCards: cardsRes.data || [],
    dashboard: dashRes
  };
});

export const fetchDashboard = createAsyncThunk('finance/fetchDashboard', async () => {
  return await api.getDashboard();
});

export const fetchAnalytics = createAsyncThunk('finance/fetchAnalytics', async (period) => {
  return await api.getAnalytics(period);
});

export const fetchTransactions = createAsyncThunk('finance/fetchTransactions', async (params) => {
  const res = await api.getTransactions(params);
  return res.data || [];
});

const financeSlice = createSlice({
  name: 'finance',
  initialState: {
    funds: [],
    creditCards: [],
    categoriesExpense: [],
    categoriesIncome: [],
    dashboard: null,
    analytics: null,
    transactions: [],
    loading: false,
    error: null,
    transactionParams: {},
    analyticsParams: 'month',
    requests: {}
  },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchInitialFinanceData.fulfilled, (state, action) => {
        state.funds = action.payload.funds;
        state.creditCards = action.payload.creditCards;
        state.categoriesExpense = action.payload.categoriesExpense;
        state.categoriesIncome = action.payload.categoriesIncome;
        state.dashboard = action.payload.dashboard;
      })
      .addCase(fetchDashboard.fulfilled, (state, action) => {
        if (state.requests.fetchDashboard !== action.meta.requestId) return;
        state.dashboard = action.payload;
        if (action.payload.resumen?.tarjetas) state.creditCards = action.payload.resumen.tarjetas;
      })
      .addCase(fetchAnalytics.fulfilled, (state, action) => {
        if (state.requests.fetchAnalytics !== action.meta.requestId) return;
        state.analytics = action.payload;
      })
      .addCase(fetchTransactions.fulfilled, (state, action) => {
        if (state.requests.transactions !== action.meta.requestId) return;
        state.transactions = action.payload;
        state.transactionParams = action.meta.arg || {};
      })
      .addMatcher(action => action.type.startsWith('finance/') && action.type.endsWith('/pending'), (state, action) => {
        state.loading = true;
        state.error = null;
        const key = action.type.includes('fetchTransactions') ? 'transactions' : action.type.split('/')[1];
        state.requests[key] = action.meta.requestId;
        if (key === 'transactions') state.transactionParams = action.meta.arg || {};
        if (key === 'fetchAnalytics') state.analyticsParams = action.meta.arg || 'month';
      })
      .addMatcher(action => action.type.startsWith('finance/') && /\/(fulfilled|rejected)$/.test(action.type), (state, action) => {
        const key = action.type.includes('fetchTransactions') ? 'transactions' : action.type.split('/')[1];
        if (state.requests[key] !== action.meta.requestId) return;
        delete state.requests[key];
        state.loading = Object.keys(state.requests).length > 0;
        if (action.type.endsWith('/rejected')) state.error = 'No se pudieron cargar tus datos. Revisa la conexión e intenta de nuevo.';
      });
  }
});

export default financeSlice.reducer;
