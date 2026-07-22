import React, { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { QRCodeSVG } from 'qrcode.react';
import { UtensilsCrossed } from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import { formatPrice, resolveActiveMenuId, subscribeMenu } from '../services/menus';
import { resolveTheme, themeToCssVars } from '../themes/applyTheme';
import { useFontLoader } from '../themes/useFontLoader';
import { ALLERGEN_LABELS, MENU_UI_TEXT, TAG_LABELS } from './menu/labels';
import type { Menu, MenuCategory, MenuItem, Screen } from '../types/models';

/** Segundos por página cuando la carta no cabe en una. */
const PAGE_ROTATE_SEC = 14;
/** Hora local de la recarga diaria del kiosk. */
const DAILY_RELOAD_HOUR = 4;

/**
 * Paginación por "unidades de altura" estimadas: cabecera de categoría = 2,
 * plato = 1 (2 si tiene descripción). Determinista y suficiente para cartas
 * reales; el ajuste fino se hace con la capacidad por orientación.
 */
interface MenuPage {
  categories: { category: MenuCategory; items: MenuItem[]; continued: boolean }[];
}

function paginate(categories: MenuCategory[], capacity: number): MenuPage[] {
  const pages: MenuPage[] = [];
  let page: MenuPage = { categories: [] };
  let used = 0;

  const pushPage = () => {
    if (page.categories.length > 0) pages.push(page);
    page = { categories: [] };
    used = 0;
  };

  for (const category of categories) {
    const items = category.items.filter((i) => i.available);
    if (items.length === 0) continue;
    let continued = false;
    let pending = [...items];
    while (pending.length > 0) {
      if (used >= capacity - 2) pushPage();
      used += 2; // cabecera de categoría
      const chunk: MenuItem[] = [];
      while (pending.length > 0) {
        const cost = pending[0].description?.es ? 2 : 1;
        if (used + cost > capacity) break;
        used += cost;
        chunk.push(pending.shift()!);
      }
      if (chunk.length === 0) {
        // Ni un plato cabe (capacity mínima): fuerza uno para avanzar.
        chunk.push(pending.shift()!);
      }
      page.categories.push({ category, items: chunk, continued });
      continued = true;
      if (pending.length > 0) pushPage();
    }
  }
  pushPage();
  return pages;
}

function AllergenBadges({ item }: { item: MenuItem }) {
  if (item.allergens.length === 0 && item.tags.length === 0) return null;
  return (
    <span className="ml-3 inline-flex flex-wrap items-center gap-1 align-middle">
      {item.tags.map((tag) => (
        <span key={tag} className="text-xl" title={TAG_LABELS[tag].es}>
          {TAG_LABELS[tag].emoji}
        </span>
      ))}
      {item.allergens.map((a) => (
        <span
          key={a}
          className="inline-flex h-6 items-center rounded-full border border-current px-1.5 text-[11px] font-bold uppercase text-text-muted"
          title={ALLERGEN_LABELS[a].es}
        >
          {ALLERGEN_LABELS[a].short}
        </span>
      ))}
    </span>
  );
}

/**
 * Player del modo menu-board: carta vertical elegante con menú del día,
 * paginación automática, carta por franja horaria y QR a la versión móvil.
 * Los platos marcados como agotados en el CMS desaparecen en tiempo real.
 */
export default function MenuBoardPlayer({ screen }: { screen: Screen }) {
  const { state } = useAppContext();
  const theme = resolveTheme(screen, state.tokens);
  useFontLoader(screen.themeId);

  // Reevaluar franja horaria cada minuto.
  const [now, setNow] = useState(new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(timer);
  }, []);

  const activeMenuId = resolveActiveMenuId(screen.menuSchedule, now);

  const [menu, setMenu] = useState<Menu | null>(null);
  useEffect(() => {
    if (!activeMenuId) {
      setMenu(null);
      return;
    }
    return subscribeMenu(activeMenuId, setMenu);
  }, [activeMenuId]);

  // Menú del día visible solo si validDate está vacío o es hoy.
  const today = now.toISOString().split('T')[0];
  const daily = menu?.daily && (!menu.daily.validDate || menu.daily.validDate === today) ? menu.daily : null;

  const isLandscape = screen.orientation === 'landscape';
  const capacity = isLandscape ? 14 : daily ? 16 : 22;

  const pages = useMemo(
    () => (menu ? paginate(menu.categories, capacity) : []),
    [menu, capacity],
  );

  const [pageIndex, setPageIndex] = useState(0);
  useEffect(() => setPageIndex(0), [activeMenuId, pages.length]);
  useEffect(() => {
    if (pages.length <= 1) return;
    const timer = setInterval(() => setPageIndex((p) => (p + 1) % pages.length), PAGE_ROTATE_SEC * 1000);
    return () => clearInterval(timer);
  }, [pages.length]);

  // Watchdog: recarga diaria para purgar memoria del navegador del kiosk.
  useEffect(() => {
    const start = new Date();
    const reloadAt = new Date(start);
    reloadAt.setHours(DAILY_RELOAD_HOUR, 0, 0, 0);
    if (reloadAt <= start) reloadAt.setDate(reloadAt.getDate() + 1);
    const timer = setTimeout(() => window.location.reload(), reloadAt.getTime() - start.getTime());
    return () => clearTimeout(timer);
  }, []);

  const page = pages.length > 0 ? pages[pageIndex % pages.length] : null;
  const mobileUrl = activeMenuId ? `${window.location.origin}/m/${activeMenuId}` : null;
  const ui = MENU_UI_TEXT.es;

  return (
    <div className="flex h-full min-h-screen w-full cursor-none items-center justify-center bg-black">
      <div
        className={`relative flex h-full w-full flex-col overflow-hidden bg-bg-base text-text-main ${
          isLandscape ? 'max-h-[1080px] max-w-[1920px]' : 'max-h-[1920px] max-w-[1080px]'
        }`}
        style={{ ...themeToCssVars(theme), aspectRatio: isLandscape ? '16/9' : '9/16' }}
      >
        {/* Cabecera */}
        <div className="flex shrink-0 flex-col items-center px-12 pb-6 pt-12 text-center">
          {state.hotelInfo.logoUrl.startsWith('http') ? (
            <img src={state.hotelInfo.logoUrl} alt="Logo" className="max-h-20 object-contain" />
          ) : (
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary text-3xl text-white">
              <UtensilsCrossed className="h-8 w-8" />
            </div>
          )}
          <h1 className="mt-4 text-6xl font-bold tracking-wide" style={{ fontFamily: 'var(--heading-font)' }}>
            {state.hotelLocation.name}
          </h1>
          <div className="mt-4 h-1 w-32 rounded-full bg-accent" />
        </div>

        {/* Cuerpo */}
        <div className="relative min-h-0 grow px-14">
          {!menu ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <UtensilsCrossed className="mb-6 h-16 w-16 text-text-muted" />
              <p className="text-3xl text-text-muted">
                {activeMenuId
                  ? 'Cargando la carta…'
                  : 'Asigna una carta a esta pantalla desde el panel de administración.'}
              </p>
            </div>
          ) : (
            <AnimatePresence mode="wait">
              <motion.div
                key={`${menu.id}-${pageIndex}`}
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -24 }}
                transition={{ duration: 0.6 }}
                className="flex h-full flex-col"
              >
                {/* Menú del día (solo primera página) */}
                {daily && pageIndex === 0 && (
                  <div
                    className="mb-8 shrink-0 border-2 border-accent bg-bg-surface p-8"
                    style={{ borderRadius: 'var(--border-radius)' }}
                  >
                    <div className="flex items-baseline justify-between">
                      <h2 className="text-4xl font-bold text-primary" style={{ fontFamily: 'var(--heading-font)' }}>
                        {daily.title.es || ui.dailyMenu}
                      </h2>
                      <span className="text-4xl font-bold text-accent">{formatPrice(daily.price)}</span>
                    </div>
                    <div className="mt-4 space-y-2">
                      {daily.courses.map((course, i) => (
                        <p key={i} className="text-2xl">
                          <span className="font-semibold">{course.label.es}:</span>{' '}
                          <span className="text-text-muted">
                            {course.options.map((o) => o.es).filter(Boolean).join(' · ')}
                          </span>
                        </p>
                      ))}
                    </div>
                  </div>
                )}

                {/* Categorías de la página */}
                <div className="min-h-0 grow space-y-8 overflow-hidden">
                  {page?.categories.map(({ category, items, continued }) => (
                    <div key={`${category.id}-${continued}`}>
                      <h2
                        className="mb-4 text-4xl font-bold text-primary"
                        style={{ fontFamily: 'var(--heading-font)' }}
                      >
                        {category.name.es}
                        {continued && <span className="ml-3 text-2xl font-normal text-text-muted">(cont.)</span>}
                      </h2>
                      <div className="space-y-3">
                        {items.map((item) => (
                          <div key={item.id} className="flex items-baseline">
                            <div className="min-w-0">
                              <span className="text-3xl font-medium">{item.name.es}</span>
                              <AllergenBadges item={item} />
                              {item.description?.es && (
                                <p className="mt-0.5 text-xl text-text-muted">{item.description.es}</p>
                              )}
                            </div>
                            <div className="mx-4 grow border-b-2 border-dotted border-text-muted/40" />
                            <span className="shrink-0 text-3xl font-semibold text-primary">
                              {formatPrice(item.price)}
                              {item.priceSuffix && (
                                <span className="ml-1 text-xl text-text-muted">{item.priceSuffix}</span>
                              )}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </motion.div>
            </AnimatePresence>
          )}
        </div>

        {/* Pie: QR + paginación */}
        <div className="flex shrink-0 items-center justify-between px-14 pb-10 pt-6">
          {mobileUrl ? (
            <div className="flex items-center space-x-5">
              <div className="rounded-xl bg-white p-3 shadow-md">
                <QRCodeSVG value={mobileUrl} size={96} />
              </div>
              <p className="max-w-56 text-xl leading-snug text-text-muted">{ui.scanForMobile}</p>
            </div>
          ) : (
            <div />
          )}
          {pages.length > 1 && (
            <div className="flex items-center space-x-2">
              {pages.map((_, i) => (
                <span
                  key={i}
                  className={`h-3 rounded-full transition-all ${
                    i === pageIndex % pages.length ? 'w-10 bg-primary' : 'w-3 bg-text-muted/40'
                  }`}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
