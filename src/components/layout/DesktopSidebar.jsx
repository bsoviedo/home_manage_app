import { useState } from 'react';
import { NavLink } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { LayoutDashboard, Calendar, ChartNoAxesCombined, ShoppingBasket, Receipt, Lock, Download, PanelLeftClose, PanelLeftOpen, Wallet, House, CreditCard } from 'lucide-react';
import { logout } from '../../store/authSlice';
import { openFundsModal } from '../../store/uiSlice';
import { usePwaInstall } from '../../hooks/usePwaInstall';
export default function DesktopSidebar() {
  const dispatch = useDispatch();
  const { isInstallable, triggerInstall } = usePwaInstall();
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem('sidebar_collapsed') === 'true');
  const nav = [['/', 'Resumen', LayoutDashboard], ['/calendar', 'Calendario', Calendar], ['/analytics', 'Análisis', ChartNoAxesCombined], ['/pantry', 'Despensa', ShoppingBasket], ['/history', 'Movimientos', Receipt], ['/cards', 'Tarjetas', CreditCard]];
  return <aside className={'sidebar ' + (collapsed ? 'sidebar-collapsed' : '')}>
    <div className="sidebar-brand"><div className="brand-mark"><House size={23} /></div>{!collapsed && <span>Finanzas<span className="brand-secondary">& despensa</span></span>}</div>
    <button className="sidebar-collapse" onClick={() => setCollapsed(value => { localStorage.setItem('sidebar_collapsed', String(!value)); return !value; })} aria-label={collapsed ? 'Expandir menú' : 'Contraer menú'}>{collapsed ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}{!collapsed && <span>Contraer menú</span>}</button>
    <nav aria-label="Navegación principal" className="sidebar-nav">{nav.map(([to, label, Icon]) => <NavLink key={to} to={to} end={to === '/'} title={label} aria-label={label} className={({ isActive }) => 'sidebar-link ' + (isActive ? 'is-active' : '')}><Icon size={20} />{!collapsed && <span>{label}</span>}</NavLink>)}</nav>
    <div className="sidebar-footer"><button className="sidebar-link" onClick={() => dispatch(openFundsModal({ activeTab: 'recharge' }))} aria-label="Gestionar bolsillos" title="Gestionar bolsillos"><Wallet size={20} />{!collapsed && <span>Gestionar bolsillos</span>}</button>
    {isInstallable && <button className="sidebar-link" onClick={triggerInstall} aria-label="Instalar aplicación"><Download size={20} />{!collapsed && <span>Instalar aplicación</span>}</button>}
    <button className="sidebar-link" onClick={() => dispatch(logout())} aria-label="Bloquear aplicación" title="Bloquear aplicación"><Lock size={20} />{!collapsed && <span>Bloquear aplicación</span>}</button></div>
  </aside>;
}
