import React, { useEffect, useState } from 'react';
import {
  ExternalLink,
  KeyRound,
  Loader2,
  MonitorPlay,
  Plus,
  Trash2,
  Wifi,
  WifiOff,
} from 'lucide-react';
import {
  createPairingCode,
  createScreen,
  deleteScreen,
  isScreenOnline,
  subscribeScreens,
  updateScreen,
} from '../../services/screens';
import { useActiveOrg } from '../../hooks/useActiveOrg';
import { subscribeMenus } from '../../services/menus';
import { subscribePlaylists } from '../../services/playlists';
import { CUSTOM_THEME_ID, THEME_PRESETS } from '../../themes/presets';
import ThemeGallery from './ThemeGallery';
import type { Menu, MenuSchedule, Orientation, Playlist, Screen, ScreenMode } from '../../types/models';

const MODE_LABELS: Record<ScreenMode, string> = {
  interactive: 'Tótem interactivo',
  'signage-loop': 'Animación (loop)',
  'menu-board': 'Carta restaurante',
};

const ORIENTATION_LABELS: Record<Orientation, string> = {
  portrait: 'Vertical (9:16)',
  landscape: 'Horizontal (16:9)',
};

/** Programación de cartas por franjas de una pantalla menu-board. */
function MenuScheduleEditor({ screen, menus }: { screen: Screen; menus: Menu[] }) {
  const schedule: MenuSchedule = screen.menuSchedule ?? { entries: [] };
  const commit = (next: MenuSchedule) => void updateScreen(screen.id, { menuSchedule: next });

  return (
    <div className="mt-4 space-y-3 rounded-lg bg-gray-50 p-4">
      <div className="flex items-center gap-3">
        <label className="text-sm font-medium text-gray-700">Carta por defecto</label>
        <select
          value={schedule.fallbackMenuId ?? ''}
          onChange={(e) => commit({ ...schedule, fallbackMenuId: e.target.value || undefined })}
          className="rounded-lg border border-gray-300 px-3 py-2 text-sm"
        >
          <option value="">— Sin carta —</option>
          {menus.map((m) => (
            <option key={m.id} value={m.id}>
              {m.name}
            </option>
          ))}
        </select>
      </div>

      {(schedule.entries ?? []).map((entry, i) => (
        <div key={i} className="flex flex-wrap items-center gap-2 text-sm">
          <span className="text-gray-500">De</span>
          <input
            type="time"
            value={entry.from}
            onChange={(e) =>
              commit({
                ...schedule,
                entries: schedule.entries.map((x, j) => (j === i ? { ...x, from: e.target.value } : x)),
              })
            }
            className="rounded-lg border border-gray-300 px-2 py-1.5"
          />
          <span className="text-gray-500">a</span>
          <input
            type="time"
            value={entry.to}
            onChange={(e) =>
              commit({
                ...schedule,
                entries: schedule.entries.map((x, j) => (j === i ? { ...x, to: e.target.value } : x)),
              })
            }
            className="rounded-lg border border-gray-300 px-2 py-1.5"
          />
          <select
            value={entry.menuId}
            onChange={(e) =>
              commit({
                ...schedule,
                entries: schedule.entries.map((x, j) => (j === i ? { ...x, menuId: e.target.value } : x)),
              })
            }
            className="rounded-lg border border-gray-300 px-3 py-1.5"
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
          <button
            onClick={() => commit({ ...schedule, entries: schedule.entries.filter((_, j) => j !== i) })}
            className="text-red-400 hover:text-red-600"
            title="Quitar franja"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      ))}

      <button
        onClick={() =>
          commit({ ...schedule, entries: [...(schedule.entries ?? []), { menuId: '', from: '12:00', to: '17:00' }] })
        }
        className="flex items-center gap-1.5 text-sm font-medium text-gray-600 hover:text-gray-900"
      >
        <Plus className="h-4 w-4" />
        Añadir franja horaria (p. ej. desayuno / mediodía / cena)
      </button>
    </div>
  );
}

