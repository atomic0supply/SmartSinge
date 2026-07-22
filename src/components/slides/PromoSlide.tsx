import React from 'react';
import { Sparkles } from 'lucide-react';
import type { Promo } from '../../types/models';

/**
 * Slide de plantilla: promo del perfil a pantalla completa, tematizada con
 * las CSS vars inyectadas por el SignagePlayer.
 */
export default function PromoSlide({ promo }: { promo: Promo }) {
  return (
    <div className="relative h-full w-full overflow-hidden">
      <img src={promo.imageUrl} alt={promo.title} className="h-full w-full object-cover" />
      <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-transparent" />
      <div className="absolute inset-x-0 bottom-0 flex flex-col items-start p-16">
        <span className="mb-6 flex items-center space-x-2 rounded-full bg-accent px-6 py-2 text-xl font-semibold uppercase tracking-widest text-black/80">
          <Sparkles className="h-5 w-5" />
          <span>Promoción</span>
        </span>
        <h1
          className="text-7xl font-bold leading-tight text-white drop-shadow-xl"
          style={{ fontFamily: 'var(--heading-font)' }}
        >
          {promo.title}
        </h1>
      </div>
    </div>
  );
}
