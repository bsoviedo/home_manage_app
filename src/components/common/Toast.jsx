import { useEffect } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { Info, X } from 'lucide-react';
import { hideToast } from '../../store/uiSlice';
export default function Toast() {
  const dispatch = useDispatch();
  const { show, message } = useSelector(state => state.ui.toast);
  useEffect(() => { if (!show) return; const timer = setTimeout(() => dispatch(hideToast()), 5500); return () => clearTimeout(timer); }, [show, message, dispatch]);
  if (!show) return null;
  return <div className="toast" role="status" aria-live="polite"><Info size={19} className="shrink-0" /><span>{message}</span><button onClick={() => dispatch(hideToast())} aria-label="Cerrar notificación"><X size={18} /></button></div>;
}
