import React, { useEffect, useRef, useState } from 'react';
import { Reorder, useDragControls } from 'motion/react';
import {
  CalendarDays,
  Clock,
  Film,
  GripVertical,
  Image as ImageIcon,
  ListVideo,
  Loader2,
  Plus,
  Sparkles,
  Trash2,
  UtensilsCrossed,
} from 'lucide-react';
import { useAppContext } from '../../context/AppContext';
import { useActiveOrg } from '../../hooks/useActiveOrg';
import { subscribeMenus } from '../../services/menus';
import {
  createPlaylist,
  deletePlaylist,
  subscribePlaylists,
  updatePlaylist,
} from '../../services/playlists';
import FirebaseUploader from './FirebaseUploader';
import type { Menu, Playlist, Slide, SlideTransition, SlideType, TimeSlot } from '../../types/models';

const SLIDE_TYPE_META: Record<SlideType, { label: string; icon: React.ElementType }> = {
  image: { label: 'Imagen', icon: ImageIcon },
  video: { label: 'Vídeo', icon: Film },
  promo: { label: 'Promoción', icon: Sparkles },
  agenda: { label: 'Agenda del día', icon: CalendarDays },
  'weather-clock': { label: 'Clima + Hora', icon: Clock },
  'menu-summary': { label: 'Resumen de carta', icon: UtensilsCrossed },
};

const TIME_SLOT_LABELS: Record<TimeSlot, string> = {
  all: 'Siempre',
  morning: 'Mañana',
  afternoon: 'Tarde',
  night: 'Noche',
};

const TRANSITION_LABELS: Record<SlideTransition, string> = {
  fade: 'Fundido',
  slide: 'Deslizar',
  zoom: 'Zoom',
  kenburns: 'Ken Burns',
};

function randomId(): string {
  return Math.random().toString(36).slice(2, 10);
}

