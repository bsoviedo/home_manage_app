import { useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { CreditCard, Plus, Pencil, ArrowUpRight, Wallet } from 'lucide-react';
import { api } from '../services/api';
import { fetchInitialFinanceData } from '../store/financeSlice';
import { openConfirmModal, showToast } from '../store/uiSlice';
import { todayInBogota } from '../utils/transactions';

const emptyCard = () => ({ nombre: '', deuda_inicial: '', fecha_saldo_inicial: todayInBogota(), cupo: '', activa: true });
const cop = value => '$ ' + Number(value || 0).toLocaleString('es-CO');

export default function CreditCardsPage() {
  const dispatch = useDispatch();
  const { creditCards: cards } = useSelector(state => state.finance);
  const [form, setForm] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const formRef = useRef(null);
  const totalDebt = cards.reduce((total, card) => total + Number(card.deuda_actual || 0), 0);
  const setField = (field, value) => setForm(previous => ({ ...previous, [field]: value }));
  const openForm = card => {
    setEditingId(card?.id || null);
    setForm(card ? { nombre: card.nombre, deuda_inicial: card.deuda_inicial, fecha_saldo_inicial: card.fecha_saldo_inicial, cupo: card.cupo ?? '', activa: card.activa } : emptyCard());
    setError('');
  };
  const save = async event => {
    event.preventDefault();
    if (saving) return;
    setSaving(true); setError('');
    try {
      const payload = { ...form, deuda_inicial: Number(form.deuda_inicial || 0), cupo: form.cupo === '' ? null : Number(form.cupo) };
      if (editingId) await api.updateCreditCard(editingId, payload);
      else await api.createCreditCard(payload);
      await dispatch(fetchInitialFinanceData());
      setForm(null); setEditingId(null);
      dispatch(showToast({ message: editingId ? 'Tarjeta actualizada' : 'Tarjeta registrada' }));
    } catch (err) { setError(err.message || 'No se pudo guardar la tarjeta. Intenta de nuevo.'); }
    finally { setSaving(false); }
  };
  const registerPurchase = card => dispatch(openConfirmModal({ tipo: 'gasto', datos_gasto: { comercio: '', total: 0, fecha: todayInBogota(), medio_pago: 'tarjeta_credito', id_tarjeta: card.id } }));
  const registerPayment = card => dispatch(openConfirmModal({ tipo: 'pago_tarjeta', datos_pago_tarjeta: { concepto: 'Pago de ' + card.nombre, monto: 0, fecha: todayInBogota(), id_tarjeta: card.id, fondo_sugerido: 'personal' } }));

  return <div className="space-y-6">
    <section className="credit-intro"><div><CreditCard size={24} /><h2>Tu deuda en tarjetas</h2><strong>{cop(totalDebt)} <small>COP</small></strong><p>Las compras aumentan la deuda. Los pagos la reducen sin duplicar tus gastos.</p></div><button className="primary-button" onClick={() => openForm(null)}><Plus size={18} />Agregar tarjeta</button></section>
    {form && <section ref={formRef} className="credit-form-panel" aria-labelledby="card-form-title">
      <h2 id="card-form-title">{editingId ? 'Editar tarjeta' : 'Registrar tarjeta'}</h2>
      <p>El saldo inicial es la deuda existente antes de los movimientos de la fecha elegida. No vuelvas a registrar las compras que ya estén incluidas en ese saldo.</p>
      <form onSubmit={save} className="space-y-4">
        <label className="field-label">Nombre de la tarjeta<input autoFocus value={form.nombre} onChange={e => setField('nombre', e.target.value)} maxLength={80} placeholder="Ej. Visa del banco" required /></label>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="field-label">Deuda inicial (COP)<input type="number" min="0" step="0.01" value={form.deuda_inicial} onChange={e => setField('deuda_inicial', e.target.value)} placeholder="0 si empiezas sin deuda" required /></label>
          <label className="field-label">Fecha del saldo inicial<input type="date" value={form.fecha_saldo_inicial} onChange={e => setField('fecha_saldo_inicial', e.target.value)} required /></label>
        </div>
        <label className="field-label">Cupo total (opcional, COP)<input type="number" min="0.01" step="0.01" value={form.cupo} onChange={e => setField('cupo', e.target.value)} placeholder="Cupo aprobado por el banco" /></label>
        {editingId && <label className="flex items-center gap-3 text-sm"><input type="checkbox" checked={form.activa} onChange={e => setField('activa', e.target.checked)} />Disponible para nuevas compras</label>}
        {editingId && <p className="accounting-note">Modificar el saldo o su fecha recalcula la deuda. Archivar una tarjeta conserva el historial y permite pagar su saldo pendiente.</p>}
        {error && <p role="alert" className="error-notice">{error}</p>}
        <div className="flex gap-3"><button type="submit" className="primary-button" disabled={saving}>{saving ? 'Guardando…' : 'Guardar tarjeta'}</button><button type="button" className="secondary-button" disabled={saving} onClick={() => setForm(null)}>Cancelar</button></div>
      </form>
    </section>}
    {!cards.length && !form ? <section className="credit-empty"><CreditCard size={32} /><h2>Separa tus compras de tus pagos</h2><p>Agrega tu primera tarjeta y su deuda inicial. Luego podrás registrar compras y pagarla desde tus bolsillos.</p><button className="primary-button" onClick={() => openForm(null)}>Registrar primera tarjeta</button></section> : <div className="credit-list">{cards.map(card => <article key={card.id} className="credit-account">
      <div className="credit-account-header"><div className="flex items-center gap-3"><CreditCard size={22} /><h2>{card.nombre}</h2>{!card.activa && <span className="credit-badge">Archivada</span>}</div><button className="icon-button" aria-label={'Editar ' + card.nombre} onClick={() => openForm(card)}><Pencil size={17} /></button></div>
      <dl className="credit-balances"><div><dt>Deuda pendiente</dt><dd>{cop(card.deuda_actual)}</dd></div>{card.cupo !== null && <div><dt>Cupo disponible</dt><dd>{cop(card.cupo_disponible)}</dd></div>}</dl>
      <p className="text-xs text-slate-600">Saldo inicial: {cop(card.deuda_inicial)} · {card.fecha_saldo_inicial}</p>
      <div className="credit-account-actions"><button className="primary-button" disabled={Number(card.deuda_actual) <= 0} onClick={() => registerPayment(card)}><Wallet size={17} />Pagar tarjeta</button><button className="secondary-button" disabled={!card.activa} onClick={() => registerPurchase(card)}><ArrowUpRight size={17} />Registrar compra</button></div>
    </article>)}</div>}
    <p className="text-sm text-slate-600">Esta versión registra la compra completa al realizarla. No calcula automáticamente cuotas, intereses ni el pago mínimo del extracto.</p>
  </div>;
}
