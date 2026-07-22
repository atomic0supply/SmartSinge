/**
 * Etiquetas de alérgenos UE-14 y tags de plato, compartidas por el tótem
 * menu-board, la carta móvil y el panel del CMS.
 */
import type { Allergen, Lang, MenuTag } from '../../types/models';

export const ALLERGEN_LABELS: Record<Allergen, { short: string; es: string; en: string; de: string }> = {
  gluten: { short: 'GL', es: 'Gluten', en: 'Gluten', de: 'Gluten' },
  crustaceans: { short: 'CR', es: 'Crustáceos', en: 'Crustaceans', de: 'Krebstiere' },
  eggs: { short: 'HU', es: 'Huevos', en: 'Eggs', de: 'Eier' },
  fish: { short: 'PE', es: 'Pescado', en: 'Fish', de: 'Fisch' },
  peanuts: { short: 'CA', es: 'Cacahuetes', en: 'Peanuts', de: 'Erdnüsse' },
  soy: { short: 'SO', es: 'Soja', en: 'Soy', de: 'Soja' },
  milk: { short: 'LA', es: 'Lácteos', en: 'Milk', de: 'Milch' },
  nuts: { short: 'FS', es: 'Frutos de cáscara', en: 'Tree nuts', de: 'Schalenfrüchte' },
  celery: { short: 'AP', es: 'Apio', en: 'Celery', de: 'Sellerie' },
  mustard: { short: 'MO', es: 'Mostaza', en: 'Mustard', de: 'Senf' },
  sesame: { short: 'SE', es: 'Sésamo', en: 'Sesame', de: 'Sesam' },
  sulphites: { short: 'SU', es: 'Sulfitos', en: 'Sulphites', de: 'Sulfite' },
  lupin: { short: 'AL', es: 'Altramuces', en: 'Lupin', de: 'Lupinen' },
  molluscs: { short: 'ML', es: 'Moluscos', en: 'Molluscs', de: 'Weichtiere' },
};

export const TAG_LABELS: Record<MenuTag, { es: string; en: string; de: string; emoji: string }> = {
  vegan: { es: 'Vegano', en: 'Vegan', de: 'Vegan', emoji: '🌱' },
  vegetarian: { es: 'Vegetariano', en: 'Vegetarian', de: 'Vegetarisch', emoji: '🥬' },
  'gluten-free': { es: 'Sin gluten', en: 'Gluten-free', de: 'Glutenfrei', emoji: '🌾' },
  spicy: { es: 'Picante', en: 'Spicy', de: 'Scharf', emoji: '🌶️' },
  'house-special': { es: 'De la casa', en: 'House special', de: 'Hausspezialität', emoji: '⭐' },
};

export const MENU_UI_TEXT: Record<Lang, { dailyMenu: string; allergens: string; scanForMobile: string; unavailable: string }> = {
  es: { dailyMenu: 'Menú del día', allergens: 'Alérgenos', scanForMobile: 'Escanea para ver la carta en tu móvil', unavailable: 'Agotado' },
  en: { dailyMenu: 'Menu of the day', allergens: 'Allergens', scanForMobile: 'Scan to view the menu on your phone', unavailable: 'Sold out' },
  de: { dailyMenu: 'Tagesmenü', allergens: 'Allergene', scanForMobile: 'Scannen und Speisekarte auf dem Handy ansehen', unavailable: 'Ausverkauft' },
};
