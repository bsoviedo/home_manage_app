import React, { useState, useRef, useEffect } from 'react';
import { useDispatch } from 'react-redux';
import { Mic, Camera, Send } from 'lucide-react';
import { api } from '../../services/api';
import { openConfirmModal, openScanModal, closeScanModal, showToast } from '../../store/uiSlice';
import { fetchDashboard } from '../../store/financeSlice';
import { fetchPantry } from '../../store/pantrySlice';

export default function QuickInputBar() {
  const [text, setText] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [loading, setLoading] = useState(false);
  const recognitionRef = useRef(null);
  useEffect(() => () => recognitionRef.current?.abort(), []);
  const fileInputRef = useRef(null);
  const dispatch = useDispatch();

  const handleVoice = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      dispatch(showToast({ message: 'Tu navegador no soporta dictado por voz directo.', icon: '⚠️' }));
      return;
    }

    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      return;
    }

    const recognition = new SpeechRecognition();
    recognitionRef.current = recognition;
    recognition.lang = 'es-CO';
    recognition.interimResults = false;
    setIsListening(true);

    recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      setText(transcript);
      setIsListening(false);
      submitText(transcript);
    };

    recognition.onerror = () => setIsListening(false);
    recognition.onend = () => setIsListening(false);
    recognition.start();
  };

  const submitText = async (inputText) => {
    const q = (inputText || text).trim();
    if (!q || loading) return;

    setLoading(true);
    try {
      const res = await api.processText(q);
      setLoading(false);

      if (!res.ok) {
        dispatch(showToast({ message: res.message || 'Error procesando texto', icon: '❌' }));
        return;
      }

      setText('');
      if (res.tipo === 'gasto' || res.tipo === 'ingreso' || res.tipo === 'pago_tarjeta') {
        dispatch(openConfirmModal(res));
      } else if (res.tipo === 'inventario_update') {
        dispatch(showToast({ message: res.message, icon: '🥫' }));
        dispatch(fetchDashboard());
        dispatch(fetchPantry('activo'));
      } else {
        dispatch(showToast({ message: res.message || 'Entendido', icon: '💡' }));
      }
    } catch {
      setLoading(false);
      dispatch(showToast({ message: 'Error conectando con el servidor', icon: '❌' }));
    }
  };

  const handleCameraChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/') || file.size > 10 * 1024 * 1024) {
      dispatch(showToast({ message: 'Elige una imagen de hasta 10 MB.' }));
      e.target.value = '';
      return;
    }
    const preview = URL.createObjectURL(file);
    dispatch(openScanModal(preview));

    try {
      const res = await api.scanReceipt(file);
      dispatch(closeScanModal());
      if (res.ok && res.datos_gasto) {
        dispatch(openConfirmModal({ tipo: 'gasto', datos_gasto: res.datos_gasto }));
      } else {
        dispatch(showToast({ message: res?.message || 'No se pudo leer la factura con claridad.', icon: '⚠️' }));
      }
    } catch {
      dispatch(closeScanModal());
      dispatch(showToast({ message: 'Error analizando recibo.', icon: '❌' }));
    } finally {
      URL.revokeObjectURL(preview);
      if (e.target) e.target.value = '';
    }
  };

  return (
    <section className="quick-entry">
      <div className="quick-entry-heading"><div><h2>Registra un movimiento</h2><p>Escribe el gasto, dicta o escanea tu recibo.</p></div></div>
      <div className="quick-entry-form">
        <button
          aria-label={isListening ? "Detener dictado" : "Dictar movimiento"}
          aria-pressed={isListening}
          disabled={loading}
          onClick={handleVoice}
          className={`p-3 rounded-xl transition flex-shrink-0 ${
            isListening
              ? 'bg-red-500 text-white animate-pulse'
              : 'bg-emerald-50  text-emerald-600  hover:bg-emerald-100 '
          }`}
          title="Dictar por voz"
        >
          <Mic className="w-5 h-5" />
        </button>

        <input
          aria-label="Describe tu gasto o ingreso"
          type="text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && submitText()}
          placeholder="Ejemplo: 'Almuerzo 18k' o 'Sueldo 4.5m'..."
          className="min-w-0 flex-1 bg-slate-50  border border-slate-200  rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-emerald-500 transition placeholder:text-slate-600"
        />

        <button
          aria-label="Escanear recibo"
          disabled={loading}
          onClick={() => fileInputRef.current.click()}
          className="p-3 rounded-xl bg-purple-50  text-purple-600  hover:bg-purple-100  transition flex-shrink-0"
          title="Escanear Factura"
        >
          <Camera className="w-5 h-5" />
        </button>
        <input
          type="file"
          ref={fileInputRef}
          accept="image/*"
          capture="environment"
          className="hidden"
          onChange={handleCameraChange}
        />

        <button
          onClick={() => submitText()}
          aria-label="Registrar movimiento"
          disabled={loading || !text.trim()}
          className="submit-entry px-4 py-2.5 rounded-xl bg-emerald-500 text-white font-medium text-sm hover:bg-emerald-600 active:scale-95 transition flex-shrink-0 shadow-md shadow-emerald-500/20"
        >
          {loading ? (
            <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
          ) : (
            <>
              <Send className="w-4 h-4" /><span>Registrar</span>
            </>
          )}
        </button>
      </div>

      {isListening && (
        <div className="flex items-center space-x-2 text-xs text-emerald-700 mt-2 px-1 animate-pulse font-medium">
          <span className="w-2 h-2 rounded-full bg-emerald-400" />
          <span>Escuchando... Di tu gasto o ingreso claramente.</span>
        </div>
      )}
    </section>
  );
}
