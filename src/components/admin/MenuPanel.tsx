import React, { useEffect, useRef, useState } from 'react';
import { Reorder, useDragControls } from 'motion/react';
import {
  CalendarClock,
  ChevronDown,
  ChevronRight,
  GripVertical,
  Loader2,
  Plus,
  Sparkles,
  Trash2,
  UtensilsCrossed,
} from 'lucide-react';
import { translateTexts } from '../../services/translate';
import { useActiveOrg } from '../../hooks/useActiveOrg';
import {
  createMenu,
  deleteMenu,
  subscribeMenus,
  updateMenu,
} from '../../services/menus';
import { ALLERGEN_LABELS, TAG_LABELS } from '../menu/labels';
import FirebaseUploader from './FirebaseUploader';
import { EU_ALLERGENS } from '../../types/models';
import type {
  Allergen,
  Lang,
  LocalizedText,
  Menu,
  MenuCategory,
  MenuDaily,
  MenuItem,
  MenuTag,
} from '../../types/models';

const LANGS: { code: Lang; label: string }[] = [
  { code: 'es', label: '🇪🇸 ES' },
  { code: 'en', label: '🇬🇧 EN' },
  { code: 'de', label: '🇩🇪 DE' },
];

const emptyText = (): LocalizedText => ({ es: '', en: '', de: '' });

function randomId(): string {
  return Math.random().toString(36).slice(2, 10);
}

/** Input de texto localizado: edita el idioma activo del editor. */
function LtInput({
  value,
  lang,
  onChange,
  placeholder,
  className = '',
}: {
  value: LocalizedText | undefined;
  lang: Lang;
  onChange: (next: LocalizedText) => void;
  placeholder?: string;
  className?: string;
}) {
  const current = value ?? emptyText();
  return (
    <input
      value={current[lang]}
      onChange={(e) => onChange({ ...current, [lang]: e.target.value })}
      placeholder={placeholder}
      className={`rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-gray-900 focus:outline-none ${className}`}
    />
  );
}

