import React, { useEffect, useLayoutEffect, useRef, useState, useCallback } from 'react';
import { Maximize, Minimize, X, Monitor } from 'lucide-react';

/**
 * Vista previa del tótem a su resolución nativa.
 *
 * Renderiza la app pública (`/`) dentro de un iframe con las dimensiones reales
 * del tótem (p. ej. 1080×1920) y la escala para que quepa en la ventana
 * manteniendo el aspecto 9:16. Así se ve exactamente como en el hardware,
 * incluidos tamaños de fuente y proporciones.
 */

interface Resolution {
  id: string;
  label: string;
  w: number;
  h: number;
}

// El tótem está bloqueado a 9:16 en TotemLayout; estos presets lo respetan.
const RESOLUTIONS: Resolution[] = [
  { id: 'fhd', label: 'Full HD vertical · 1080 × 1920', w: 1080, h: 1920 },
  { id: 'uhd', label: '4K UHD vertical · 2160 × 3840', w: 2160, h: 3840 },
  { id: 'hd', label: 'HD vertical · 720 × 1280', w: 720, h: 1280 },
];

const STAGE_PADDING = 48; // margen alrededor del tótem dentro del escenario

export default function TotemPreview() {
  const [resId, setResId] = useState<string>('fhd');
  const [scale, setScale] = useState<number>(0.3);
  const [immersive, setImmersive] = useState<boolean>(false);
  const stageRef = useRef<HTMLDivElement>(null);

  const res = RESOLUTIONS.find((r) => r.id === resId) ?? RESOLUTIONS[0];

  const recompute = useCallback(() => {
    const el = stageRef.current;
    if (!el) return;
    const availW = Math.max(el.clientWidth - STAGE_PADDING, 1);
    const availH = Math.max(el.clientHeight - STAGE_PADDING, 1);
    const next = Math.min(availW / res.w, availH / res.h);
    setScale(next > 0 ? next : 0.1);
  }, [res.w, res.h]);

  useLayoutEffect(() => {
    recompute();
  }, [recompute, immersive]);

  useEffect(() => {
    window.addEventListener('resize', recompute);
    return () => window.removeEventListener('resize', recompute);
  }, [recompute]);

  // Mantiene sincronizado el estado "immersive" con el fullscreen del navegador.
  useEffect(() => {
    const onFsChange = () => setImmersive(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const toggleFullscreen = useCallback(() => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  }, []);

  const handleClose = useCallback(() => {
    // Si se abrió en pestaña nueva, cerrarla; si no, volver al panel.
    window.close();
    if (!window.closed) window.location.href = '/admin';
  }, []);

  return (
    <div className="flex h-screen w-screen flex-col bg-neutral-900 text-white overflow-hidden">
      {/* Barra de herramientas */}
      {!immersive && (
        <header className="flex shrink-0 items-center justify-between gap-4 border-b border-white/10 bg-neutral-950/80 px-5 py-3">
          <div className="flex items-center gap-3">
            <Monitor className="h-5 w-5 text-white/70" />
            <span className="font-medium">Vista previa del tótem</span>
            <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-xs font-mono text-white/70">
              {res.w} × {res.h} · {Math.round(scale * 100)}%
            </span>
          </div>

          <div className="flex items-center gap-2">
            <label className="sr-only" htmlFor="res-select">Resolución</label>
            <select
              id="res-select"
              value={resId}
              onChange={(e) => setResId(e.target.value)}
              className="rounded-md border border-white/15 bg-neutral-800 px-3 py-1.5 text-sm outline-none focus:border-white/40"
            >
              {RESOLUTIONS.map((r) => (
                <option key={r.id} value={r.id}>{r.label}</option>
              ))}
            </select>

            <button
              onClick={toggleFullscreen}
              className="flex items-center gap-2 rounded-md border border-white/15 bg-neutral-800 px-3 py-1.5 text-sm hover:bg-neutral-700"
              title="Pantalla completa"
            >
              <Maximize className="h-4 w-4" />
              <span className="hidden sm:inline">Pantalla completa</span>
            </button>

            <button
              onClick={handleClose}
              className="flex items-center gap-2 rounded-md border border-white/15 bg-neutral-800 px-3 py-1.5 text-sm hover:bg-neutral-700"
              title="Cerrar"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </header>
      )}

      {/* Escenario */}
      <div
        ref={stageRef}
        className="relative flex flex-1 items-center justify-center overflow-hidden"
        style={{
          backgroundImage:
            'radial-gradient(circle at 50% 30%, rgba(255,255,255,0.06), transparent 60%)',
        }}
      >
        {immersive && (
          <button
            onClick={toggleFullscreen}
            className="absolute right-4 top-4 z-10 flex items-center gap-2 rounded-md border border-white/15 bg-black/50 px-3 py-1.5 text-sm text-white/80 backdrop-blur hover:bg-black/70"
            title="Salir de pantalla completa"
          >
            <Minimize className="h-4 w-4" />
          </button>
        )}

        {/* Marco tipo dispositivo, con la huella ya escalada para centrarlo */}
        <div
          className="rounded-[2.2rem] bg-black p-[10px] shadow-2xl ring-1 ring-white/10"
          style={{ width: res.w * scale, height: res.h * scale }}
        >
          <iframe
            key={res.id}
            src="/"
            title="Tótem"
            width={res.w}
            height={res.h}
            scrolling="no"
            allow="autoplay; fullscreen"
            className="block rounded-[1.6rem] border-0 bg-black"
            style={{
              transform: `scale(${scale})`,
              transformOrigin: 'top left',
            }}
          />
        </div>
      </div>
    </div>
  );
}
