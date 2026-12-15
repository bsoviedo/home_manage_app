import { ArrowDownLeft, ArrowUpRight, CreditCard, Wallet } from 'lucide-react';
export default function KpiGrid({ resumen }) {
  const r = resumen || {};
  const metrics = [['Gastos del mes', r.total_gastos_bruto, 'Incluye compras con TC', ArrowUpRight, 'expense'], ['Dinero en bolsillos', r.saldo_total_bolsillos, 'Saldo real de tus fondos', Wallet, 'income'], ['Deuda de tarjetas', r.deuda_total_tc, 'Pendiente por pagar', CreditCard, 'neutral'], ['Tras cubrir tarjetas', r.disponible_tras_tc, 'Bolsillos menos deuda de TC', ArrowDownLeft, 'balance']];
  return <section aria-label="Resumen financiero del mes" className="metrics-grid">{metrics.map(([label, value, help, Icon, kind]) => <div key={kind} className={'metric metric-' + kind}><div className="metric-label"><span>{label}</span><Icon size={18} /></div><div className="metric-value">$ {Number(value || 0).toLocaleString('es-CO')}<span>COP</span></div><p>{help}</p></div>)}</section>;
}
