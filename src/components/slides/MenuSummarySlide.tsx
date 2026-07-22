import React, { useEffect, useState } from 'react';
import { UtensilsCrossed } from 'lucide-react';
import { formatPrice, subscribeMenu } from '../../services/menus';
import type { Menu, MenuItem } from '../../types/models';

const MAX_ITEMS = 6;

/**
 * Slide de plantilla para el signage-loop: resumen de una carta (destacados
 * de la casa o primeros platos disponibles), tematizada.
 */
export default function MenuSummarySlide({ menuId }: { menuId: string }) {
  const [menu, setMenu] = useState<Menu | null>(null);

  useEffect(() => subscribeMenu(menuId, setMenu), [menuId]);

  if (!menu) return null;

  const available = menu.categories.flatMap((c) => c.items.filter((i) => i.available));
  const specials = available.filter((i) => i.tags.includes('house-special'));
  const items: MenuItem[] = (specials.length >= 3 ? specials : available).slice(0, MAX_ITEMS);

  return (
    <div className="flex h-full w-full flex-col bg-bg-base px-16 py-20 text-text-main">
      <div className="mb-12 flex flex-col items-center text-center">
        <div className="mb-5 flex h-20 w-20 items-center justify-center rounded-full bg-primary text-white">
          <UtensilsCrossed className="h-10 w-10" />
        </div>
        <h1 className="text-6xl font-bold" style={{ fontFamily: 'var(--heading-font)' }}>
          {menu.name}
        </h1>
        <div className="mt-5 h-1 w-28 rounded-full bg-accent" />
      </div>

      <div className="flex grow flex-col justify-center space-y-7">
        {items.map((item) => (
          <div key={item.id} className="flex items-baseline">
            <span className="min-w-0 truncate text-4xl font-medium">{item.name.es}</span>
            <div className="mx-5 grow border-b-2 border-dotted border-text-muted/40" />
            <span className="shrink-0 text-4xl font-semibold text-primary">{formatPrice(item.price)}</span>
          </div>
        ))}
      </div>

      <p className="mt-10 text-center text-2xl text-text-muted">
        Consulta la carta completa en el tótem o escaneando el QR
      </p>
    </div>
  );
}
