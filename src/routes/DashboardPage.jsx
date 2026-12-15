import SpoiledFoodIcon from '../components/common/SpoiledFoodIcon';
import React from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { Link } from 'react-router-dom';
import { Check, ArrowDownLeft, ArrowUpRight, ShoppingBasket, CreditCard, ArrowRightLeft } from 'lucide-react';
import { Link as CardLink } from 'react-router-dom';
import KpiGrid from '../components/dashboard/KpiGrid';
import QuickInputBar from '../components/dashboard/QuickInputBar';
import FundsPills from '../components/dashboard/FundsPills';
import { updatePantryItem } from '../store/pantrySlice';
import { showToast } from '../store/uiSlice';

export default function DashboardPage() {
  const dispatch = useDispatch();
  const { dashboard, funds, creditCards } = useSelector((state) => state.finance);
  const formatCOP = (val) => '$' + Number(val || 0).toLocaleString('es-CO');

  const handlePantryAction = async (id, estado) => {
    try { await dispatch(updatePantryItem({ id, estado })).unwrap(); dispatch(showToast({ message: `Producto marcado como ${estado === 'consumido' && (dashboard?.despensa_activa?.find(item => item.id === id)?.categoria_producto || 'alimentos') !== 'alimentos' ? 'usado o acabado' : estado}` })); }
    catch { dispatch(showToast({ message: 'No se pudo actualizar el producto. Intenta de nuevo.' })); }
  };

  return (
    <div className="space-y-6">
      <QuickInputBar />

      <KpiGrid resumen={dashboard?.resumen} />
      <div className="cashflow-summary"><span>Ingresos del mes: <strong>{formatCOP(dashboard?.resumen?.total_ingresos)}</strong></span><span>Salidas de dinero: <strong>{formatCOP(dashboard?.resumen?.total_salidas_dinero)}</strong></span><span>Pagos de TC: <strong>{formatCOP(dashboard?.resumen?.total_pagos_tc)}</strong></span><CardLink className="text-emerald-700 font-semibold" to="/cards">Ver mis tarjetas</CardLink></div>

      <FundsPills funds={funds} resumen={dashboard?.resumen} />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Transactions */}
        <div className="bg-white  rounded-2xl p-4 md:p-5 border border-slate-200  shadow-sm transition-colors">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-bold text-sm">Últimos movimientos</h2>
            <Link to="/history" className="text-xs text-emerald-700 hover:underline font-medium">
              Ver todos
            </Link>
          </div>
          <div className="space-y-2.5">
            {(!dashboard?.transacciones_recientes || dashboard.transacciones_recientes.length === 0) ? (
              <p className="text-xs text-slate-600 py-4 text-center">No hay movimientos registrados.</p>
            ) : (
              dashboard.transacciones_recientes.map((t) => {
                const isInc = t.tipo === 'ingreso';
                const isPayment = t.tipo === 'pago_tarjeta';
                const isCredit = t.medio_pago === 'tarjeta_credito';
                const fLabel = isCredit ? (creditCards.find(card => card.id === t.id_tarjeta)?.nombre || 'Tarjeta de crédito') : funds.find((f) => f.id === (t.id_fondo || t.id_cuenta))?.nombre || 'Personal';
                return (
                  <div
                    key={t.id}
                    className="flex items-center justify-between gap-3 py-2 border-b border-slate-100  last:border-0"
                  >
                    <div className="min-w-0 flex items-center space-x-3">
                      <div
                        className={`w-8 h-8 rounded-xl ${
                          isInc ? 'bg-emerald-500/10 text-emerald-700' : 'bg-rose-500/10 text-rose-700'
                        } flex items-center justify-center text-xs font-bold`}
                      >
                        {isPayment ? <ArrowRightLeft size={18} /> : isCredit ? <CreditCard size={18} /> : isInc ? <ArrowDownLeft size={18} /> : <ArrowUpRight size={18} />}
                      </div>
                      <div>
                        <div className="text-sm font-semibold break-words">{t.descripcion}</div>
                        <div className="text-[11px] text-slate-600">
                          {t.fecha?.substring(0, 10)} · {fLabel} · {isPayment ? 'Pago de tarjeta' : isCredit ? 'Compra con TC' : isInc ? 'Ingreso' : 'Gasto'}
                        </div>
                      </div>
                    </div>
                    <div
                      className={`text-xs font-bold ${
                        isInc ? 'text-emerald-700 ' : 'text-slate-900 '
                      }`}
                    >
                      {isInc ? '+' : '-'}{formatCOP(t.monto)}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Active Pantry Preview */}
        <div className="bg-white  rounded-2xl p-4 md:p-5 border border-slate-200  shadow-sm transition-colors">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center space-x-2">
              <h2 className="font-bold text-sm">Para usar primero</h2>
              <span className="px-2 py-0.5 text-[11px] bg-emerald-500/10 text-emerald-700 rounded-full font-bold">
                {dashboard?.despensa_activa?.length || 0}
              </span>
            </div>
            <Link to="/pantry" className="text-xs text-emerald-700 hover:underline font-medium">
              Ver despensa
            </Link>
          </div>
          <div className="space-y-2.5">
            {(!dashboard?.despensa_activa || dashboard.despensa_activa.length === 0) ? (
              <p className="text-xs text-slate-600 py-4 text-center">No tienes alimentos activos en despensa.</p>
            ) : (
              dashboard.despensa_activa.slice(0, 4).map((it) => (
                <div
                  key={it.id}
                  className="flex items-center justify-between py-2 border-b border-slate-100  last:border-0"
                >
                  <div className="flex items-center space-x-2.5">
                    <ShoppingBasket size={18} className="text-emerald-700" />
                    <div>
                      <div className="text-xs font-bold">{it.nombre_producto}</div>
                      <div className="text-[11px] text-slate-600">Ingreso: {it.created_at?.substring(0, 10)}</div>
                    </div>
                  </div>
                  <div className="flex items-center space-x-1.5">
                    <button
                      onClick={() => handlePantryAction(it.id, 'consumido')}
                      className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-600  hover:bg-emerald-500/20 active:scale-95 transition"
                      title={(it.categoria_producto || 'alimentos') === 'alimentos' ? 'Consumido' : 'Se usó o se acabó'}
                      aria-label={(it.categoria_producto || 'alimentos') === 'alimentos' ? `Marcar ${it.nombre_producto} como consumido` : `Marcar ${it.nombre_producto}: se usó o se acabó`}
                    >
                      <Check className="w-3.5 h-3.5" />
                    </button>
                    {(it.categoria_producto || 'alimentos') === 'alimentos' && <button
                      onClick={() => handlePantryAction(it.id, 'dañado')}
                      className="p-1.5 rounded-lg bg-rose-500/10 text-rose-700  hover:bg-rose-500/20 active:scale-95 transition"
                      title="Dañado"
                    >
                      <SpoiledFoodIcon className="w-3.5 h-3.5" />
                    </button>}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
