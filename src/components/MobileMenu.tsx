import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Loader2, UtensilsCrossed } from 'lucide-react';
import { formatPrice, subscribeMenu } from '../services/menus';
import { track } from '../services/analytics';
import { ALLERGEN_LABELS, MENU_UI_TEXT, TAG_LABELS } from './menu/labels';
import type { Lang, Menu } from '../types/models';

const LANGS: { code: Lang; flag: string; label: string }[] = [
  { code: 'es', flag: '🇪🇸', label: 'Español' },
  { code: 'en', flag: '🇬🇧', label: 'English' },
  { code: 'de', flag: '🇩🇪', label: 'Deutsch' },
];

/**
 * Carta pública para móvil (`/m/:menuId`), destino del QR del menu-board.
 * Scroll normal, selector de idioma es/en/de y leyenda de alérgenos.
 */
export default function MobileMenu() {
  const { menuId } = useParams<{ menuId: string }>();
  const [menu, setMenu] = useState<Menu | null | undefined>(undefined);
  const [lang, setLang] = useState<Lang>('es');

  useEffect(() => {
    if (!menuId) return;
    track('mobile_menu_view', { menuId });
    return subscribeMenu(menuId, (m) => setMenu(m));
  }, [menuId]);

  const ui = MENU_UI_TEXT[lang];
  const today = new Date().toISOString().split('T')[0];
  const daily = menu?.daily && (!menu.daily.validDate || menu.daily.validDate === today) ? menu.daily : null;

  if (menu === undefined) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-stone-50 text-stone-400">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  if (menu === null) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-stone-50 px-6 text-center text-stone-500">
        <UtensilsCrossed className="mb-4 h-10 w-10" />
        <p className="text-lg">Esta carta ya no está disponible.</p>
      </div>
    );
  }

  // Alérgenos presentes en la carta, para la leyenda del pie.
  const usedAllergens = Array.from(
    new Set(menu.categories.flatMap((c) => c.items.filter((i) => i.available).flatMap((i) => i.allergens))),
  );

  return (
    // h-screen + overflow-y-auto: el CSS global de kiosco bloquea el scroll del
    // body, así que la carta hace scroll en su propio contenedor.
    <div className="h-screen touch-auto select-text overflow-y-auto bg-stone-50 pb-16 text-stone-900">
      {/* Cabecera + idioma */}
      <div className="sticky top-0 z-10 border-b border-stone-200 bg-stone-50/95 px-5 py-4 backdrop-blur">
        <div className="flex items-center justify-between">
          <h1 className="font-serif text-2xl font-bold">{menu.name}</h1>
          <div className="flex space-x-1">
            {LANGS.map((l) => (
              <button
                key={l.code}
                onClick={() => setLang(l.code)}
                className={`rounded-full px-2.5 py-1.5 text-xl transition-all ${
                  lang === l.code ? 'bg-stone-900/10 scale-110' : 'opacity-50'
                }`}
                title={l.label}
              >
                {l.flag}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-lg px-5">
        {/* Menú del día */}
        {daily && (
          <div className="mt-6 rounded-2xl border-2 border-amber-400 bg-white p-5 shadow-sm">
            <div className="flex items-baseline justify-between">
              <h2 className="font-serif text-xl font-bold">{daily.title[lang] || ui.dailyMenu}</h2>
              <span className="text-xl font-bold text-amber-600">{formatPrice(daily.price)}</span>
            </div>
            <div className="mt-3 space-y-1.5">
              {daily.courses.map((course, i) => (
                <p key={i} className="text-sm">
                  <span className="font-semibold">{course.label[lang]}:</span>{' '}
                  <span className="text-stone-500">
                    {course.options.map((o) => o[lang]).filter(Boolean).join(' · ')}
                  </span>
                </p>
              ))}
            </div>
          </div>
        )}

        {/* Categorías */}
        {menu.categories.map((category) => {
          const items = category.items.filter((i) => i.available);
          if (items.length === 0) return null;
          return (
            <div key={category.id} className="mt-8">
              <h2 className="mb-3 font-serif text-xl font-bold text-stone-800">{category.name[lang]}</h2>
              <div className="space-y-3">
                {items.map((item) => (
                  <div key={item.id} className="rounded-xl bg-white p-4 shadow-sm">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="font-medium">
                          {item.name[lang]}
                          {item.tags.map((t) => (
                            <span key={t} className="ml-1.5" title={TAG_LABELS[t][lang]}>
                              {TAG_LABELS[t].emoji}
                            </span>
                          ))}
                        </p>
                        {item.description?.[lang] && (
                          <p className="mt-0.5 text-sm text-stone-500">{item.description[lang]}</p>
                        )}
                        {item.allergens.length > 0 && (
                          <p className="mt-1.5 flex flex-wrap gap-1">
                            {item.allergens.map((a) => (
                              <span
                                key={a}
                                className="rounded-full border border-stone-300 px-1.5 py-0.5 text-[10px] font-bold uppercase text-stone-500"
                              >
                                {ALLERGEN_LABELS[a].short}
                              </span>
                            ))}
                          </p>
                        )}
                      </div>
                      <span className="shrink-0 font-semibold">
                        {formatPrice(item.price)}
                        {item.priceSuffix && <span className="ml-1 text-xs text-stone-400">{item.priceSuffix}</span>}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          );
        })}

        {/* Leyenda de alérgenos */}
        {usedAllergens.length > 0 && (
          <div className="mt-10 rounded-xl bg-stone-100 p-4">
            <h3 className="mb-2 text-sm font-bold uppercase tracking-wide text-stone-500">{ui.allergens}</h3>
            <div className="grid grid-cols-2 gap-x-4 gap-y-1">
              {usedAllergens.map((a) => (
                <p key={a} className="text-xs text-stone-500">
                  <span className="font-bold">{ALLERGEN_LABELS[a].short}</span> — {ALLERGEN_LABELS[a][lang]}
                </p>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
