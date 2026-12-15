import { lazy, Suspense } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import DashboardPage from './DashboardPage';
const CreditCardsPage = lazy(() => import('./CreditCardsPage'));
const AnalyticsPage = lazy(() => import('./AnalyticsPage'));
const CalendarPage = lazy(() => import('./CalendarPage'));
const PantryPage = lazy(() => import('./PantryPage'));
const HistoryPage = lazy(() => import('./HistoryPage'));
export default function AppRoutes() {
  return <Suspense fallback={<div role="status" className="loading-notice">Cargando sección…</div>}><Routes>
    <Route path="/" element={<DashboardPage />} />
    <Route path="/cards" element={<CreditCardsPage />} />
    <Route path="/calendar" element={<CalendarPage />} />
    <Route path="/analytics" element={<AnalyticsPage />} />
    <Route path="/pantry" element={<PantryPage />} />
    <Route path="/history" element={<HistoryPage />} />
    <Route path="*" element={<Navigate to="/" replace />} />
  </Routes></Suspense>;
}
