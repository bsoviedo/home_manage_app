import React, { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Search, AlertTriangle, ChevronLeft, ChevronRight, X, Package, Leaf, SprayCan, Sparkles, LayoutGrid } from 'lucide-react';
import PantryItemCard from '../components/pantry/PantryItemCard';
import { fetchPantry, updatePantryItem, recategorizePantryItem, bulkUpdatePantry } from '../store/pantrySlice';
import { PANTRY_CATEGORIES } from '../utils/pantry';
import { showToast } from '../store/uiSlice';

const categoryIcons = { alimentos: Leaf, aseo_hogar: SprayCan, cuidado_personal: Sparkles, otros: Package };

export default function PantryPage() {
  const [selectedIds, setSelectedIds] = useState([]);
  const [bulkSaving, setBulkSaving] = useState(false);
  const [bulkEditing, setBulkEditing] = useState(false);
  const [bulkCategory, setBulkCategory] = useState('alimentos');
  const [category, setCategory] = useState('');
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [viewState, setViewState] = useState('activo');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(24);
  const [orden, setOrden] = useState('fifo');

  const dispatch = useDispatch();
  const { items, damagedItems, pagination, loading, error } = useSelector((state) => state.pantry);

  // Debounce search so typing filters across ALL active/damaged items in backend
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch((prev) => {
        if (prev !== search) {
          setPage(1);
          return search;
        }
        return prev;
      });
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    dispatch(
      fetchPantry({
        estado: viewState,
        q: debouncedSearch,
        page,
        page_size: pageSize,
        orden,
        categoria_producto: category
      })
    );
  }, [viewState, debouncedSearch, page, pageSize, orden, category, dispatch]);

  const activeItems = viewState === 'dañado' ? damagedItems : items;
  const selectedItems = activeItems.filter(item => selectedIds.includes(item.id));
  const allSelected = activeItems.length > 0 && selectedItems.length === activeItems.length;
  const anyNonFood = selectedItems.some(item => (item.categoria_producto || 'alimentos') !== 'alimentos');
  const allNonFood = selectedItems.length > 0 && selectedItems.every(item => (item.categoria_producto || 'alimentos') !== 'alimentos');
  const clearSelection = () => { setSelectedIds([]); setBulkEditing(false); };
  const toggleSelection = id => { setSelectedIds(previous => previous.includes(id) ? previous.filter(value => value !== id) : [...previous, id]); };
  const togglePage = () => { setSelectedIds(allSelected ? [] : activeItems.map(item => item.id)); setBulkEditing(false); };
  const totalItems = pagination?.total ?? activeItems.length;
  const totalPages = pagination?.total_pages ?? 1;
  const currentPage = pagination?.page ?? page;
  const totalValor = pagination?.total_valor ?? activeItems.reduce((acc, it) => acc + parseFloat(it.precio || 0), 0);

  const startIndex = totalItems === 0 ? 0 : (currentPage - 1) * pageSize + 1;
  const endIndex = Math.min(totalItems, currentPage * pageSize);

  const formatCOP = (val) => '$' + Number(val || 0).toLocaleString('es-CO') + ' COP';

  const handleChangePageSize = (newSize) => {
    clearSelection();
    setPageSize(Number(newSize));
    setPage(1);
  };

  const handleGoToPage = (targetPage) => {
    const next = Math.max(1, Math.min(totalPages, targetPage));
    if (next !== page) {
      clearSelection();
      setPage(next);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleClearSearch = () => {
    clearSelection();
    setSearch('');
    setDebouncedSearch('');
    setPage(1);
  };

  const updateItem = async (id, estado) => {
    try {
      await dispatch(updatePantryItem({ id, estado })).unwrap();
      const food = (activeItems.find(item => item.id === id)?.categoria_producto || 'alimentos') === 'alimentos';
      dispatch(showToast({ message: estado === 'consumido' ? (food ? 'Producto marcado como consumido' : 'Producto marcado como usado o acabado') : 'Producto marcado como dañado' }));
      setSelectedIds(previous => previous.filter(value => value !== id));
      if (activeItems.length === 1 && page > 1) setPage(page - 1);
    } catch { dispatch(showToast({ message: 'No se pudo actualizar el producto. Intenta de nuevo.' })); }
  };
  const handleRecategorize = async (id, categoria_producto) => {
    try {
      await dispatch(recategorizePantryItem({ id, categoria_producto })).unwrap();
      setSelectedIds(previous => previous.filter(value => value !== id));
      dispatch(showToast({ message: 'Categoría del producto actualizada.' }));
      return true;
    } catch { dispatch(showToast({ message: 'No se pudo actualizar la categoría. Intenta de nuevo.' })); return false; }
  };

  const handleBulk = async accion => {
    if (bulkSaving || !selectedItems.length) return;
    setBulkSaving(true);
    try {
      const result = await dispatch(bulkUpdatePantry({ ids: selectedItems.map(item => item.id), accion,
        ...(accion === 'recategorizar' ? { categoria_producto: bulkCategory } : {}) })).unwrap();
      const message = accion === 'recategorizar' ? `${result.updated} productos recategorizados.` : `${result.updated} productos marcados como consumidos o usados.`;
      const summary = result.skipped ? `${message} ${result.skipped} ya no estaban disponibles.` : message;
      dispatch(showToast({ message: result.refreshFailed ? `${summary} Los cambios se guardaron, pero no se pudo recargar la lista. Pulsa Reintentar.` : summary }));
      clearSelection();
    } catch (error) { dispatch(showToast({ message: error.message || 'No se pudieron completar los cambios. Intenta de nuevo.' })); }
    finally { setBulkSaving(false); }
  };

  const handleConsume = id => updateItem(id, 'consumido');
  const handleDamage = id => updateItem(id, 'dañado');

  const clearFilters = () => { handleClearSearch(); setCategory(''); };

  return (
    <section className="pantry-workspace" aria-label="Inventario de casa">
      {error && <div role="alert" className="error-notice"><span>{error}</span><button onClick={() => dispatch(fetchPantry({ estado: viewState, q: debouncedSearch, page, page_size: pageSize, orden, categoria_producto: category }))}>Reintentar</button></div>}
      <fieldset disabled={bulkSaving} className="pantry-filters-fieldset">
      <div className="pantry-toolbar">
        <div className="pantry-state-switch" role="group" aria-label="Estado de los productos">
          <button aria-pressed={viewState === 'activo'} onClick={() => { clearSelection(); setViewState('activo'); setPage(1); }}>En casa</button>
          <button aria-pressed={viewState === 'dañado'} onClick={() => { clearSelection(); setViewState('dañado'); setPage(1); }}>Dañados</button>
        </div>
        <div className="pantry-search"><Search size={18} aria-hidden="true" /><input type="search" aria-label="Buscar productos en la despensa" value={search} onChange={event => { clearSelection(); setSearch(event.target.value); }} placeholder="Buscar un producto…" />
          {search && <button aria-label="Limpiar búsqueda" onClick={handleClearSearch}><X size={16} /></button>}
        </div>
        <label className="pantry-sort"><span>Ordenar</span><select aria-label="Orden de los productos" value={orden} onChange={event => { clearSelection(); setOrden(event.target.value); setPage(1); }}><option value="fifo">Más antiguos primero</option><option value="recent">Más recientes primero</option></select></label>
      </div>
      <div className="pantry-category-filters" role="group" aria-label="Filtrar por categoría">
        <button aria-pressed={category === ''} onClick={() => { clearSelection(); setCategory(''); setPage(1); }}><LayoutGrid size={16} />Todo</button>
        {PANTRY_CATEGORIES.map(option => {
          const Icon = categoryIcons[option.value];
          return <button key={option.value} aria-pressed={category === option.value} onClick={() => { clearSelection(); setCategory(option.value); setPage(1); }}><Icon size={16} aria-hidden="true" />{option.label}</button>;
        })}
      </div>
      </fieldset>
      <div className="pantry-results-heading">
        <div><h2>{viewState === 'dañado' ? 'Productos dañados' : 'Productos en casa'}</h2><span role="status">{loading ? 'Actualizando…' : `${totalItems} ${totalItems === 1 ? 'producto' : 'productos'}${debouncedSearch ? ` para “${debouncedSearch}”` : ''}`}</span></div>
        <p>{viewState === 'dañado' ? 'Valor de los productos dañados' : 'Valor de los productos'}<strong>{formatCOP(totalValor)}</strong></p>
      </div>
      {viewState === 'dañado' && <p className="pantry-damage-notice"><AlertTriangle size={17} />Estos productos ya no están disponibles para usar.</p>}
      {activeItems.length > 0 && <div className="pantry-selection-toolbar">
        <label className="pantry-select-page"><input type="checkbox" checked={allSelected} ref={element => { if (element) element.indeterminate = selectedItems.length > 0 && !allSelected; }} disabled={loading || bulkSaving} onChange={togglePage} />Seleccionar esta página</label>
        <span role="status">{selectedItems.length ? `${selectedItems.length} seleccionados` : 'Selecciona varios para actualizarlos juntos'}</span>
        {selectedItems.length > 0 && <button disabled={bulkSaving} onClick={clearSelection}>Quitar selección</button>}
      </div>}
      {selectedItems.length > 0 && <div className="pantry-bulk-bar" aria-label="Acciones para productos seleccionados" aria-busy={bulkSaving}>
        <div className="pantry-bulk-actions">
          <strong>{selectedItems.length} {selectedItems.length === 1 ? 'producto seleccionado' : 'productos seleccionados'}</strong>
          <button className="secondary-button" disabled={bulkSaving || loading} aria-expanded={bulkEditing} onClick={() => setBulkEditing(!bulkEditing)}>Cambiar categoría</button>
          {viewState === 'activo' && <button className="primary-button" disabled={bulkSaving || loading} onClick={() => handleBulk('consumir')}>{bulkSaving ? 'Guardando…' : allNonFood ? 'Se usaron o se acabaron' : anyNonFood ? 'Consumidos / usados' : 'Marcar como consumidos'}</button>}
        </div>
        {bulkEditing && <div className="pantry-bulk-editor">
          <label className="field-label">Nueva categoría para los {selectedItems.length} productos<select value={bulkCategory} disabled={bulkSaving} onChange={event => setBulkCategory(event.target.value)}>{PANTRY_CATEGORIES.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}</select></label>
          <button className="secondary-button" disabled={bulkSaving} onClick={() => setBulkEditing(false)}>Cancelar</button>
          <button className="primary-button" disabled={bulkSaving || loading} onClick={() => handleBulk('recategorizar')}>{bulkSaving ? 'Guardando…' : 'Aplicar categoría'}</button>
        </div>}
      </div>}
      <div className="pantry-inventory" aria-busy={loading}>
        <div className="pantry-list-head" aria-hidden="true"><span>Producto · fecha de compra</span><span>Categoría</span><span>Valor</span><span>Acciones</span></div>
        {loading && activeItems.length === 0 ? <div className="pantry-empty" role="status"><Package size={28} /><h3>Cargando productos…</h3></div>
          : activeItems.length === 0 ? <div className="pantry-empty"><Search size={28} /><h3>No hay productos{category || debouncedSearch ? ' con estos filtros' : ' en esta vista'}</h3><p>{category || debouncedSearch ? 'Prueba otra categoría o cambia la búsqueda.' : 'Los productos de tus compras de mercado aparecerán aquí.'}</p>{(category || debouncedSearch) && <button className="secondary-button" onClick={clearFilters}>Limpiar filtros</button>}</div>
          : <div className={loading ? 'pantry-list is-loading' : 'pantry-list'}>{activeItems.map(item => <PantryItemCard key={item.id} item={item} onConsume={handleConsume} onDamage={handleDamage} onRecategorize={handleRecategorize} selected={selectedIds.includes(item.id)} onSelect={toggleSelection} bulkBusy={bulkSaving} />)}</div>}
      </div>
      <div className="pantry-list-footer">
        <label>Por página<select aria-label="Productos por página" value={pageSize} disabled={bulkSaving} onChange={event => handleChangePageSize(event.target.value)}>{[12,24,48].map(size => <option key={size} value={size}>{size}</option>)}</select></label>
        <span>{totalItems ? `${startIndex}–${endIndex} de ${totalItems}` : '0 productos'}</span>
        {totalPages > 1 && <div className="pantry-page-controls"><button aria-label="Página anterior" disabled={currentPage <= 1 || loading || bulkSaving} onClick={() => handleGoToPage(currentPage - 1)}><ChevronLeft size={18} /></button><span>{currentPage} / {totalPages}</span><button aria-label="Página siguiente" disabled={currentPage >= totalPages || loading || bulkSaving} onClick={() => handleGoToPage(currentPage + 1)}><ChevronRight size={18} /></button></div>}
      </div>
    </section>
  );
}
