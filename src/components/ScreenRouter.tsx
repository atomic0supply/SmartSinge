import React, { useEffect, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Loader2, Unlink } from 'lucide-react';
import TotemLayout from './TotemLayout';
import SignagePlayer from './SignagePlayer';
import MenuBoardPlayer from './MenuBoardPlayer';
import { AppProvider } from '../context/AppContext';
import {
  HEARTBEAT_INTERVAL_MS,
  clearStoredScreenId,
  getStoredScreenId,
  storeScreenId,
  subscribeScreen,
  touchLastSeen,
} from '../services/screens';
import type { Screen } from '../types/models';

/**
 * Punto de entrada del tótem físico. Resuelve la identidad de la pantalla
 * (ruta /s/:screenId → query ?screen= → localStorage), se suscribe en tiempo
 * real a su documento y monta el player que corresponda a su modo. Cambiar
 * modo/tema/perfil desde el CMS re-renderiza el dispositivo al instante.
 *
 * Sin identidad: se mantiene el comportamiento original (tótem interactivo
 * con el perfil default) para no romper la instalación existente. El
 * emparejamiento explícito vive en /pair.
 */

/** Placeholder de los modos que llegan en fases posteriores. */
function ModePlaceholder({ screen }: { screen: Screen }) {
  const label = screen.mode === 'signage-loop' ? 'Animación (signage)' : 'Carta de restaurante';
  return (
    <div className="flex h-full min-h-screen w-full flex-col items-center justify-center bg-slate-950 px-8 text-center text-white">
      <p className="text-2xl text-white/60">{screen.name}</p>
      <h1 className="mt-2 text-4xl font-bold">Modo {label}</h1>
      <p className="mt-4 max-w-md text-lg text-white/60">
        Configura el contenido de este modo desde el panel de administración.
      </p>
    </div>
  );
}

function ScreenNotFound({ onRepair }: { onRepair: () => void }) {
  return (
    <div className="flex h-full min-h-screen w-full flex-col items-center justify-center bg-slate-950 px-8 text-center text-white">
      <div className="mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-red-500/20 text-red-300">
        <Unlink className="h-10 w-10" />
      </div>
      <h1 className="text-4xl font-bold">Pantalla no encontrada</h1>
      <p className="mt-3 max-w-md text-lg text-white/60">
        Esta pantalla ya no existe en el sistema. Vuelve a emparejarla con un código nuevo.
      </p>
      <button
        onClick={onRepair}
        className="mt-8 rounded-full bg-white px-10 py-4 text-xl font-semibold text-slate-950"
      >
        Volver a emparejar
      </button>
    </div>
  );
}

export default function ScreenRouter() {
  const { screenId: routeScreenId } = useParams<{ screenId: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const screenId = routeScreenId ?? searchParams.get('screen') ?? getStoredScreenId();

  const [screen, setScreen] = useState<Screen | null>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'missing'>('loading');

  // Suscripción en vivo al documento de la pantalla.
  useEffect(() => {
    if (!screenId) return;
    setStatus('loading');
    storeScreenId(screenId);
    const unsub = subscribeScreen(screenId, (next) => {
      setScreen(next);
      setStatus(next ? 'ready' : 'missing');
    });
    return unsub;
  }, [screenId]);

  // Heartbeat: marca el dispositivo como online cada 5 min.
  useEffect(() => {
    if (!screenId || status !== 'ready') return;
    void touchLastSeen(screenId);
    const interval = setInterval(() => void touchLastSeen(screenId), HEARTBEAT_INTERVAL_MS);
    return () => clearInterval(interval);
  }, [screenId, status]);

  // Modo compatibilidad: sin identidad, tótem interactivo con perfil default.
  if (!screenId) {
    return (
      <AppProvider>
        <TotemLayout />
      </AppProvider>
    );
  }

  if (status === 'loading') {
    return (
      <div className="flex h-full min-h-screen w-full items-center justify-center bg-slate-950 text-white/60">
        <Loader2 className="h-10 w-10 animate-spin" />
      </div>
    );
  }

  if (status === 'missing' || !screen) {
    return (
      <ScreenNotFound
        onRepair={() => {
          clearStoredScreenId();
          navigate('/pair', { replace: true });
        }}
      />
    );
  }

  switch (screen.mode) {
    case 'interactive':
      return (
        <AppProvider profileId={screen.profileId}>
          <TotemLayout screen={screen} />
        </AppProvider>
      );
    case 'signage-loop':
      return (
        <AppProvider profileId={screen.profileId}>
          <SignagePlayer screen={screen} />
        </AppProvider>
      );
    case 'menu-board':
      return (
        <AppProvider profileId={screen.profileId}>
          <MenuBoardPlayer screen={screen} />
        </AppProvider>
      );
    default:
      return <ModePlaceholder screen={screen} />;
  }
}
