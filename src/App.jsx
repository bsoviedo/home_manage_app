import React, { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import DesktopSidebar from './components/layout/DesktopSidebar';
import MobileBottomNav from './components/layout/MobileBottomNav';
import Header from './components/layout/Header';
import PinLockModal from './components/auth/PinLockModal';
import ConfirmTransactionModal from './components/modals/ConfirmTransactionModal';
import EditTransactionModal from './components/modals/EditTransactionModal';
import ScanReceiptModal from './components/modals/ScanReceiptModal';
import Toast from './components/common/Toast';
import AppRoutes from './routes/AppRoutes';
import ManageFundsModal from './components/modals/ManageFundsModal';
import { logout } from './store/authSlice';
import { useLocation } from 'react-router-dom';
import { fetchInitialFinanceData, fetchAnalytics, fetchTransactions } from './store/financeSlice';

export default function App() {
  const dispatch = useDispatch();
  const { pathname } = useLocation();
  const { loading, error, transactionParams, analyticsParams } = useSelector(state => state.finance);
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  useEffect(() => { const expire = () => dispatch(logout()); window.addEventListener('auth-expired', expire); return () => window.removeEventListener('auth-expired', expire); }, [dispatch]);
  const { isAuthenticated } = useSelector((state) => state.auth);

  useEffect(() => {
    if (isAuthenticated) {
      dispatch(fetchInitialFinanceData());
    }
  }, [isAuthenticated, dispatch]);

  if (!isAuthenticated) {
    return <PinLockModal />;
  }

  return (
    <div className="app-shell">
      <a className="skip-link" href="#" onClick={event => { event.preventDefault(); document.getElementById('main-content')?.focus(); }}>Ir al contenido</a>
      <div className="app-layout">
        <DesktopSidebar />

        <main id="main-content" tabIndex={-1} className="app-main">
          <Header />
          {loading && <div role="status" className="loading-notice">Cargando tus datos…</div>}
          {error && <div role="alert" className="error-notice"><span>{error}</span><button onClick={() => dispatch(pathname === '/history' ? fetchTransactions(transactionParams) : pathname === '/analytics' ? fetchAnalytics(analyticsParams) : fetchInitialFinanceData())}>Reintentar</button></div>}
          <AppRoutes />
        </main>

        <MobileBottomNav />
      </div>

      <ManageFundsModal />
      <ConfirmTransactionModal />
      <EditTransactionModal />
      <ScanReceiptModal />
      <Toast />
    </div>
  );
}