/** Editor de un plato (tarjeta expandible). */
function ItemEditor({
  item,
  lang,
  onChange,
  onDelete,
  onDragCommit,
}: {
  item: MenuItem;
  lang: Lang;
  onChange: (patch: Partial<MenuItem>) => void;
  onDelete: () => void;
  onDragCommit: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [translating, setTranslating] = useState(false);
  const controls = useDragControls();

  const translateItem = async () => {
    const name = item.name.es.trim();
    if (!name || translating) return;
    setTranslating(true);
    try {
      const desc = item.description?.es.trim() ?? '';
      const texts = desc ? [name, desc] : [name];
      const res = await translateTexts(texts, 'menu-item');
      const patch: Partial<MenuItem> = { name: { ...item.name, en: res[0].en, de: res[0].de } };
      if (desc && res[1]) {
        patch.description = { ...(item.description ?? emptyText()), en: res[1].en, de: res[1].de };
      }
      onChange(patch);
    } catch (err) {
      console.error('[menu] fallo al traducir con IA:', err);
      window.alert('No se pudo traducir con IA. Revisa la conexión o traduce a mano.');
    } finally {
      setTranslating(false);
    }
  };

  const toggleAllergen = (a: Allergen) => {
    const has = item.allergens.includes(a);
    onChange({ allergens: has ? item.allergens.filter((x) => x !== a) : [...item.allergens, a] });
  };

  const toggleTag = (t: MenuTag) => {
    const has = item.tags.includes(t);
    onChange({ tags: has ? item.tags.filter((x) => x !== t) : [...item.tags, t] });
  };

  return (
    <Reorder.Item
      value={item}
      dragListener={false}
      dragControls={controls}
      onDragEnd={onDragCommit}
      className={`rounded-lg border bg-white ${item.available ? 'border-gray-200' : 'border-orange-300 bg-orange-50/50'}`}
    >
      {/* Fila resumen */}
      <div className="flex items-center gap-2 p-3">
        <button
          type="button"
          onPointerDown={(e) => controls.start(e)}
          className="cursor-grab touch-none text-gray-400 hover:text-gray-600"
        >
          <GripVertical className="h-4 w-4" />
        </button>
        <button onClick={() => setOpen(!open)} className="text-gray-500">
          {open ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
        </button>

        <LtInput
          value={item.name}
          lang={lang}
          onChange={(name) => onChange({ name })}
          placeholder={`Nombre del plato (${lang.toUpperCase()})`}
          className="min-w-0 flex-1"
        />

        <label className="flex items-center gap-1.5 text-sm text-gray-600">
          <input
            type="number"
            min={0}
            step={0.05}
            value={(item.price / 100).toFixed(2)}
            onChange={(e) => onChange({ price: Math.round(parseFloat(e.target.value || '0') * 100) })}
            className="w-24 rounded-lg border border-gray-300 px-2 py-1.5 text-right"
          />
          €
        </label>

        {/* Disponible: el camarero lo apaga cuando se agota */}
        <label
          className={`flex cursor-pointer items-center gap-2 rounded-full px-3 py-1.5 text-sm font-medium ${
            item.available ? 'bg-green-100 text-green-700' : 'bg-orange-100 text-orange-700'
          }`}
          title="Los platos agotados desaparecen del tótem al instante"
        >
          <input
            type="checkbox"
            checked={item.available}
            onChange={(e) => onChange({ available: e.target.checked })}
            className="hidden"
          />
          {item.available ? 'Disponible' : 'Agotado'}
        </label>

        <button
          onClick={onDelete}
          className="rounded-lg border border-red-200 p-1.5 text-red-500 hover:bg-red-50"
          title="Eliminar plato"
        >
          <Trash2 className="h-4 w-4" />
        </button>
      </div>

      {/* Detalle */}
      {open && (
        <div className="space-y-4 border-t border-gray-100 p-4">
          <div className="flex flex-wrap gap-3">
            <div className="min-w-64 flex-1">
              <label className="mb-1 block text-xs font-medium uppercase text-gray-500">
                Descripción ({lang.toUpperCase()})
              </label>
              <LtInput
                value={item.description}
                lang={lang}
                onChange={(description) => onChange({ description })}
                placeholder="Descripción breve…"
                className="w-full"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium uppercase text-gray-500">Sufijo precio</label>
              <input
                value={item.priceSuffix ?? ''}
                onChange={(e) => onChange({ priceSuffix: e.target.value })}
                placeholder="/kg, copa…"
                className="w-28 rounded-lg border border-gray-300 px-3 py-2 text-sm"
              />
            </div>
            <div className="flex items-end">
              <button
                onClick={() => void translateItem()}
                disabled={translating || !item.name.es.trim()}
                className="flex items-center gap-2 rounded-lg bg-indigo-600 px-3 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-60"
                title="Traduce nombre y descripción del español a inglés y alemán con IA"
              >
                {translating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
                Traducir con IA
              </button>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium uppercase text-gray-500">Etiquetas</label>
            <div className="flex flex-wrap gap-2">
              {(Object.keys(TAG_LABELS) as MenuTag[]).map((t) => (
                <button
                  key={t}
                  onClick={() => toggleTag(t)}
                  className={`rounded-full border px-3 py-1 text-sm ${
                    item.tags.includes(t)
                      ? 'border-blue-600 bg-blue-50 text-blue-700'
                      : 'border-gray-300 text-gray-600 hover:border-gray-500'
                  }`}
                >
                  {TAG_LABELS[t].emoji} {TAG_LABELS[t].es}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium uppercase text-gray-500">
              Alérgenos (UE-14)
            </label>
            <div className="flex flex-wrap gap-2">
              {EU_ALLERGENS.map((a) => (
                <button
                  key={a}
                  onClick={() => toggleAllergen(a)}
                  className={`rounded-full border px-3 py-1 text-sm ${
                    item.allergens.includes(a)
                      ? 'border-amber-600 bg-amber-50 text-amber-800'
                      : 'border-gray-300 text-gray-600 hover:border-gray-500'
                  }`}
                  title={ALLERGEN_LABELS[a].es}
                >
                  {ALLERGEN_LABELS[a].short} · {ALLERGEN_LABELS[a].es}
                </button>
              ))}
            </div>
          </div>

          <div className="max-w-md">
            <label className="mb-1 block text-xs font-medium uppercase text-gray-500">Foto (opcional)</label>
            <FirebaseUploader
              currentUrl={item.imageUrl ?? ''}
              onUploadSuccess={(imageUrl) => onChange({ imageUrl })}
              folder="menu-items"
            />
          </div>
        </div>
      )}
    </Reorder.Item>
  );
}

/** Editor del menú del día. */
function DailyEditor({
  daily,
  lang,
  onChange,
}: {
  daily: MenuDaily | undefined;
  lang: Lang;
  onChange: (next: MenuDaily | undefined) => void;
}) {
  if (!daily) {
    return (
      <button
        onClick={() =>
          onChange({ title: { es: 'Menú del día', en: 'Menu of the day', de: 'Tagesmenü' }, price: 1500, courses: [] })
        }
        className="flex items-center gap-2 rounded-lg border border-dashed border-gray-400 px-4 py-2.5 text-sm font-medium text-gray-600 hover:bg-gray-50"
      >
        <Plus className="h-4 w-4" />
        Añadir menú del día
      </button>
    );
  }

  return (
    <div className="space-y-3 rounded-xl border-2 border-amber-300 bg-amber-50/40 p-4">
      <div className="flex flex-wrap items-center gap-3">
        <CalendarClock className="h-5 w-5 text-amber-600" />
        <LtInput
          value={daily.title}
          lang={lang}
          onChange={(title) => onChange({ ...daily, title })}
          placeholder={`Título (${lang.toUpperCase()})`}
          className="min-w-48 flex-1"
        />
        <label className="flex items-center gap-1.5 text-sm text-gray-600">
          <input
            type="number"
            min={0}
            step={0.5}
            value={(daily.price / 100).toFixed(2)}
            onChange={(e) => onChange({ ...daily, price: Math.round(parseFloat(e.target.value || '0') * 100) })}
            className="w-24 rounded-lg border border-gray-300 px-2 py-1.5 text-right"
          />
          €
        </label>
        <label className="flex items-center gap-1.5 text-sm text-gray-600">
          Válido el
          <input
            type="date"
            value={daily.validDate ?? ''}
            onChange={(e) => onChange({ ...daily, validDate: e.target.value || undefined })}
            className="rounded-lg border border-gray-300 px-2 py-1.5"
          />
        </label>
        <button
          onClick={() => onChange(undefined)}
          className="rounded-lg border border-red-200 p-1.5 text-red-500 hover:bg-red-50"
          title="Quitar menú del día"
        >
          <Trash2 className="h-4 w-4" />
        </button>
      </div>

      {daily.courses.map((course, ci) => (
        <div key={ci} className="flex flex-wrap items-center gap-2">
          <LtInput
            value={course.label}
            lang={lang}
            onChange={(label) =>
              onChange({ ...daily, courses: daily.courses.map((c, i) => (i === ci ? { ...c, label } : c)) })
            }
            placeholder={`Plato (Primero, Postre…) (${lang.toUpperCase()})`}
            className="w-44"
          />
          <input
            value={course.options.map((o) => o[lang]).join(' | ')}
            onChange={(e) => {
              const parts = e.target.value.split('|').map((s) => s.trim());
              const options = parts.map((part, i) => ({ ...(course.options[i] ?? emptyText()), [lang]: part }));
              onChange({ ...daily, courses: daily.courses.map((c, i) => (i === ci ? { ...c, options } : c)) });
            }}
            placeholder={`Opciones separadas por | (${lang.toUpperCase()})`}
            className="min-w-0 flex-1 rounded-lg border border-gray-300 px-3 py-2 text-sm"
          />
          <button
            onClick={() => onChange({ ...daily, courses: daily.courses.filter((_, i) => i !== ci) })}
            className="text-red-400 hover:text-red-600"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      ))}
      <button
        onClick={() => onChange({ ...daily, courses: [...daily.courses, { label: emptyText(), options: [] }] })}
        className="flex items-center gap-1.5 text-sm font-medium text-amber-700 hover:text-amber-900"
      >
        <Plus className="h-4 w-4" />
        Añadir plato al menú
      </button>
    </div>
  );
}

export default function MenuPanel() {
  const [menus, setMenus] = useState<Menu[] | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [newName, setNewName] = useState('');
  const [creating, setCreating] = useState(false);
  const [lang, setLang] = useState<Lang>('es');

  // Borrador local (categorías + menú del día) con guardado debounced.
  const [categories, setCategories] = useState<MenuCategory[]>([]);
  const [daily, setDaily] = useState<MenuDaily | undefined>(undefined);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const draftRef = useRef({ categories, daily });
  draftRef.current = { categories, daily };

  const activeOrg = useActiveOrg();
  useEffect(() => subscribeMenus(setMenus, activeOrg), [activeOrg]);

  const selected = menus?.find((m) => m.id === selectedId) ?? null;

  useEffect(() => {
    setCategories(selected?.categories ?? []);
    setDaily(selected?.daily);
  }, [selectedId, menus === null]); // eslint-disable-line react-hooks/exhaustive-deps

  const scheduleCommit = (immediate = false) => {
    if (!selectedId) return;
    if (saveTimer.current) clearTimeout(saveTimer.current);
    const doSave = () => {
      const { categories: cats, daily: d } = draftRef.current;
      // Firestore no admite `undefined`: el menú del día se borra con deleteField-like merge.
      void updateMenu(selectedId, { categories: cats, daily: d ?? (null as unknown as MenuDaily) });
    };
    if (immediate) doSave();
    else saveTimer.current = setTimeout(doSave, 700);
  };

  const commitCategories = (next: MenuCategory[], immediate = false) => {
    setCategories(next);
    draftRef.current = { ...draftRef.current, categories: next };
    scheduleCommit(immediate);
  };

  const commitDaily = (next: MenuDaily | undefined) => {
    setDaily(next);
    draftRef.current = { ...draftRef.current, daily: next };
    scheduleCommit();
  };

  const addCategory = () => {
    commitCategories([...categories, { id: randomId(), name: emptyText(), items: [] }], true);
  };

  const addItem = (categoryId: string) => {
    commitCategories(
      categories.map((c) =>
        c.id === categoryId
          ? {
              ...c,
              items: [
                ...c.items,
                { id: randomId(), name: emptyText(), price: 0, allergens: [], tags: [], available: true },
              ],
            }
          : c,
      ),
      true,
    );
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || creating) return;
    setCreating(true);
    try {
      const id = await createMenu(newName.trim(), activeOrg);
      setNewName('');
      setSelectedId(id);
    } finally {
      setCreating(false);
    }
  };

  const handleDelete = async (menu: Menu) => {
    if (!window.confirm(`¿Eliminar la carta "${menu.name}"?`)) return;
    if (selectedId === menu.id) setSelectedId(null);
    await deleteMenu(menu.id);
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex items-end justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Cartas de restaurante</h1>
          <p className="mt-1 text-gray-500">
            Platos con precios, alérgenos y traducciones. Marca un plato como agotado y desaparecerá
            del tótem al instante.
          </p>
        </div>
        {/* Idioma de edición */}
        <div className="flex rounded-lg border border-gray-300 bg-white p-1">
          {LANGS.map((l) => (
            <button
              key={l.code}
              onClick={() => setLang(l.code)}
              className={`rounded-md px-3 py-1.5 text-sm font-medium ${
                lang === l.code ? 'bg-gray-900 text-white' : 'text-gray-600 hover:bg-gray-100'
              }`}
            >
              {l.label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex gap-6">
        {/* Lista de cartas */}
        <div className="w-64 shrink-0 space-y-3">
          <form onSubmit={handleCreate} className="flex gap-2">
            <input
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Nueva carta…"
              className="min-w-0 flex-1 rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-gray-900 focus:outline-none"
            />
            <button
              type="submit"
              disabled={creating || !newName.trim()}
              className="flex items-center justify-center rounded-lg bg-gray-900 px-3 py-2 text-white disabled:opacity-60"
            >
              {creating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
            </button>
          </form>

          {menus === null ? (
            <div className="flex justify-center py-8 text-gray-400">
              <Loader2 className="h-5 w-5 animate-spin" />
            </div>
          ) : (
            menus.map((m) => (
              <div
                key={m.id}
                className={`group flex cursor-pointer items-center justify-between rounded-lg border px-3 py-2.5 ${
                  selectedId === m.id
                    ? 'border-blue-600 bg-blue-50 text-blue-800'
                    : 'border-gray-200 bg-white hover:border-gray-400'
                }`}
                onClick={() => setSelectedId(m.id)}
              >
                <span className="flex items-center gap-2 text-sm font-medium">
                  <UtensilsCrossed className="h-4 w-4" />
                  {m.name}
                </span>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    void handleDelete(m);
                  }}
                  className="hidden text-red-400 hover:text-red-600 group-hover:block"
                  title="Eliminar carta"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))
          )}
        </div>

        {/* Editor */}
        <div className="min-w-0 flex-1 space-y-6">
          {!selected ? (
            <div className="flex flex-col items-center rounded-xl border border-dashed border-gray-300 py-16 text-center text-gray-500">
              <UtensilsCrossed className="mb-3 h-8 w-8" />
              <p>Selecciona una carta o crea una nueva.</p>
            </div>
          ) : (
            <>
              <DailyEditor daily={daily} lang={lang} onChange={commitDaily} />

              <Reorder.Group
                axis="y"
                values={categories}
                onReorder={(next) => setCategories(next)}
                className="space-y-5"
              >
                {categories.map((category) => (
                  <CategoryEditor
                    key={category.id}
                    category={category}
                    lang={lang}
                    onChange={(patch) =>
                      commitCategories(categories.map((c) => (c.id === category.id ? { ...c, ...patch } : c)))
                    }
                    onDelete={() => commitCategories(categories.filter((c) => c.id !== category.id), true)}
                    onAddItem={() => addItem(category.id)}
                    onDragCommit={() => commitCategories(draftRef.current.categories, true)}
                  />
                ))}
              </Reorder.Group>

              <button
                onClick={addCategory}
                className="flex items-center gap-2 rounded-lg border border-dashed border-gray-400 px-4 py-2.5 text-sm font-medium text-gray-600 hover:bg-gray-50"
              >
                <Plus className="h-4 w-4" />
                Añadir categoría
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

/** Editor de una categoría con sus platos. */
function CategoryEditor({
  category,
  lang,
  onChange,
  onDelete,
  onAddItem,
  onDragCommit,
}: {
  category: MenuCategory;
  lang: Lang;
  onChange: (patch: Partial<MenuCategory>) => void;
  onDelete: () => void;
  onAddItem: () => void;
  onDragCommit: () => void;
}) {
  const controls = useDragControls();
  return (
    <Reorder.Item
      value={category}
      dragListener={false}
      dragControls={controls}
      onDragEnd={onDragCommit}
      className="rounded-xl border border-gray-200 bg-gray-50 p-4"
    >
      <div className="mb-3 flex items-center gap-2">
        <button
          type="button"
          onPointerDown={(e) => controls.start(e)}
          className="cursor-grab touch-none text-gray-400 hover:text-gray-600"
        >
          <GripVertical className="h-5 w-5" />
        </button>
        <LtInput
          value={category.name}
          lang={lang}
          onChange={(name) => onChange({ name })}
          placeholder={`Nombre de la categoría (${lang.toUpperCase()})`}
          className="min-w-0 flex-1 font-semibold"
        />
        <button
          onClick={onAddItem}
          className="flex items-center gap-1.5 rounded-lg bg-gray-900 px-3 py-2 text-sm font-medium text-white hover:bg-gray-800"
        >
          <Plus className="h-4 w-4" />
          Plato
        </button>
        <button
          onClick={onDelete}
          className="rounded-lg border border-red-200 p-2 text-red-500 hover:bg-red-50"
          title="Eliminar categoría (y sus platos)"
        >
          <Trash2 className="h-4 w-4" />
        </button>
      </div>

      {category.items.length === 0 ? (
        <p className="py-3 text-center text-sm text-gray-400">Sin platos todavía.</p>
      ) : (
        <Reorder.Group
          axis="y"
          values={category.items}
          onReorder={(items) => onChange({ items })}
          className="space-y-2"
        >
          {category.items.map((item) => (
            <ItemEditor
              key={item.id}
              item={item}
              lang={lang}
              onChange={(patch) =>
                onChange({ items: category.items.map((i) => (i.id === item.id ? { ...i, ...patch } : i)) })
              }
              onDelete={() => onChange({ items: category.items.filter((i) => i.id !== item.id) })}
              onDragCommit={onDragCommit}
            />
          ))}
        </Reorder.Group>
      )}
    </Reorder.Item>
  );
}
