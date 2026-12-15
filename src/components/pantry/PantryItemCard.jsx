import SpoiledFoodIcon from '../common/SpoiledFoodIcon';
import { useState, useRef } from 'react';
import { Check, Pencil, Leaf, SprayCan, Sparkles, Package, Loader2 } from 'lucide-react';
import { PANTRY_CATEGORIES } from '../../utils/pantry';

const icons = { alimentos: Leaf, aseo_hogar: SprayCan, cuidado_personal: Sparkles, otros: Package };

export default function PantryItemCard({ item, onConsume, onDamage, onRecategorize, selected = false, onSelect, bulkBusy = false }) {
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('alimentos');
  const categoryButton = useRef(null);
  const [now] = useState(() => Date.now());
  const category = item.categoria_producto || 'alimentos';
  const label = PANTRY_CATEGORIES.find(option => option.value === category)?.label || 'Otros';
  const Icon = icons[category] || Package;
  const created = new Date(item.created_at);
  const validDate = !Number.isNaN(created.getTime());
  const days = validDate ? Math.max(0, Math.floor((now - created) / 86400000)) : null;
  const age = days === null ? 'Sin fecha de compra' : days === 0 ? 'Comprado hoy' : `Hace ${days} días`;
  const dateLabel = validDate ? created.toLocaleDateString('es-CO', { day: 'numeric', month: 'short', timeZone: 'America/Bogota' }) : '';
  const active = item.estado === 'activo' || !item.estado;
  const closeEditor = () => { setEditing(false); categoryButton.current?.focus(); };
  const update = async action => {
    if (saving) return;
    setSaving(true);
    try { await action(item.id); } finally { setSaving(false); }
  };
  const saveCategory = async () => {
    if (saving) return;
    if (draft === category) { closeEditor(); return; }
    setSaving(true);
    try {
      const success = await onRecategorize(item.id, draft);
      if (success) closeEditor();
    } finally { setSaving(false); }
  };

  return <article className={`pantry-product ${editing ? 'is-editing' : ''} ${selected ? 'is-selected' : ''}`} aria-label={item.nombre_producto} aria-busy={saving}>
    <label className="pantry-row-select"><input type="checkbox" checked={selected} disabled={saving || bulkBusy} onChange={() => onSelect?.(item.id)} aria-label={`Seleccionar ${item.nombre_producto}`} /></label>
    <div className="pantry-product-name">
      <span className={`pantry-product-icon pantry-kind-${category}`}><Icon size={20} aria-hidden="true" /></span>
      <div><h3>{item.nombre_producto}</h3><p>{dateLabel && <>{dateLabel}<span aria-hidden="true"> · </span></>}{age}</p></div>
    </div>
    <div className="pantry-product-category">
      <button ref={categoryButton} className="pantry-category-label" aria-label={`Cambiar categoría de ${item.nombre_producto}: ${label}`}
        aria-expanded={editing} disabled={saving || bulkBusy} onClick={() => { if (editing) closeEditor(); else { setDraft(category); setEditing(true); } }}>
        {label}<Pencil size={13} aria-hidden="true" />
      </button>
    </div>
    <div className="pantry-product-price"><span className="sr-only">Valor: </span>$ {Number(item.precio || 0).toLocaleString('es-CO')}</div>
    <div className="pantry-product-actions">
      {active ? <>
        <button className="pantry-use" disabled={saving || bulkBusy} onClick={() => update(onConsume)} aria-label={category === 'alimentos' ? `Marcar ${item.nombre_producto} como consumido` : `Marcar ${item.nombre_producto}: se usó o se acabó`}>
          {saving ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />}<span>{category === 'alimentos' ? 'Consumido' : 'Se usó o se acabó'}</span>
        </button>
        {category === 'alimentos' && <button className="pantry-damage" disabled={saving || bulkBusy} onClick={() => update(onDamage)} aria-label={`Marcar ${item.nombre_producto} como dañado`} title="Marcar como dañado"><SpoiledFoodIcon size={17} /></button>}
      </> : <span className="pantry-product-status">{category !== 'alimentos' && item.estado === 'consumido' ? 'Usado o acabado' : item.estado}</span>}
    </div>
    {editing && <div className="pantry-category-editor" onKeyDown={event => { if (event.key === 'Escape' && !saving) { event.stopPropagation(); closeEditor(); } }}>
      <div className="pantry-editor-heading"><strong>Cambiar categoría</strong><span>Solo se modifica este producto.</span></div>
      <div className="pantry-category-options" role="group" aria-label={`Nueva categoría de ${item.nombre_producto}`}>
        {PANTRY_CATEGORIES.map(option => {
          const OptionIcon = icons[option.value];
          return <button key={option.value} type="button" aria-pressed={draft === option.value} disabled={saving || bulkBusy} onClick={() => setDraft(option.value)}>
            <OptionIcon size={17} aria-hidden="true" />{option.label}{draft === option.value && <Check size={15} aria-hidden="true" />}
          </button>;
        })}
      </div>
      <div className="pantry-editor-actions"><button className="secondary-button" disabled={saving || bulkBusy} onClick={closeEditor}>Cancelar</button><button className="primary-button" disabled={saving || bulkBusy} onClick={saveCategory}>{saving ? 'Guardando…' : 'Guardar categoría'}</button></div>
    </div>}
  </article>;
}
