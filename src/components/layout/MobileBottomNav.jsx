import { NavLink } from 'react-router-dom';
import { LayoutDashboard, Calendar, ChartNoAxesCombined, ShoppingBasket, Receipt } from 'lucide-react';
export default function MobileBottomNav() {
  const nav = [['/', 'Inicio', LayoutDashboard], ['/calendar', 'Calendario', Calendar], ['/analytics', 'Análisis', ChartNoAxesCombined], ['/pantry', 'Despensa', ShoppingBasket], ['/history', 'Movimientos', Receipt]];
  return <nav aria-label="Navegación principal" className="mobile-nav">{nav.map(([to, label, Icon]) => <NavLink key={to} to={to} end={to === '/'} className={({ isActive }) => isActive ? 'is-active' : ''}><Icon size={21} /><span>{label}</span></NavLink>)}</nav>;
}
