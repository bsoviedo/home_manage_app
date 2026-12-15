import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { api } from '../services/api';
import { fetchDashboard } from './financeSlice';

export const fetchPantry = createAsyncThunk('pantry/fetchPantry', async (arg = 'activo') => {
  const opts = typeof arg === 'string' ? { estado: arg } : (arg || {});
  const {
    estado = 'activo',
    q = '',
    page = 1,
    page_size = 24,
    orden = 'fifo',
    categoria_producto = ''
  } = opts;
  const res = await api.getPantry({ estado, q, page, page_size, orden, categoria_producto });
  const items = res.data || [];
  const pagination = res.pagination || {
    total: items.length,
    page,
    page_size,
    total_pages: 1,
    total_valor: items.reduce((acc, it) => acc + parseFloat(it.precio || 0), 0)
  };
  return { items, pagination, estado, q, orden, categoria_producto };
});

export const updatePantryItem = createAsyncThunk(
  'pantry/updateItem',
  async ({ id, estado }, { dispatch, getState }) => {
    const res = await api.updatePantryStatus(id, estado);
    if (!res.ok) throw new Error(res.message || 'No se pudo actualizar el producto');
    dispatch(fetchDashboard());
    const { currentFilter, searchQuery, pagination, orden, categoryFilter } = getState().pantry;
    dispatch(
      fetchPantry({
        estado: currentFilter || 'activo',
        q: searchQuery || '',
        page: pagination?.page || 1,
        page_size: pagination?.page_size || 24,
        categoria_producto: categoryFilter,
        orden: orden || 'fifo'
      })
    );
    return res;
  }
);

export const recategorizePantryItem = createAsyncThunk(
  'pantry/recategorize',
  async ({ id, categoria_producto }, { dispatch, getState }) => {
    const res = await api.updatePantryCategory(id, categoria_producto);
    if (!res.ok) throw new Error(res.message || 'No se pudo cambiar la categoría');
    const { currentFilter, searchQuery, pagination, orden, categoryFilter } = getState().pantry;
    await dispatch(fetchPantry({ estado: currentFilter, q: searchQuery,
      page: pagination.page, page_size: pagination.page_size, orden,
      categoria_producto: categoryFilter })).unwrap();
    dispatch(fetchDashboard());
    return res;
  }
);

export const bulkUpdatePantry = createAsyncThunk(
  'pantry/bulkUpdate',
  async (payload, { dispatch, getState }) => {
    const res = await api.updatePantryBulk(payload);
    if (!res.ok) throw new Error(res.message || 'No se pudieron actualizar los productos');
    const { currentFilter, searchQuery, pagination, orden, categoryFilter } = getState().pantry;
    // The write already succeeded. A refresh failure must not invite another write.
    const refresh = await dispatch(fetchPantry({ estado: currentFilter, q: searchQuery,
      page: pagination.page, page_size: pagination.page_size, orden,
      categoria_producto: categoryFilter }));
    dispatch(fetchDashboard());
    return { ...res, refreshFailed: fetchPantry.rejected.match(refresh) };
  }
);

const pantrySlice = createSlice({
  name: 'pantry',
  initialState: {
    items: [],
    damagedItems: [],
    categoryFilter: '',
    currentFilter: 'activo',
    searchQuery: '',
    orden: 'fifo',
    pagination: {
      total: 0,
      page: 1,
      page_size: 24,
      total_pages: 1,
      total_valor: 0
    },
    error: null,
    requestId: null,
    loading: false
  },
  reducers: {
    setSearchQuery(state, action) {
      state.searchQuery = action.payload;
    },
    setPantryFilter(state, action) {
      state.currentFilter = action.payload;
    }
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchPantry.pending, (state, action) => {
        state.requestId = action.meta.requestId;
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchPantry.fulfilled, (state, action) => {
        if (state.requestId !== action.meta.requestId) return;
        state.loading = false;
        if (action.payload.estado === 'dañado') {
          state.damagedItems = action.payload.items;
        } else {
          state.items = action.payload.items;
        }
        state.currentFilter = action.payload.estado;
        state.searchQuery = action.payload.q;
        state.orden = action.payload.orden;
        state.categoryFilter = action.payload.categoria_producto;
        state.pagination = action.payload.pagination;
      })
      .addCase(fetchPantry.rejected, (state, action) => {
        if (state.requestId !== action.meta.requestId) return;
        state.loading = false;
        state.error = 'No se pudo cargar la despensa. Intenta de nuevo.';
      });
  }
});

export const { setSearchQuery, setPantryFilter } = pantrySlice.actions;
export default pantrySlice.reducer;
