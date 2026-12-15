import { useDispatch } from 'react-redux';
import { Link, useLocation } from 'react-router-dom';
import { Lock, Download, Wallet, CreditCard } from 'lucide-react';
import { logout } from '../../store/authSlice';
import { openFundsModal } from '../../store/uiSlice';
import { usePwaInstall } from '../../hooks/usePwaInstall';
const pages = {
  '/': ['Tu resumen', 'Tus finanzas y tu despensa, en un solo lugar.'],
  '/calendar': ['Calendario', 'Organiza tus pagos y anticipa lo que viene.'],
  '/analytics': ['Análisis de gastos', 'Entiende en qué se va tu dinero.'],
  '/pantry': ['Tu despensa', 'Usa primero lo que compraste antes.'],
  '/cards': ['Tarjetas de crédito', 'Tus compras, tu deuda y tus pagos, por separado.'],
  '/history': ['Movimientos', 'Consulta, filtra y corrige tus registros.'],
};
export default function Header() {
  const dispatch = useDispatch();
  const { pathname } = useLocation();
  const { isInstallable, triggerInstall } = usePwaInstall();
  const [title, description] = pages[pathname] || pages['/'];
  return <header className="page-header"><div className="min-w-0"><h1>{title}</h1><p>{description}</p></div><div className="header-actions">
    {isInstallable && <button className="icon-button" onClick={triggerInstall} aria-label="Instalar aplicación" title="Instalar aplicación"><Download size={19} /></button>}
    <Link className="icon-button" to="/cards" aria-label="Ver tarjetas de crédito" title="Tarjetas de crédito"><CreditCard size={19} /><span className="hidden lg:inline">Tarjetas</span></Link>
    <button className="icon-button" onClick={() => dispatch(openFundsModal({ activeTab: 'recharge' }))} aria-label="Gestionar bolsillos" title="Gestionar bolsillos"><Wallet size={19} /><span className="hidden sm:inline">Bolsillos</span></button>
    <button className="icon-button mobile-lock" onClick={() => dispatch(logout())} aria-label="Bloquear aplicación" title="Bloquear aplicación"><Lock size={19} /></button>
  </div></header>;
}
