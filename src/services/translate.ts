/**
 * Traducción con IA (Gemini) vía Cloud Function `translateContent`.
 * Solo funciona con sesión de admin (la function valida el claim).
 */
import { httpsCallable } from 'firebase/functions';
import { functions } from '../firebase';

export type TranslateContext = 'banner' | 'menu-item' | 'promo';

export interface TranslationPair {
  en: string;
  de: string;
}

/** Traduce textos es→en/de; devuelve las traducciones en el mismo orden. */
export async function translateTexts(
  texts: string[],
  context: TranslateContext,
): Promise<TranslationPair[]> {
  const callable = httpsCallable<
    { texts: string[]; context: TranslateContext },
    { translations: TranslationPair[] }
  >(functions, 'translateContent');
  const res = await callable({ texts, context });
  return res.data.translations;
}