/** Fila editable de una slide, arrastrable para reordenar. */
function SlideRow({
  slide,
  menus,
  onChange,
  onDelete,
  onDragCommit,
}: {
  slide: Slide;
  menus: Menu[];
  onChange: (patch: Partial<Slide>) => void;
  onDelete: () => void;
  onDragCommit: () => void;
}) {
  const { state } = useAppContext();
  const controls = useDragControls();
  const meta = SLIDE_TYPE_META[slide.type];
  if (!meta) return null;
  const Icon = meta.icon;

  return (
    <Reorder.Item
      value={slide}
      dragListener={false}
      dragControls={controls}
      onDragEnd={onDragCommit}
      className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm"
    >
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onPointerDown={(e) => controls.start(e)}
          className="cursor-grab touch-none text-gray-400 hover:text-gray-600 active:cursor-grabbing"
          title="Arrastra para reordenar"
        >
          <GripVertical className="h-5 w-5" />
        </button>

        <span className="flex items-center gap-2 rounded-full bg-gray-100 px-3 py-1.5 text-sm font-medium text-gray-700">
          <Icon className="h-4 w-4" />
          {meta.label}
        </span>

        {/* Duración (los vídeos duran lo que dura el vídeo) */}
        {slide.type !== 'video' && (
          <label className="flex items-center gap-2 text-sm text-gray-600">
            Segundos
            <input
              type="number"
              min={3}
              max={120}
              value={slide.durationSec}
              onChange={(e) => onChange({ durationSec: Number(e.target.value) })}
              className="w-20 rounded-lg border border-gray-300 px-2 py-1.5"
            />
          </label>
        )}

        {/* Franja horaria */}
        <select
          value={slide.timeSlot}
          onChange={(e) => onChange({ timeSlot: e.target.value as TimeSlot })}
          className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm"
        >
          {(Object.keys(TIME_SLOT_LABELS) as TimeSlot[]).map((s) => (
            <option key={s} value={s}>
              {TIME_SLOT_LABELS[s]}
            </option>
          ))}
        </select>

        {slide.type === 'image' && (
          <label className="flex items-center gap-2 text-sm text-gray-600">
            <input
              type="checkbox"
              checked={!!slide.kenburns}
              onChange={(e) => onChange({ kenburns: e.target.checked })}
            />
            Ken Burns
          </label>
        )}

        {slide.type === 'promo' && (
          <select
            value={slide.promoId ?? ''}
            onChange={(e) => onChange({ promoId: e.target.value })}
            className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm"
          >
            <option value="" disabled>
              Elegir promoción…
            </option>
            {state.promos.map((p) => (
              <option key={p.id} value={p.id}>
                {p.title}
              </option>
            ))}
          </select>
        )}

        {slide.type === 'menu-summary' && (
          <select
            value={slide.menuId ?? ''}
            onChange={(e) => onChange({ menuId: e.target.value })}
            className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm"
          >
            <option value="" disabled>
              Elegir carta…
            </option>
            {menus.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </select>
        )}

        <button
          onClick={onDelete}
          className="ml-auto flex items-center justify-center rounded-lg border border-red-200 p-2 text-red-500 hover:bg-red-50"
          title="Eliminar slide"
        >
          <Trash2 className="h-4 w-4" />
        </button>
      </div>

      {(slide.type === 'image' || slide.type === 'video') && (
        <div className="mt-3 max-w-md">
          <FirebaseUploader
            currentUrl={slide.url ?? ''}
            onUploadSuccess={(url) => onChange({ url })}
            folder="signage"
          />
        </div>
      )}
    </Reorder.Item>
  );
}

export default function PlaylistPanel() {
  const [playlists, setPlaylists] = useState<Playlist[] | null>(null);
  const [menus, setMenus] = useState<Menu[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [newName, setNewName] = useState('');
  const [creating, setCreating] = useState(false);

  // Slides en edición local; se persisten con debounce para no saturar Firestore.
  const [slides, setSlides] = useState<Slide[]>([]);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const slidesRef = useRef(slides);
  slidesRef.current = slides;

  const activeOrg = useActiveOrg();
  useEffect(() => subscribePlaylists(setPlaylists, activeOrg), [activeOrg]);
  useEffect(() => subscribeMenus(setMenus, activeOrg), [activeOrg]);

  const selected = playlists?.find((p) => p.id === selectedId) ?? null;

  // Al cambiar de playlist seleccionada, sembrar el estado local de slides.
  useEffect(() => {
    setSlides(selected?.slides ?? []);
  }, [selectedId, playlists === null]); // eslint-disable-line react-hooks/exhaustive-deps

  const commitSlides = (next: Slide[], immediate = false) => {
    setSlides(next);
    if (!selectedId) return;
    if (saveTimer.current) clearTimeout(saveTimer.current);
    if (immediate) {
      void updatePlaylist(selectedId, { slides: next });
    } else {
      saveTimer.current = setTimeout(() => {
        void updatePlaylist(selectedId, { slides: slidesRef.current });
      }, 600);
    }
  };

  const addSlide = (type: SlideType) => {
    const slide: Slide = { id: randomId(), type, timeSlot: 'all', durationSec: 10 };
    if (type === 'video') slide.muted = true;
    commitSlides([...slides, slide], true);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || creating) return;
    setCreating(true);
    try {
      const id = await createPlaylist(newName.trim(), activeOrg);
      setNewName('');
      setSelectedId(id);
    } finally {
      setCreating(false);
    }
  };

  const handleDelete = async (playlist: Playlist) => {
    if (!window.confirm(`¿Eliminar la playlist "${playlist.name}"? Las pantallas que la usen quedarán en espera.`)) return;
    if (selectedId === playlist.id) setSelectedId(null);
    await deletePlaylist(playlist.id);
  };

  return (
    <div className="mx-auto max-w-5xl space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Playlists de animación</h1>
        <p className="mt-1 text-gray-500">
          Secuencias de slides para los totems de animación (modo signage). Asigna una playlist a
          cada pantalla desde la sección Pantallas.
        </p>
      </div>

      <div className="flex gap-6">
        {/* Lista de playlists */}
        <div className="w-64 shrink-0 space-y-3">
          <form onSubmit={handleCreate} className="flex gap-2">
            <input
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Nueva playlist…"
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

          {playlists === null ? (
            <div className="flex justify-center py-8 text-gray-400">
              <Loader2 className="h-5 w-5 animate-spin" />
            </div>
          ) : (
            playlists.map((p) => (
              <div
                key={p.id}
                className={`group flex cursor-pointer items-center justify-between rounded-lg border px-3 py-2.5 ${
                  selectedId === p.id
                    ? 'border-blue-600 bg-blue-50 text-blue-800'
                    : 'border-gray-200 bg-white hover:border-gray-400'
                }`}
                onClick={() => setSelectedId(p.id)}
              >
                <span className="flex items-center gap-2 text-sm font-medium">
                  <ListVideo className="h-4 w-4" />
                  {p.name}
                </span>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    void handleDelete(p);
                  }}
                  className="hidden text-red-400 hover:text-red-600 group-hover:block"
                  title="Eliminar playlist"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))
          )}
        </div>

        {/* Editor */}
        <div className="min-w-0 flex-1">
          {!selected ? (
            <div className="flex flex-col items-center rounded-xl border border-dashed border-gray-300 py-16 text-center text-gray-500">
              <ListVideo className="mb-3 h-8 w-8" />
              <p>Selecciona una playlist o crea una nueva.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Transición */}
              <div className="flex items-center gap-3 rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
                <label className="text-sm font-medium text-gray-700">Transición entre slides</label>
                <select
                  value={selected.transition}
                  onChange={(e) => void updatePlaylist(selected.id, { transition: e.target.value as SlideTransition })}
                  className="rounded-lg border border-gray-300 px-3 py-2 text-sm"
                >
                  {(Object.keys(TRANSITION_LABELS) as SlideTransition[]).map((t) => (
                    <option key={t} value={t}>
                      {TRANSITION_LABELS[t]}
                    </option>
                  ))}
                </select>
              </div>

              {/* Añadir slide */}
              <div className="flex flex-wrap gap-2">
                {(Object.keys(SLIDE_TYPE_META) as (keyof typeof SLIDE_TYPE_META)[]).map((type) => {
                  const Icon = SLIDE_TYPE_META[type].icon;
                  return (
                    <button
                      key={type}
                      onClick={() => addSlide(type)}
                      className="flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
                    >
                      <Plus className="h-4 w-4" />
                      <Icon className="h-4 w-4" />
                      {SLIDE_TYPE_META[type].label}
                    </button>
                  );
                })}
              </div>

              {/* Slides ordenables */}
              {slides.length === 0 ? (
                <div className="rounded-xl border border-dashed border-gray-300 py-12 text-center text-gray-500">
                  Añade la primera slide con los botones de arriba.
                </div>
              ) : (
                <Reorder.Group axis="y" values={slides} onReorder={(next) => setSlides(next)} className="space-y-3">
                  {slides.map((slide) => (
                    <SlideRow
                      key={slide.id}
                      slide={slide}
                      menus={menus}
                      onChange={(patch) =>
                        commitSlides(slides.map((s) => (s.id === slide.id ? { ...s, ...patch } : s)))
                      }
                      onDelete={() => commitSlides(slides.filter((s) => s.id !== slide.id), true)}
                      onDragCommit={() => commitSlides(slidesRef.current, true)}
                    />
                  ))}
                </Reorder.Group>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
