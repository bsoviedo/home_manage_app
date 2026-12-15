import PaymentFields from '../common/PaymentFields';
import { todayInBogota, validateTransaction } from '../../utils/transactions';
import { useDialog } from '../../hooks/useDialog';
import React, { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { X, Plus, Trash2, Calculator, Loader2 } from 'lucide-react';
import { closeEditModal, showToast } from '../../store/uiSlice';
import { fetchTransactions, fetchDashboard } from '../../store/financeSlice';
import { fetchPantry } from '../../store/pantrySlice';
import { api } from '../../services/api';

export default function EditTransactionModal() {
  const dispatch = useDispatch();
  const { isOpen, txId } = useSelector((state) => state.ui.editModal);
  const { funds, creditCards, categoriesExpense, categoriesIncome } = useSelector((state) => state.finance);

  const transactionParams = useSelector(state => state.finance.transactionParams);
  const [originalTransaction, setOriginalTransaction] = useState(null);
  const [loadingFetch, setLoadingFetch] = useState(false);
  const [concept, setConcept] = useState('');
  const [total, setTotal] = useState(0);
  const [date, setDate] = useState('');
  const [type, setType] = useState('gasto');
  const [selectedFund, setSelectedFund] = useState('personal');
  const [categoryId, setCategoryId] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('bolsillo');
  const [cardId, setCardId] = useState('');
  const [thirdAmount, setThirdAmount] = useState(0);
  const [ownAmount, setOwnAmount] = useState(0);
  const [items, setItems] = useState([]);
  const [loadingSave, setLoadingSave] = useState(false);

  useEffect(() => {
    if (isOpen && txId) {
      setOriginalTransaction(null);
      setLoadingFetch(true);
      api.getTransaction(txId)
        .then((res) => {
          setLoadingFetch(false);
          if (!res.ok || !res.data) throw new Error('No se pudo cargar el registro');
          if (res.ok && res.data) {
            const tx = res.data;
            setOriginalTransaction(tx);
            setConcept(tx.descripcion || '');
            const t = parseFloat(tx.monto || 0);
            setTotal(t);
            setDate(tx.fecha?.substring(0, 10) || todayInBogota());
            setType(tx.tipo || 'gasto');
            setPaymentMethod(tx.medio_pago || 'bolsillo');
            setCardId(tx.id_tarjeta || '');
            setCategoryId(tx.id_categoria || 'general');

            const isSplit = tx.monto_terceros > 0 && tx.id_fondo !== 'padres_terceros';
            if (isSplit) {
              setSelectedFund('split');
              setThirdAmount(parseFloat(tx.monto_terceros || 0));
              setOwnAmount(parseFloat(tx.monto_propio || 0));
            } else {
              setSelectedFund(tx.id_fondo || tx.id_cuenta || 'personal');
              setThirdAmount(0);
              setOwnAmount(t);
            }

            setItems((tx.items || []).map((it) => ({
              id: it.id,
              nombre: it.nombre_producto || '',
              precio: parseFloat(it.precio || 0),
              estado: it.estado || 'activo'
            })));
          }
        })
        .catch(() => {
          setLoadingFetch(false);
          dispatch(showToast({ message: 'Error cargando datos de la transacción', icon: '❌' }));
        });
    }
  }, [isOpen, txId, dispatch]);

  const dialogRef = useDialog(isOpen, () => { if (loadingSave) return; dispatch(closeEditModal()); });
  if (!isOpen) return null;

  const isIncome = type === 'ingreso';
  const isSettlement = type === 'pago_tarjeta';
  const canManagePantry = !isIncome && !isSettlement && categoryId === 'mercado';

  const handleTotalChange = (val) => {
    const newTotal = parseFloat(val || 0);
    setTotal(newTotal);
    if (selectedFund === 'split') {
      setOwnAmount(Math.max(0, newTotal - thirdAmount));
    }
  };

  const handleThirdChange = (val) => {
    const third = parseFloat(val || 0);
    setThirdAmount(third);
    setOwnAmount(Math.max(0, total - third));
  };

  const handleOwnChange = (val) => {
    const own = parseFloat(val || 0);
    setOwnAmount(own);
    setThirdAmount(Math.max(0, total - own));
  };

  const handleItemFieldChange = (index, field, value) => {
    const updated = [...items];
    updated[index][field] = field === 'precio' ? parseFloat(value || 0) : value;
    setItems(updated);
  };

  const handleRemoveItem = (index) => {
    setItems(items.filter((_, idx) => idx !== index));
  };

  const handleAddItem = () => {
    if (!canManagePantry) return;
    setItems([...items, { nombre: '', precio: 0, estado: 'activo' }]);
  };

  const handleSumItemsToTotal = () => {
    const sum = items.reduce((acc, it) => acc + (parseFloat(it.precio) || 0), 0);
    if (sum > 0) {
      setTotal(sum);
      if (selectedFund === 'split') {
        setOwnAmount(Math.max(0, sum - thirdAmount));
      } else {
        setOwnAmount(sum);
      }
      dispatch(showToast({ message: `Total actualizado a $${sum.toLocaleString()}`, icon: '⚡' }));
    }
  };

  const handleSave = async () => {
    if (loadingSave || loadingFetch || !originalTransaction) return;
    if ((!isIncome && (paymentMethod === 'tarjeta_credito' || isSettlement)) && !cardId) { dispatch(showToast({ message: 'Selecciona la tarjeta.' })); return; }
    if (!canManagePantry && originalTransaction?.items?.length > 0 && items.length > 0) { dispatch(showToast({ message: 'Este movimiento tiene productos vinculados. Vuelve a Mercado para retirarlos antes de cambiar de categoría.' })); return; }
    const validationError = validateTransaction({ concept, total, date, items: canManagePantry ? items : [], split: selectedFund === 'split' && paymentMethod === 'bolsillo' && !isSettlement, own: ownAmount, third: thirdAmount });
    if (validationError) { dispatch(showToast({ message: validationError })); return; }
    setLoadingSave(true);
    let montoPropio = total;
    let montoTerceros = 0;
    let desgloseFondos = null;

    if (selectedFund === 'split') {
      montoTerceros = thirdAmount;
      montoPropio = ownAmount;
      desgloseFondos = [
        { ...(originalTransaction?.desglose_fondos?.find(f => ['prestamo_deuda', 'terceros_compartido', 'padres_terceros'].includes(f.id_fondo)) || { id_fondo: 'terceros_compartido' }), monto: montoTerceros },
        { id_fondo: originalTransaction?.id_fondo === 'split' ? 'personal' : (originalTransaction?.id_fondo || 'personal'), monto: montoPropio },
      ];
    } else if (selectedFund === 'padres_terceros') {
      montoPropio = 0;
      montoTerceros = total;
    }

    const payload = {
      tipo: type,
      medio_pago: paymentMethod,
      id_tarjeta: !isIncome && (paymentMethod === 'tarjeta_credito' || isSettlement) ? cardId : null,
      descripcion: concept,
      monto: total,
      fecha: date,
      id_fondo: paymentMethod === 'tarjeta_credito' ? null : selectedFund === 'split' ? (originalTransaction?.id_fondo || 'personal') : selectedFund,
      id_categoria: isSettlement ? null : categoryId || 'general',
      monto_propio: isSettlement ? 0 : paymentMethod === 'tarjeta_credito' ? total : montoPropio,
      monto_terceros: isSettlement || paymentMethod === 'tarjeta_credito' ? 0 : montoTerceros,
      desglose_fondos: isSettlement || paymentMethod === 'tarjeta_credito' ? null : desgloseFondos,
      items: (canManagePantry ? items : []).filter((it) => it.nombre.trim() !== ''),
    };

    try {
      const res = await api.updateTransaction(txId, payload);
      setLoadingSave(false);
      if (res.ok) {
        dispatch(closeEditModal());
        dispatch(showToast({ message: '¡Transacción e ítems actualizados con éxito!', icon: '✅' }));
        dispatch(fetchTransactions(transactionParams));
        dispatch(fetchDashboard());
        dispatch(fetchPantry('activo'));
      } else {
        dispatch(showToast({ message: res.message || 'Error actualizando', icon: '❌' }));
      }
    } catch (error) {
      setLoadingSave(false);
      dispatch(showToast({ message: error.message || 'No se pudo actualizar el movimiento.' }));
    }
  };

  const catList = isIncome ? categoriesIncome : categoriesExpense;

  return (
    <div className="fixed inset-0 z-50 bg-black/60 glass flex items-center justify-center p-4">
      <div ref={dialogRef} role="dialog" aria-modal="true" aria-label="Editar movimiento" className="bg-white  border border-slate-200  rounded-3xl p-6 max-w-lg w-full shadow-2xl space-y-4 max-h-[92vh] overflow-y-auto animate-in fade-in zoom-in duration-200">
        <div className="flex items-center justify-between border-b border-slate-100  pb-3 sticky top-0 bg-white  z-10">
          <h3 className="font-bold text-base flex items-center space-x-2">
            <span>✏️</span>
            <span>Editar Transacción #{txId}</span>
          </h3>
          <button aria-label="Cerrar"
            onClick={() => dispatch(closeEditModal())}
            className="p-1 rounded-full text-slate-600 hover:text-slate-700"
          >
              <X className="w-5 h-5" />
          </button>
        </div>

        {loadingFetch ? (
          <div className="py-12 flex flex-col items-center justify-center space-y-2 text-slate-600">
            <Loader2 className="w-6 h-6 animate-spin text-emerald-700" />
            <span className="text-xs">Cargando transacción e ítems...</span>
          </div>
        ) : (
          <div className="space-y-4 text-xs">
            <div>
              <label className="block text-slate-600 mb-1">Concepto / Comercio</label>
              <input
aria-label="Concepto / Comercio"                 type="text"
                value={concept}
                onChange={(e) => setConcept(e.target.value)}
                className="w-full bg-slate-50  border border-slate-200  rounded-xl px-3 py-2 text-sm font-semibold focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-slate-600 mb-1">Total (COP)</label>
                <input
aria-label="Total (COP)"                   type="number"
                  value={total}
                  onChange={(e) => handleTotalChange(e.target.value)}
                  className="w-full bg-slate-50  border border-slate-200  rounded-xl px-3 py-2 text-sm font-bold text-emerald-700 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-slate-600 mb-1">Fecha</label>
                <input
aria-label="Fecha"                   type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full bg-slate-50  border border-slate-200  rounded-xl px-3 py-2 text-sm focus:outline-none"
                />
              </div>
            </div>

            <PaymentFields onManageCards={() => dispatch(closeEditModal())} method={paymentMethod} onMethodChange={method => { setPaymentMethod(method); if (selectedFund === 'split') setSelectedFund(originalTransaction?.id_fondo || 'personal'); setThirdAmount(0); setOwnAmount(total); }} cardId={cardId} onCardChange={setCardId} fundId={selectedFund === 'split' ? originalTransaction?.id_fondo || 'personal' : selectedFund} onFundChange={setSelectedFund} cards={creditCards} funds={funds} income={isIncome} settlement={isSettlement} />
            {!isIncome && !isSettlement && paymentMethod === 'bolsillo' && <button type="button" className="secondary-button" aria-pressed={selectedFund === 'split'} onClick={() => { setSelectedFund(selectedFund === 'split' ? (originalTransaction?.id_fondo || 'personal') : 'split'); setOwnAmount(total - thirdAmount); }}>Dividir pago con terceros</button>}

            {/* Split Section */}
            {selectedFund === 'split' && !isSettlement && paymentMethod === 'bolsillo' && (
              <div className="p-3 bg-purple-500/10 border border-purple-500/20 rounded-xl space-y-2">
                <div className="flex items-center justify-between font-bold text-purple-700">
                  <span>🍕 Desglose de Fondos</span>
                  <span>Mío: ${Number(ownAmount).toLocaleString()}</span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[11px] text-slate-600">Aporte Terceros</label>
                    <input
aria-label="Aporte Terceros"                       type="number"
                      value={thirdAmount}
                      onChange={(e) => handleThirdChange(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2 py-1 text-xs"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] text-slate-600">Aporte Propio</label>
                    <input
aria-label="Aporte Propio"                       type="number"
                      value={ownAmount}
                      onChange={(e) => handleOwnChange(e.target.value)}
                      className="w-full bg-[#0b0f19] border border-slate-800 rounded-lg px-2 py-1 text-xs"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Category */}
            {!isSettlement && <div>
              <label className="block text-slate-600 mb-1.5">Categoría</label>
              <select
aria-label="Categoría"                 value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full bg-slate-50  border border-slate-200  rounded-xl px-3 py-2 text-xs focus:outline-none"
              >
                {catList.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nombre}
                  </option>
                ))}
              </select>
            </div>}

            {!canManagePantry && originalTransaction?.items?.length > 0 && items.length > 0 && <p className="accounting-note">Este movimiento tiene productos vinculados. Para cambiar su categoría, vuelve a Mercado y retíralos primero.</p>}
            {/* LINKED ITEMS EDITING */}
            {canManagePantry && <div className="space-y-2 pt-2 border-t border-slate-100 ">
              <div className="flex items-center justify-between">
                <label className="font-semibold text-slate-700 ">
                  🛒 Productos Vinculados en Despensa ({items.length})
                </label>
                <div className="flex items-center space-x-1.5">
                  {items.length > 0 && (
                    <button
                      type="button"
                      onClick={handleSumItemsToTotal}
                      className="text-[11px] font-bold text-purple-700 hover:text-purple-700 bg-purple-500/10 px-2 py-1 rounded-lg flex items-center space-x-1"
                      title="Calcular Total de la Factura sumando los precios de los productos"
                    >
                      <Calculator className="w-3 h-3" />
                      <span>Sumar a Total</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleAddItem}
                    className="text-[11px] font-bold text-emerald-700 hover:text-emerald-700 bg-emerald-500/10 px-2 py-1 rounded-lg flex items-center space-x-1"
                  >
                    <Plus className="w-3 h-3" />
                    <span>Agregar</span>
                  </button>
                </div>
              </div>

              {items.length === 0 ? (
                <p className="text-[11px] text-slate-600 italic py-1">
                  Esta transacción no tiene productos específicos vinculados.
                </p>
              ) : (
                <div className="max-h-44 overflow-y-auto space-y-2 pr-1">
                  {items.map((it, idx) => (
                    <div
                      key={it.id || idx}
                      className="p-2 bg-slate-50  rounded-xl border border-slate-200  space-y-1.5"
                    >
                      <div className="flex items-center space-x-2">
                        <input
                          type="text"
                          value={it.nombre}
                          onChange={(e) => handleItemFieldChange(idx, 'nombre', e.target.value)}
                          placeholder="Nombre del producto..."
                          className="min-w-0 flex-1 bg-transparent border-none text-xs font-semibold text-slate-900  focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => handleRemoveItem(idx)}
                          className="p-1 text-slate-600 hover:text-rose-700 transition"
                          title="Eliminar producto"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="flex items-center space-x-2 text-[11px]">
                        <div className="flex items-center space-x-1 w-28 bg-white  px-2 py-1 rounded-lg border border-slate-200 ">
                          <span className="text-slate-600 text-[11px]">$</span>
                          <input
                            type="number"
                            value={it.precio}
                            onChange={(e) => handleItemFieldChange(idx, 'precio', e.target.value)}
                            placeholder="0"
                            className="w-full bg-transparent border-none font-bold text-emerald-700 focus:outline-none text-right text-xs"
                          />
                        </div>

                        <select
                          value={it.estado}
                          onChange={(e) => handleItemFieldChange(idx, 'estado', e.target.value)}
                          className="bg-white  px-2 py-1 rounded-lg border border-slate-200  text-[11px] font-semibold text-slate-700  focus:outline-none"
                        >
                          <option value="activo">🟢 Activo en Despensa</option>
                          <option value="consumido">🍽️ Consumido</option>
                          <option value="dañado">⚠️ Dañado</option>
                        </select>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>}
          </div>
        )}

        <div className="flex items-center space-x-3 pt-3 border-t border-slate-100  sticky bottom-0 bg-white ">
          <button
            onClick={() => dispatch(closeEditModal())}
            className="min-w-0 flex-1 py-2.5 rounded-xl border border-slate-300  text-xs font-semibold hover:bg-slate-100  transition"
          >
            Cancelar
          </button>
          <button
            onClick={handleSave}
            disabled={loadingSave || loadingFetch}
            className="min-w-0 flex-1 py-2.5 rounded-xl bg-emerald-500 text-white text-xs font-bold hover:bg-emerald-600 transition shadow-lg shadow-emerald-500/30"
          >
            {loadingSave ? 'Guardando...' : 'Guardar Cambios'}
          </button>
        </div>
      </div>
    </div>
  );
}
