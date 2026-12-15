import { CreditCard, Wallet } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function PaymentFields({ method, onMethodChange, cardId, onCardChange, fundId, onFundChange, cards = [], funds = [], income = false, settlement = false, onManageCards }) {
  const eligible = cards.filter(card => card.activa || settlement || card.id === cardId);
  return <fieldset className="payment-fields">
    <legend>{settlement ? 'Pagar deuda de tarjeta' : income ? 'Dónde recibiste el dinero' : 'Cómo pagaste'}</legend>
    {!income && !settlement && <div className="payment-methods">
      <button type="button" aria-pressed={method === 'bolsillo'} onClick={() => onMethodChange('bolsillo')}><Wallet size={18} />Desde un bolsillo</button>
      <button type="button" aria-pressed={method === 'tarjeta_credito'} onClick={() => onMethodChange('tarjeta_credito')}><CreditCard size={18} />Tarjeta de crédito</button>
    </div>}
    {(method === 'tarjeta_credito' || settlement) && <label className="field-label">{settlement ? 'Tarjeta que vas a pagar' : 'Tarjeta utilizada'}
      <select aria-label={settlement ? 'Tarjeta que vas a pagar' : 'Tarjeta utilizada'} value={cardId} onChange={event => onCardChange(event.target.value)} required>
        <option value="">Selecciona una tarjeta</option>
        {eligible.map(card => <option key={card.id} value={card.id}>{card.nombre} · deuda $ {Number(card.deuda_actual || 0).toLocaleString('es-CO')}</option>)}
      </select>
      {!eligible.length && <span>Aún no tienes tarjetas. <Link to="/cards" onClick={onManageCards}>Regístrala en Tarjetas.</Link></span>}
    </label>}
    {(method === 'bolsillo' || income || settlement) && <label className="field-label">{settlement ? 'Bolsillo desde el que pagas' : income ? 'Bolsillo de destino' : 'Bolsillo de origen'}
      <select aria-label={settlement ? 'Bolsillo desde el que pagas' : income ? 'Bolsillo de destino' : 'Bolsillo de origen'} value={fundId} onChange={event => onFundChange(event.target.value)} required>
        <option value="">Selecciona un bolsillo</option>
        {funds.map(fund => <option key={fund.id} value={fund.id}>{fund.nombre}</option>)}
      </select>
    </label>}
    {method === 'tarjeta_credito' && !settlement && <p className="accounting-note">Esta compra cuenta como gasto y aumenta la deuda de la tarjeta. No descuenta dinero de tus bolsillos. Se registra el valor completo, aunque la compra sea a cuotas.</p>}
    {settlement && <p className="accounting-note">Este pago reduce tu bolsillo y la deuda de la tarjeta. No se suma otra vez a tus gastos. Registra intereses y comisiones como gastos separados.</p>}
  </fieldset>;
}
