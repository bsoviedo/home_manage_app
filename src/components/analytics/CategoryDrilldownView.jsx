import React, { useEffect, useState, useRef, useCallback } from 'react';
import { useDispatch } from 'react-redux';
import { ArrowLeft, Wallet, Receipt, Loader2, Pencil } from 'lucide-react';
import { api } from '../../services/api';
import { openEditModal } from '../../store/uiSlice';

export default function CategoryDrilldownView({
  categoryId,
  period,
  startDate,
  endDate,
  onBack,
  totalPeriodExpenses
}) {
  const dispatch = useDispatch();
  const [drillData, setDrillData] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [offset, setOffset] = useState(0);
  const scrollRef = useRef(null);
  const limit = 20;

  const fetchInitialData = useCallback(async () => {
    if (!categoryId) return;
    setLoading(true);
    setOffset(0);
    try {
      const params = {};
      if (startDate && endDate) {
        params.fecha_inicio = startDate;
        params.fecha_fin = endDate;
      } else {
        params.period = period || 'month';
      }
      params.offset = 0;
      params.limit = limit;

      const res = await api.getCategoryDrilldown(categoryId, params);
      setLoading(false);
      if (res.ok) {
        setDrillData(res);
        setTransactions(res.transacciones || []);
        setHasMore(res.has_more || false);
        setOffset(res.transacciones?.length || 0);
      }
    } catch {
      setLoading(false);
    }
  }, [categoryId, period, startDate, endDate]);

  useEffect(() => {
    fetchInitialData();
  }, [fetchInitialData]);

  const loadMoreTransactions = async () => {
    if (loadingMore || !hasMore) return;
    setLoadingMore(true);
    try {
      const params = {};
      if (startDate && endDate) {
        params.fecha_inicio = startDate;
        params.fecha_fin = endDate;
      } else {
        params.period = period || 'month';
      }
      params.offset = offset;
      params.limit = limit;

      const res = await api.getCategoryDrilldown(categoryId, params);
      setLoadingMore(false);
      if (res.ok) {
        const newTxs = res.transacciones || [];
        setTransactions((prev) => [...prev, ...newTxs]);
        setHasMore(res.has_more || false);
        setOffset((prev) => prev + newTxs.length);
      }
    } catch {
      setLoadingMore(false);
    }
  };

  const handleScroll = (e) => {
    const { scrollTop, scrollHeight, clientHeight } = e.currentTarget;
    if (scrollHeight - scrollTop - clientHeight < 60 && hasMore && !loadingMore) {
      loadMoreTransactions();
    }
  };

  const formatCOP = (val) => '$' + Number(val || 0).toLocaleString('es-CO') + ' COP';

  if (loading) {
    return (
      <div className="h-64 flex flex-col items-center justify-center space-y-2 text-slate-600">
        <Loader2 className="w-6 h-6 animate-spin text-emerald-700" />
        <span className="text-xs">Cargando desglose de categoría...</span>
      </div>
    );
  }

  if (!drillData) {
    return (
      <div className="text-center py-8 text-xs text-slate-600">
        No se pudo cargar el desglose.
        <button onClick={onBack} className="block mx-auto mt-2 text-emerald-700 underline">Volver</button>
      </div>
    );
  }

  const catTotal = drillData.total || 0;
  const percentage = totalPeriodExpenses > 0 ? ((catTotal / totalPeriodExpenses) * 100).toFixed(0) : 0;
  const fondosMap = drillData.por_fondo || {};
  const totalCount = drillData.total_transacciones || drillData.cantidad || 0;

  return (
    <div className="space-y-4 animate-in fade-in duration-200">
      {/* Header & Back button */}
      <div className="flex flex-wrap gap-3 items-center justify-between border-b border-slate-100  pb-3">
        <div className="flex items-center space-x-2.5">
          <button
            onClick={onBack}
            className="p-1.5 rounded-xl bg-slate-100  text-slate-600  hover:bg-emerald-500 hover:text-white transition"
            title="Volver a la vista general"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <h3 className="font-bold text-sm text-slate-900 flex flex-wrap items-center gap-2">
              <span>{drillData.categoria_nombre}</span>
              <span className="text-[11px] px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-700 font-bold">
                {percentage}% del total
              </span>
            </h3>
            <p className="text-[11px] text-slate-600">{totalCount} movimientos en el periodo</p>
          </div>
        </div>
        <div className="text-right">
          <div className="text-sm font-bold text-emerald-700 ">{formatCOP(catTotal)}</div>
          {drillData.total_terceros > 0 && (
            <div className="text-[11px] text-slate-600">
              Propio: {formatCOP(drillData.total_propio)}
            </div>
          )}
        </div>
      </div>

      {/* Funds Breakdown for this category */}
      <div>
        <h4 className="text-[11px] font-semibold text-slate-600 uppercase tracking-wider mb-2 flex items-center space-x-1.5">
          <Wallet className="w-3.5 h-3.5 text-purple-700" />
          <span>¿De qué fondos se pagó?</span>
        </h4>
        <div className="grid grid-cols-2 gap-2">
          {Object.keys(fondosMap).length === 0 ? (
            <p className="text-xs text-slate-600 col-span-2">Sin desglose de fondos registrado.</p>
          ) : (
            Object.entries(fondosMap).map(([fondoNom, monto]) => {
              const fundPct = catTotal > 0 ? ((monto / catTotal) * 100).toFixed(0) : 0;
              return (
                <div
                  key={fondoNom}
                  className="p-2.5 bg-slate-50  rounded-xl border border-slate-200  flex flex-col justify-between"
                >
                  <div className="flex items-center justify-between text-[11px] font-medium text-slate-600">
                    <span className="truncate mr-1">{fondoNom}</span>
                    <span className="font-bold text-purple-700">{fundPct}%</span>
                  </div>
                  <span className="text-xs font-bold text-slate-900  mt-1">{formatCOP(monto)}</span>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Transactions in this Category with Infinite Scroll */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <h4 className="text-[11px] font-semibold text-slate-600 uppercase tracking-wider flex items-center space-x-1.5">
            <Receipt className="w-3.5 h-3.5 text-emerald-700" />
            <span>Movimientos ({transactions.length} de {totalCount})</span>
          </h4>
          {hasMore && (
            <span className="text-[11px] text-emerald-700 font-medium">Scroll para cargar más</span>
          )}
        </div>

        <div
          ref={scrollRef}
          onScroll={handleScroll}
          className="max-h-60 overflow-y-auto space-y-1.5 pr-1"
        >
          {transactions.length === 0 ? (
            <p className="text-xs text-slate-600 py-4 text-center">No hay movimientos en este periodo.</p>
          ) : (
            transactions.map((t) => {
              const hasSplit = t.monto_terceros > 0;
              return (
                <div
                  key={t.id}
                  className="p-2.5 bg-slate-50  rounded-xl border border-slate-200  flex items-center justify-between text-xs hover:border-slate-300  transition"
                >
                  <div className="truncate mr-2 flex-1">
                    <div className="font-semibold text-slate-900  truncate">{t.descripcion}</div>
                    <div className="text-[11px] text-slate-600 mt-0.5 flex items-center space-x-1.5">
                      <span>{t.fecha?.substring(0, 10)}</span>
                      {hasSplit && (
                        <span className="px-1.5 py-0.2 bg-purple-500/20 text-purple-700 rounded text-[11px]">
                          Dividido
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center space-x-2 flex-shrink-0">
                    <div className="text-right">
                      <div className="font-bold text-rose-700 ">
                        -{formatCOP(t.monto)}
                      </div>
                      {hasSplit && (
                        <div className="text-[11px] text-slate-600">
                          Mío: {formatCOP(t.monto_propio)}
                        </div>
                      )}
                    </div>
                    <button
                      onClick={() => dispatch(openEditModal({ txId: t.id }))}
                      className="p-1 rounded-lg text-slate-600 hover:text-emerald-700 hover:bg-emerald-500/10 transition"
                      title="Editar transacción"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })
          )}

          {loadingMore && (
            <div className="py-2 flex items-center justify-center space-x-2 text-xs text-slate-600">
              <Loader2 className="w-4 h-4 animate-spin text-emerald-700" />
              <span>Cargando más movimientos...</span>
            </div>
          )}

          {hasMore && !loadingMore && (
            <button
              onClick={loadMoreTransactions}
              className="w-full py-1.5 mt-1 text-[11px] font-semibold text-emerald-700 hover:bg-emerald-500/10 rounded-xl border border-emerald-500/20 transition text-center"
            >
              + Cargar más transacciones
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
