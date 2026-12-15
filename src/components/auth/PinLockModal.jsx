import { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { LockKeyhole, Delete, House } from 'lucide-react';
import { verifyPin, clearError } from '../../store/authSlice';
export default function PinLockModal() {
  const [pin, setPin] = useState('');
  const dispatch = useDispatch();
  const { error, loading } = useSelector(state => state.auth);
  const updatePin = async value => {
    if (loading) return;
    const next = value.replace(/\D/g, '').slice(0, 4);
    dispatch(clearError());
    setPin(next);
    if (next.length === 4) {
      try { await dispatch(verifyPin(next)).unwrap(); } catch { setPin(''); }
    }
  };
  return <main className="auth-page"><section className="auth-panel" aria-labelledby="access-title"><div className="auth-brand"><House size={22} /><span>Finanzas & despensa</span></div><div className="auth-lock"><LockKeyhole size={28} /></div><h1 id="access-title">Tu hogar, en orden.</h1><p>Ingresa tu PIN para consultar tus finanzas y tu despensa.</p>
    <label htmlFor="access-pin" className="sr-only">PIN de cuatro dígitos</label><input id="access-pin" className="pin-input" type="password" inputMode="numeric" autoComplete="off" maxLength={4} value={pin} onChange={e => updatePin(e.target.value)} disabled={loading} aria-describedby="pin-status" autoFocus />
    <div className="pin-keypad">{['1','2','3','4','5','6','7','8','9'].map(n => <button key={n} disabled={loading} onClick={() => updatePin(pin + n)}>{n}</button>)}<button disabled={loading} onClick={() => updatePin('')} aria-label="Borrar PIN">Borrar</button><button disabled={loading} onClick={() => updatePin(pin + '0')}>0</button><button disabled={loading} onClick={() => updatePin(pin.slice(0,-1))} aria-label="Borrar último dígito"><Delete size={22} /></button></div>
    <p id="pin-status" role="status" className={error ? 'auth-error' : ''}>{loading ? 'Verificando acceso…' : error || 'Acceso privado con PIN de 4 dígitos'}</p>
  </section></main>;
}
