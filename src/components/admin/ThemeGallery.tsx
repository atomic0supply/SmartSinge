import React from 'react';
import { Check } from 'lucide-react';
import { THEME_PRESETS } from '../../themes/presets';
import { useAllThemeFonts } from '../../themes/useFontLoader';
import type { ThemePreset } from '../../types/models';

/**
 * Galería de presets de tema con mini-preview de tótem. El preview se pinta
 * con los propios tokens del preset (mismos colores/tipografías que verá el
 * cliente en su pantalla).
 */

function ThemeCard({
  preset,
  selected,
  onSelect,
}: {
  preset: ThemePreset;
  selected: boolean;
  onSelect?: (themeId: string) => void;
}) {
  const t = preset.tokens;
  return (
    <button
      type="button"
      onClick={() => onSelect?.(preset.id)}
      className={`group relative flex flex-col overflow-hidden rounded-xl border-2 bg-white text-left shadow-sm transition-all ${
        selected ? 'border-blue-600 ring-2 ring-blue-200' : 'border-gray-200 hover:border-gray-400'
      } ${onSelect ? 'cursor-pointer' : 'cursor-default'}`}
    >
      {/* Mini tótem 9:16 */}
      <div className="flex justify-center py-4" style={{ backgroundColor: t.bgBase }}>
        <div
          className="flex h-44 w-[99px] flex-col overflow-hidden shadow-md"
          style={{
            backgroundColor: t.bgBase,
            borderRadius: `calc(${t.borderRadius} / 2.5)`,
            fontFamily: t.fontFamily,
          }}
        >
          {/* Cabecera */}
          <div
            className="flex h-8 shrink-0 items-center justify-center"
            style={{ backgroundColor: t.primaryColor }}
          >
            <span
              className="text-[9px] font-semibold tracking-wide"
              style={{ color: t.bgSurface, fontFamily: t.headingFontFamily }}
            >
              {preset.name}
            </span>
          </div>
          {/* Tarjetas de contenido */}
          <div className="flex grow flex-col justify-center space-y-1.5 px-2">
            <div
              className="h-9 w-full p-1.5"
              style={{ backgroundColor: t.bgSurface, borderRadius: `calc(${t.borderRadius} / 4)` }}
            >
              <div className="h-1.5 w-3/4 rounded-full" style={{ backgroundColor: t.textMain, opacity: 0.85 }} />
              <div className="mt-1 h-1 w-1/2 rounded-full" style={{ backgroundColor: t.textMuted }} />
            </div>
            <div className="flex space-x-1.5">
              <div
                className="h-7 flex-1"
                style={{ backgroundColor: t.bgSurface, borderRadius: `calc(${t.borderRadius} / 4)` }}
              />
              <div
                className="h-7 flex-1"
                style={{ backgroundColor: t.accentColor, borderRadius: `calc(${t.borderRadius} / 4)` }}
              />
            </div>
          </div>
          {/* Pie */}
          <div className="flex h-5 shrink-0 items-center justify-center space-x-1" style={{ backgroundColor: t.primaryColor }}>
            <div className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: t.accentColor }} />
            <div className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: t.bgSurface, opacity: 0.6 }} />
          </div>
        </div>
      </div>

      {/* Nombre + descripción */}
      <div className="border-t border-gray-100 p-3">
        <div className="flex items-center justify-between">
          <h3 className="font-semibold text-gray-900">{preset.name}</h3>
          {selected && (
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-blue-600 text-white">
              <Check className="h-3 w-3" />
            </span>
          )}
        </div>
        <p className="mt-0.5 text-xs text-gray-500">{preset.description}</p>
        {/* Paleta */}
        <div className="mt-2 flex space-x-1">
          {[t.primaryColor, t.accentColor, t.bgBase, t.bgSurface, t.textMain].map((c, i) => (
            <span key={i} className="h-4 w-4 rounded-full border border-black/10" style={{ backgroundColor: c }} />
          ))}
        </div>
      </div>
    </button>
  );
}

interface ThemeGalleryProps {
  /** themeId seleccionado ('custom' = ninguno resaltado). */
  selectedId?: string;
  /** Si se pasa, las tarjetas son clicables y aplican el tema. */
  onSelect?: (themeId: string) => void;
}

export default function ThemeGallery({ selectedId, onSelect }: ThemeGalleryProps) {
  useAllThemeFonts();
  return (
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
      {THEME_PRESETS.map((preset) => (
        <ThemeCard
          key={preset.id}
          preset={preset}
          selected={selectedId === preset.id}
          onSelect={onSelect}
        />
      ))}
    </div>
  );
}
