export function todayInBogota() {
  const parts = new Intl.DateTimeFormat('en-CA', {timeZone:'America/Bogota', year:'numeric', month:'2-digit', day:'2-digit'}).formatToParts(new Date());
  const value = type => parts.find(p => p.type === type).value;
  return value('year') + '-' + value('month') + '-' + value('day');
}
export function validateTransaction({ concept, total, date, items = [], split = false, own = 0, third = 0 }) {
  if (!concept.trim()) return 'Escribe un concepto para el movimiento.';
  if (!Number.isFinite(total) || total <= 0) return 'El monto debe ser mayor a cero.';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(date)) || new Date(date).toISOString().slice(0,10) !== date) return 'Selecciona una fecha válida.';
  if (items.some(item => !Number.isFinite(item.precio) || item.precio < 0)) return 'Los precios de los productos no pueden ser negativos.';
  if (split && (!Number.isFinite(own) || !Number.isFinite(third) || own < 0 || third < 0 || Math.abs(own + third - total) > .01)) return 'Tu parte y el aporte de terceros deben sumar el total.';
  return '';
}
