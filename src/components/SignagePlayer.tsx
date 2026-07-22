import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ListVideo } from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import { subscribePlaylist } from '../services/playlists';
import { matchesTimeSlot } from '../services/timeSlot';
import { resolveTheme, themeToCssVars } from '../themes/applyTheme';
import { useFontLoader } from '../themes/useFontLoader';
import PromoSlide from './slides/PromoSlide';
import AgendaSlide from './slides/AgendaSlide';
import WeatherClockSlide from './slides/WeatherClockSlide';
import MenuSummarySlide from './slides/MenuSummarySlide';
import type { Playlist, Screen, Slide, SlideTransition } from '../types/models';

/** Duración mínima/por defecto de una slide (segundos). */
const MIN_SLIDE_SEC = 3;
const DEFAULT_SLIDE_SEC = 10;
/** Tope de seguridad para vídeos que nunca disparan onEnded (red caída…). */
const VIDEO_SAFETY_SEC = 300;
/** Hora local de la recarga diaria del kiosk (purga memoria del navegador). */
const DAILY_RELOAD_HOUR = 4;

/** Variants de framer-motion por transición configurada en la playlist. */
const TRANSITION_VARIANTS = {
  fade: { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 } },
  slide: { initial: { x: '100%' }, animate: { x: 0 }, exit: { x: '-100%' } },
  zoom: { initial: { opacity: 0, scale: 1.08 }, animate: { opacity: 1, scale: 1 }, exit: { opacity: 0, scale: 0.96 } },
  kenburns: { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 } },
} satisfies Record<SlideTransition, { initial: unknown; animate: unknown; exit: unknown }>;

/** ¿Tiene la slide todo lo necesario para renderizarse? */
function isRenderable(slide: Slide): boolean {
  switch (slide.type) {
    case 'image':
    case 'video':
      return !!slide.url;
    case 'promo':
      return !!slide.promoId;
    case 'menu-summary':
      return !!slide.menuId;
    default:
      return true;
  }
}

function slideDurationMs(slide: Slide): number {
  return Math.max(MIN_SLIDE_SEC, slide.durationSec || DEFAULT_SLIDE_SEC) * 1000;
}

function StandbyScreen({ screen }: { screen: Screen }) {
  return (
    <div className="flex h-full w-full flex-col items-center justify-center bg-bg-base text-center text-text-main">
      <ListVideo className="mb-6 h-16 w-16 text-text-muted" />
      <p className="text-3xl text-text-muted">{screen.name}</p>
      <h1 className="mt-2 text-4xl font-bold" style={{ fontFamily: 'var(--heading-font)' }}>
        Sin playlist asignada
      </h1>
      <p className="mt-4 max-w-md text-xl text-text-muted">
        Asigna una playlist a esta pantalla desde el panel de administración.
      </p>
    </div>
  );
}

/**
 * Player del modo signage-loop (totems de animación, sin táctil): reproduce en
 * bucle las slides de la playlist asignada a la pantalla, filtradas por franja
 * horaria, con la transición configurada. Se actualiza en vivo al editar la
 * playlist en el CMS (onSnapshot).
 */