function ScreenRow({ screen, playlists, menus }: { screen: Screen; playlists: Playlist[]; menus: Menu[] }) {
  const [code, setCode] = useState<string | null>(null);
  const [busyCode, setBusyCode] = useState(false);
  const [draftName, setDraftName] = useState(screen.name);
  const online = isScreenOnline(screen);

  // Sincroniza el borrador si el nombre cambia desde otra sesión del CMS.
  useEffect(() => setDraftName(screen.name), [screen.name]);

  const commitName = () => {
    const next = draftName.trim();
    if (next && next !== screen.name) void updateScreen(screen.id, { name: next });
    else setDraftName(screen.name);
  };

  const generateCode = async () => {
    setBusyCode(true);
    try {
      setCode(await createPairingCode(screen.id));
    } catch (err) {
      console.error('[screens] no se pudo generar el código:', err);
    } finally {
      setBusyCode(false);
    }
  };

  const remove = async () => {
    if (!window.confirm(`¿Eliminar la pantalla "${screen.name}"? El tótem físico dejará de funcionar.`)) return;
    await deleteScreen(screen.id);
  };

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-center gap-4">
        {/* Estado online */}
        <div
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${
            online ? 'bg-green-100 text-green-600' : 'bg-gray-100 text-gray-400'
          }`}
          title={
            screen.lastSeenAt
              ? `Última señal: ${new Date(screen.lastSeenAt).toLocaleString('es-ES')}`
              : 'Sin señal todavía'
          }
        >
          {online ? <Wifi className="h-5 w-5" /> : <WifiOff className="h-5 w-5" />}
        </div>

        {/* Nombre (se guarda al salir del campo) */}
        <input
          value={draftName}
          onChange={(e) => setDraftName(e.target.value)}
          onBlur={commitName}
          onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
          className="min-w-48 flex-1 rounded-lg border border-transparent px-2 py-1.5 text-lg font-semibold text-gray-900 hover:border-gray-200 focus:border-gray-900 focus:outline-none"
        />

        {/* Modo */}
        <select
          value={screen.mode}
          onChange={(e) => void updateScreen(screen.id, { mode: e.target.value as ScreenMode })}
          className="rounded-lg border border-gray-300 px-3 py-2 text-sm"
        >
          {(Object.keys(MODE_LABELS) as ScreenMode[]).map((mode) => (
            <option key={mode} value={mode}>
              {MODE_LABELS[mode]}
            </option>
          ))}
        </select>

        {/* Orientación */}
        <select
          value={screen.orientation}
          onChange={(e) => void updateScreen(screen.id, { orientation: e.target.value as Orientation })}
          className="rounded-lg border border-gray-300 px-3 py-2 text-sm"
        >
          {(Object.keys(ORIENTATION_LABELS) as Orientation[]).map((o) => (
            <option key={o} value={o}>
              {ORIENTATION_LABELS[o]}
            </option>
          ))}
        </select>

        {/* Tema */}
        <select
          value={screen.themeId}
          onChange={(e) => void updateScreen(screen.id, { themeId: e.target.value })}
          className="rounded-lg border border-gray-300 px-3 py-2 text-sm"
          title="Tema visual de esta pantalla"
        >
          <option value={CUSTOM_THEME_ID}>Tema: Personalizado</option>
          {THEME_PRESETS.map((p) => (
            <option key={p.id} value={p.id}>
              Tema: {p.name}
            </option>
          ))}
        </select>

        {/* Playlist (solo modo signage-loop) */}
        {screen.mode === 'signage-loop' && (
          <select
            value={screen.playlistId ?? ''}
            onChange={(e) => void updateScreen(screen.id, { playlistId: e.target.value })}
            className="rounded-lg border border-gray-300 px-3 py-2 text-sm"
            title="Playlist a reproducir en esta pantalla"
          >
            <option value="" disabled>
              Elegir playlist…
            </option>
            {playlists.map((p) => (
              <option key={p.id} value={p.id}>
                Playlist: {p.name}
              </option>
            ))}
          </select>
        )}

        {/* Acciones */}
        <div className="flex items-center gap-2">
          <a
            href={`/s/${screen.id}`}
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-1.5 rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-700 hover:bg-gray-50"
            title="Abrir esta pantalla en una pestaña nueva"
          >
            <ExternalLink className="h-4 w-4" />
            Ver
          </a>
          <button
            onClick={generateCode}
            disabled={busyCode}
            className="flex items-center gap-1.5 rounded-lg bg-gray-900 px-3 py-2 text-sm font-medium text-white hover:bg-gray-800 disabled:opacity-60"
          >
            {busyCode ? <Loader2 className="h-4 w-4 animate-spin" /> : <KeyRound className="h-4 w-4" />}
            Código
          </button>
          <button
            onClick={remove}
            className="flex items-center justify-center rounded-lg border border-red-200 p-2 text-red-500 hover:bg-red-50"
            title="Eliminar pantalla"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </div>

      {code && (
        <div className="mt-4 flex items-center gap-4 rounded-lg bg-blue-50 px-4 py-3">
          <p className="text-sm text-blue-900">
            Código de emparejamiento (caduca en 24 h) — introdúcelo en el tótem en <span className="font-mono">/pair</span>:
          </p>
          <span className="font-mono text-2xl font-bold tracking-[0.3em] text-blue-900">{code}</span>
        </div>
      )}

      {screen.mode === 'menu-board' && <MenuScheduleEditor screen={screen} menus={menus} />}
    </div>
  );
}

export default function ScreensPanel() {
  const [screens, setScreens] = useState<Screen[] | null>(null);
  const [playlists, setPlaylists] = useState<Playlist[]>([]);
  const [menus, setMenus] = useState<Menu[]>([]);
  const [name, setName] = useState('');
  const [mode, setMode] = useState<ScreenMode>('interactive');
  const [orientation, setOrientation] = useState<Orientation>('portrait');
  const [creating, setCreating] = useState(false);
  const activeOrg = useActiveOrg();

  useEffect(() => subscribeScreens(setScreens, activeOrg), [activeOrg]);
  useEffect(() => subscribePlaylists(setPlaylists, activeOrg), [activeOrg]);
  useEffect(() => subscribeMenus(setMenus, activeOrg), [activeOrg]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || creating) return;
    setCreating(true);
    try {
      await createScreen({ name: name.trim(), mode, orientation }, activeOrg);
      setName('');
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Pantallas</h1>
        <p className="mt-1 text-gray-500">
          Cada tótem físico se empareja con una pantalla y carga su modo, orientación y contenido.
          Los cambios se aplican en el dispositivo al instante.
        </p>
      </div>

      {/* Alta de pantalla */}
      <form
        onSubmit={handleCreate}
        className="flex flex-wrap items-end gap-3 rounded-xl border border-gray-200 bg-white p-5 shadow-sm"
      >
        <div className="min-w-52 flex-1">
          <label className="mb-1 block text-sm font-medium text-gray-700">Nombre</label>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Tótem Lobby, Carta Terraza…"
            className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:border-gray-900 focus:outline-none"
          />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium text-gray-700">Modo</label>
          <select
            value={mode}
            onChange={(e) => setMode(e.target.value as ScreenMode)}
            className="rounded-lg border border-gray-300 px-3 py-2"
          >
            {(Object.keys(MODE_LABELS) as ScreenMode[]).map((m) => (
              <option key={m} value={m}>
                {MODE_LABELS[m]}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium text-gray-700">Orientación</label>
          <select
            value={orientation}
            onChange={(e) => setOrientation(e.target.value as Orientation)}
            className="rounded-lg border border-gray-300 px-3 py-2"
          >
            {(Object.keys(ORIENTATION_LABELS) as Orientation[]).map((o) => (
              <option key={o} value={o}>
                {ORIENTATION_LABELS[o]}
              </option>
            ))}
          </select>
        </div>
        <button
          type="submit"
          disabled={creating || !name.trim()}
          className="flex items-center gap-2 rounded-lg bg-gray-900 px-4 py-2.5 font-medium text-white hover:bg-gray-800 disabled:opacity-60"
        >
          {creating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
          Añadir pantalla
        </button>
      </form>

      {/* Listado */}
      {screens === null ? (
        <div className="flex items-center justify-center py-16 text-gray-400">
          <Loader2 className="h-6 w-6 animate-spin" />
        </div>
      ) : screens.length === 0 ? (
        <div className="flex flex-col items-center rounded-xl border border-dashed border-gray-300 py-16 text-center text-gray-500">
          <MonitorPlay className="mb-3 h-8 w-8" />
          <p>Aún no hay pantallas. Crea la primera y genera su código de emparejamiento.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {screens.map((s) => (
            <ScreenRow key={s.id} screen={s} playlists={playlists} menus={menus} />
          ))}
        </div>
      )}

      {/* Galería de temas */}
      <div>
        <h2 className="text-xl font-bold text-gray-900">Galería de temas</h2>
        <p className="mb-4 mt-1 text-gray-500">
          Presets listos para vender: elige el tema de cada pantalla en su desplegable.
          "Personalizado" usa los colores y tipografía configurados en la pestaña de diseño.
        </p>
        <ThemeGallery />
      </div>
    </div>
  );
}
