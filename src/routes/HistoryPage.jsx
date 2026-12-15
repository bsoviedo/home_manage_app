import { todayInBogota } from '../utils/transactions';
import React, { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Plus, Trash2, Pencil, ArrowDownLeft, ArrowUpRight, CreditCard, ArrowRightLeft } from 'lucide-react';
import { fetchTransactions, fetchDashboard } from '../store/financeSlice';
import { openConfirmModal, openEditModal, showToast } from '../store/uiSlice';
import { api } from '../services/api';

export default function HistoryPage() {
  const dispatch = useDispatch();
  const { transactions, funds, creditCards } = useSelector((state) => state.finance);

  const [fund, setFund] = useState('');
  const [card, setCard] = useState('');
  const [type, setType] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');

  useEffect(() => {
    const params = {};
    if (fund) params.id_fondo = fund;
    if (card) params.id_tarjeta = card;
    if (type) params.tipo = type;
    if (fromDate) params.fecha_inicio = fromDate;
    if (toDate) params.fecha_fin = toDate;
    if (fromDate && toDate && fromDate > toDate) return;
    dispatch(fetchTransactions(params));
  }, [fund, card, type, fromDate, toDate, dispatch]);

  const formatCOP = (val) => '$' + Number(val || 0).toLocaleString('es-CO') + ' COP';

  const handleDelete = async (txId) => {
    if (!confirm(`¿Eliminar la transacción #${txId}?`)) return;
    try {
      const res = await api.deleteTransaction(txId);
      if (res.ok) {
        dispatch(showToast({ message: 'Transacción eliminada', icon: '🗑️' }));
        dispatch(fetchTransactions({ id_fondo: fund, id_tarjeta: card, tipo: type, fecha_inicio: fromDate, fecha_fin: toDate }));
        dispatch(fetchDashboard());
      }
    } catch (error) {
      dispatch(showToast({ message: error.message || 'No se pudo eliminar el movimiento.' }));
    }
  };

  const handleNewManual = () => {
    dispatch(
      openConfirmModal({
        tipo: 'gasto',
        datos_gasto: {
          comercio: '',
          total: 0,
          fecha: todayInBogota(),
          fondo_sugerido: 'personal',
        },
      })
    );
  };

  return (
    <div className="space-y-6">
      {/* Filters Bar */}
      <div className="bg-white  p-4 rounded-2xl border border-slate-200  space-y-3 transition-colors">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-bold text-sm">Historial de Transacciones</h2>
          <button
            onClick={handleNewManual}
            className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-emerald-500 text-white hover:bg-emerald-600 transition flex items-center space-x-1"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Nuevo Registro</span>
          </button>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-5 gap-2">
          <select
            aria-label="Filtrar por bolsillo"
            value={fund}
            onChange={(e) => setFund(e.target.value)}
            className="bg-slate-50  border border-slate-200  rounded-xl px-2.5 py-1.5 text-xs focus:outline-none"
          >
            <option value="">Todos los Fondos</option>
            {funds.map((f) => (
              <option key={f.id} value={f.id}>
                {f.nombre}
              </option>
            ))}
          </select>

          <select
            aria-label="Filtrar por tipo de movimiento"
            value={type}
            onChange={(e) => setType(e.target.value)}
            className="bg-slate-50  border border-slate-200  rounded-xl px-2.5 py-1.5 text-xs focus:outline-none"
          >
            <option value="">Tipo: Todos</option>
            <option value="gasto">💸 Gastos</option>
            <option value="pago_tarjeta">Pago de tarjeta</option>
            <option value="ingreso">📥 Ingresos</option>
          </select>

          <select aria-label="Filtrar por tarjeta" value={card} onChange={e => setCard(e.target.value)} className="bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5 text-xs"><option value="">Todas las tarjetas</option>{creditCards.map(c => <option key={c.id} value={c.id}>{c.nombre}</option>)}</select>
          <input
            type="date"
            aria-label="Desde la fecha"
            max={toDate || undefined}
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
            className="bg-slate-50  border border-slate-200  rounded-xl px-2.5 py-1.5 text-xs focus:outline-none"
          />

          <input
            type="date"
            aria-label="Hasta la fecha"
            min={fromDate || undefined}
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
            className="bg-slate-50  border border-slate-200  rounded-xl px-2.5 py-1.5 text-xs focus:outline-none"
          />
        </div>
      </div>

      {/* History List */}
      <div className="bg-white  rounded-2xl border border-slate-200  overflow-hidden shadow-sm transition-colors">
        {transactions.length === 0 ? (
          <p className="text-xs text-slate-600 py-12 text-center">
            No hay transacciones registradas con estos filtros.
          </p>
        ) : (
          <div className="divide-y divide-slate-100 ">
            {transactions.map((t) => {
              const isInc = t.tipo === 'ingreso';
              const isPayment = t.tipo === 'pago_tarjeta';
              const isCredit = t.medio_pago === 'tarjeta_credito';
              const cardName = creditCards.find(c => c.id === t.id_tarjeta)?.nombre || 'Tarjeta';
              const fLabel = isCredit ? cardName : funds.find((f) => f.id === (t.id_fondo || t.id_cuenta))?.nombre || 'Personal';
              const hasSplit = t.monto_terceros > 0;

              return (
                <div
                  key={t.id}
                  className="history-row p-4 hover:bg-slate-50  transition"
                >
                  <div className="history-info">
                    <div
                      className={`w-10 h-10 rounded-2xl ${
                        isInc ? 'bg-emerald-500/10 text-emerald-700' : 'bg-rose-500/10 text-rose-700'
                      } flex items-center justify-center text-sm font-bold flex-shrink-0`}
                    >
                      {isPayment ? <ArrowRightLeft size={18} /> : isCredit ? <CreditCard size={18} /> : isInc ? <ArrowDownLeft size={18} /> : <ArrowUpRight size={18} />}
                    </div>
                    <div>
                      <div className="history-description text-slate-900 ">{t.descripcion}</div>
                      {(isCredit || isPayment) && <p className="text-xs text-emerald-700 mt-1">{isPayment ? `Pago a ${cardName}` : `Compra con ${cardName}`}</p>}
                      <div className="text-[11px] text-slate-600 mt-0.5 flex items-center space-x-1.5 flex-wrap">
                        <span>{t.fecha?.substring(0, 10)}</span>
                        <span>•</span>
                        <span className="text-purple-700 font-semibold">{fLabel}</span>
                        <span>•</span>
                        <span className="text-slate-600 capitalize">{isPayment ? 'Pago de TC · no es gasto' : t.id_categoria || 'General'}</span>
                        {hasSplit && (
                          <span className="px-1.5 py-0.2 bg-purple-500/20 text-purple-700 rounded text-[11px]">
                            Dividido
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="history-actions text-right">
                    <div>
                      <div
                        className={`history-amount ${
                          isInc ? 'text-emerald-700' : 'text-slate-900 '
                        }`}
                      >
                        {isInc ? '+' : '-'}{formatCOP(t.monto)}
                      </div>
                      {hasSplit && (
                        <div className="text-[11px] text-slate-600">Mío: {formatCOP(t.monto_propio)}</div>
                      )}
                    </div>
                    <button
                      onClick={() => dispatch(openEditModal({ txId: t.id }))}
                      className="p-1.5 rounded-lg text-slate-600 hover:text-emerald-700 hover:bg-emerald-500/10 transition"
                      title="Editar transacción e ítems"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDelete(t.id)}
                      className="p-1.5 rounded-lg text-slate-600 hover:text-rose-700 hover:bg-rose-500/10 transition"
                      title="Eliminar"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