export default function SignagePlayer({ screen }: { screen: Screen }) {
  const { state } = useAppContext();
  const theme = resolveTheme(screen, state.tokens);
  useFontLoader(screen.themeId);

  // --- Playlist en tiempo real -------------------------------------------
  const [playlist, setPlaylist] = useState<Playlist | null>(null);
  useEffect(() => {
    if (!screen.playlistId) {
      setPlaylist(null);
      return;
    }
    return subscribePlaylist(screen.playlistId, setPlaylist);
  }, [screen.playlistId]);

  // --- Franja horaria: re-evaluada cada minuto ---------------------------
  const [minuteTick, setMinuteTick] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setMinuteTick((n) => n + 1), 60_000);
    return () => clearInterval(timer);
  }, []);

  const slides = useMemo(
    () => (playlist?.slides ?? []).filter((s) => matchesTimeSlot(s.timeSlot) && isRenderable(s)),
    // minuteTick fuerza el refiltrado al cambiar de franja
    [playlist, minuteTick], // eslint-disable-line react-hooks/exhaustive-deps
  );

  // --- Avance del carrusel ------------------------------------------------
  const [index, setIndex] = useState(0);
  useEffect(() => setIndex(0), [playlist?.id]);

  const safeIndex = slides.length > 0 ? index % slides.length : 0;
  const current: Slide | null = slides.length > 0 ? slides[safeIndex] : null;

  const advance = useCallback(() => {
    setIndex((i) => i + 1);
  }, []);

  // Temporizador de la slide actual (los vídeos avanzan con onEnded, con tope
  // de seguridad por si nunca llega).
  useEffect(() => {
    if (!current) return;
    const ms = current.type === 'video' ? VIDEO_SAFETY_SEC * 1000 : slideDurationMs(current);
    const timer = setTimeout(advance, ms);
    return () => clearTimeout(timer);
  }, [current?.id, safeIndex, advance]); // eslint-disable-line react-hooks/exhaustive-deps

  // Precarga de la siguiente imagen para transiciones sin parpadeo.
  useEffect(() => {
    if (slides.length < 2) return;
    const next = slides[(safeIndex + 1) % slides.length];
    const url = next.type === 'image' ? next.url
      : next.type === 'promo' ? state.promos.find((p) => p.id === next.promoId)?.imageUrl
      : undefined;
    if (url) {
      const img = new Image();
      img.src = url;
    }
  }, [safeIndex, slides, state.promos]);

  // Watchdog: recarga diaria a las 04:00 para purgar memoria del navegador.
  useEffect(() => {
    const now = new Date();
    const reloadAt = new Date(now);
    reloadAt.setHours(DAILY_RELOAD_HOUR, 0, 0, 0);
    if (reloadAt <= now) reloadAt.setDate(reloadAt.getDate() + 1);
    const timer = setTimeout(() => window.location.reload(), reloadAt.getTime() - now.getTime());
    return () => clearTimeout(timer);
  }, []);

  const renderSlide = (slide: Slide): React.ReactNode => {
    switch (slide.type) {
      case 'image': {
        const useKenburns = slide.kenburns || playlist?.transition === 'kenburns';
        return useKenburns ? (
          <motion.img
            src={slide.url}
            alt=""
            className="h-full w-full object-cover"
            initial={{ scale: 1 }}
            animate={{ scale: 1.08 }}
            transition={{ duration: slideDurationMs(slide) / 1000, ease: 'linear' }}
          />
        ) : (
          <img src={slide.url} alt="" className="h-full w-full object-cover" />
        );
      }
      case 'video':
        return (
          <video
            src={slide.url}
            autoPlay
            muted={slide.muted !== false}
            playsInline
            onEnded={advance}
            onError={advance}
            className="h-full w-full object-cover"
          />
        );
      case 'promo': {
        const promo = state.promos.find((p) => p.id === slide.promoId);
        return promo ? <PromoSlide promo={promo} /> : null;
      }
      case 'agenda':
        return <AgendaSlide />;
      case 'weather-clock':
        return <WeatherClockSlide />;
      case 'menu-summary':
        return slide.menuId ? <MenuSummarySlide menuId={slide.menuId} /> : null;
      default:
        return null;
    }
  };

  const isLandscape = screen.orientation === 'landscape';
  const variants = TRANSITION_VARIANTS[playlist?.transition ?? 'fade'];

  return (
    <div className="flex h-full min-h-screen w-full cursor-none items-center justify-center bg-black">
      <div
        className={`relative h-full w-full overflow-hidden bg-bg-base ${
          isLandscape ? 'max-h-[1080px] max-w-[1920px]' : 'max-h-[1920px] max-w-[1080px]'
        }`}
        style={{ ...themeToCssVars(theme), aspectRatio: isLandscape ? '16/9' : '9/16' }}
      >
        {!current ? (
          <StandbyScreen screen={screen} />
        ) : (
          /* Sin mode="wait": la slide nueva monta sin esperar a que termine la
             animación de salida (las slides son absolutas → crossfade real y
             el loop no puede quedarse bloqueado en una transición). */
          <AnimatePresence>
            <motion.div
              key={`${current.id}-${safeIndex}`}
              initial={variants.initial}
              animate={variants.animate}
              exit={variants.exit}
              transition={{ duration: 0.8, ease: 'easeInOut' }}
              className="absolute inset-0"
            >
              {renderSlide(current)}
            </motion.div>
          </AnimatePresence>
        )}
      </div>
    </div>
  );
}
