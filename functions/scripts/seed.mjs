/**
 * Siembra el contenido inicial del CMS en Firestore.
 *
 * Escribe un documento "main" en cada colección (content, marketing, animation,
 * environment) con datos de ejemplo. A partir de ahí, el panel de admin es la
 * fuente de verdad. Usa firebase-admin, por lo que ignora las reglas de
 * seguridad (no requiere estar autenticado como admin).
 *
 * Uso contra el EMULADOR (recomendado para desarrollo):
 *   1) En una terminal:  firebase emulators:start
 *   2) En otra:          $env:FIRESTORE_EMULATOR_HOST="127.0.0.1:8080"; node scripts/seed.mjs
 *      (bash:            FIRESTORE_EMULATOR_HOST=127.0.0.1:8080 node scripts/seed.mjs)
 *
 * Uso contra PRODUCCIÓN (requiere credenciales de servicio):
 *   $env:GOOGLE_APPLICATION_CREDENTIALS="ruta/serviceAccount.json"; node scripts/seed.mjs
 *
 * Crear además un admin de prueba (recomendado en el emulador para probar login):
 *   $env:SEED_ADMIN_EMAIL="admin@hotel.com"; $env:SEED_ADMIN_PASSWORD="test1234"; node scripts/seed.mjs
 */
import { initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { getAuth } from 'firebase-admin/auth';

const projectId = process.env.GCLOUD_PROJECT || 'smartsinge';
initializeApp({ projectId });
const db = getFirestore();

const today = new Date().toISOString().split('T')[0];

const content = {
  tokens: {
    primaryColor: '#5A5A40',
    accentColor: '#C2A888',
    bgBase: '#F8F5F2',
    bgSurface: '#FDFCFB',
    textMain: '#2D2926',
    borderRadius: '24px',
    fontFamily: '"Playfair Display", serif',
  },
  hotelLocation: {
    name: 'Grand Horizon Resort',
    zipCode: '07015',
    coordinates: '39.5696,-2.6502',
    airportCode: 'PMI',
    municipioCode: '07040',
  },
  hotelInfo: {
    description:
      'Experimente el lujo en estado puro. Nuestro resort ofrece experiencias inolvidables, combinando vistas espectaculares con un servicio de clase mundial para que sus vacaciones sean simplemente perfectas.',
    logoUrl: 'H',
    totemBgUrl: 'https://images.unsplash.com/photo-1522798514-97ceb8c4f1c8?w=1080&q=80',
    heroImageUrl: 'https://images.unsplash.com/photo-1582719508461-905c673771fd?w=800&q=80',
    screensaverMedia: [
      { id: '1', type: 'video', url: 'https://cdn.coverr.co/videos/coverr-waves-crashing-on-the-beach-6169/1080p.mp4' },
      { id: '2', type: 'image', url: 'https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&q=80&w=1080' },
    ],
  },
  facilities: [
    { id: '1', title: 'Piscinas Infinity', description: 'Disfrute de nuestras dos piscinas panorámicas con vistas al mar mediterráneo.', imageUrl: 'https://images.unsplash.com/photo-1576013551627-0cc20b96c2a7?w=800&q=80', schedule: '08:00 - 20:00' },
    { id: '2', title: 'Spa & Wellness', description: 'Renueve cuerpo y mente con nuestros tratamientos exclusivos y circuito de hidroterapia.', imageUrl: 'https://images.unsplash.com/photo-1540555700885-0b44b62db415?w=800&q=80', schedule: '10:00 - 21:00' },
    { id: '3', title: 'Centro Gastronómico', description: '3 restaurantes temáticos y 2 bares con la mejor selección de cócteles.', imageUrl: 'https://images.unsplash.com/photo-1414235077428-338988a2e8c0?w=800&q=80', schedule: '07:30 - 23:30' },
  ],
};

const marketing = {
  promos: [
    { id: '1', title: 'Desayuno Buffet', timeSlot: 'morning', weatherContext: 'any', imageUrl: 'https://images.unsplash.com/photo-1544620347-c4fd4a3d5957?w=800&q=80', active: true },
    { id: '2', title: 'Spa 2x1', timeSlot: 'all', weatherContext: 'rainy', imageUrl: 'https://images.unsplash.com/photo-1544161515-4ab6ce6db874?w=800&q=80', active: true },
    { id: '3', title: 'Cena Degustación', timeSlot: 'night', weatherContext: 'any', imageUrl: 'https://images.unsplash.com/photo-1414235077428-338988a2e8c0?w=800&q=80', active: true },
    { id: '4', title: 'Sol y Piscina - Cócteles 2x1', timeSlot: 'afternoon', weatherContext: 'sunny', imageUrl: 'https://images.unsplash.com/photo-1576013551627-0cc20b96c2a7?w=800&q=80', active: true },
  ],
  activeBanner: null,
};

const animation = {
  agenda: [
    { id: '1', title: 'Yoga Matinal', time: '08:00', date: today, type: 'Deporte', location: 'Piscina' },
    { id: '2', title: 'Kids Club', time: '10:00', date: today, type: 'Niños', location: 'Miniclub' },
    { id: '3', title: 'Música en Vivo', time: '20:00', date: today, type: 'Entretenimiento', location: 'Lobby Bar' },
  ],
};

const environment = {
  environment: {
    mapCenter: [39.5696, -2.6502],
    mapZoom: 13,
    mapColor: 'light_all',
    pois: [
      { id: '1', name: 'Playa Cala Mayor', description: 'Playa de arena dorada a 5 mins', type: 'beach', lat: 39.552, lng: 2.605 },
      { id: '2', name: 'Castillo de Bellver', description: 'Castillo histórico con vistas pano', type: 'monument', lat: 39.563, lng: 2.620 },
    ],
  },
  sustainability: {
    title: 'Nuestro Compromiso Verde',
    description: 'En Grand Horizon nos enorgullece liderar iniciativas sostenibles que protegen nuestro maravilloso entorno.',
    metrics: [
      { id: '1', title: 'Plástico de 1 solo uso', value: '0%', icon: 'recycle' },
      { id: '2', title: 'Energía Solar Generada', value: '450 MWh', icon: 'sun' },
      { id: '3', title: 'Ahorro de Agua', value: '30%', icon: 'droplet' },
    ],
  },
};

/**
 * Crea (o actualiza) un usuario admin de prueba: lo registra en Auth, le asigna
 * el custom claim `admin: true` y escribe su doc en `admins/{uid}`.
 * Solo se ejecuta si SEED_ADMIN_EMAIL y SEED_ADMIN_PASSWORD están definidos.
 */
async function seedAdmin() {
  const email = process.env.SEED_ADMIN_EMAIL;
  const password = process.env.SEED_ADMIN_PASSWORD;
  if (!email || !password) return;

  const auth = getAuth();
  let user;
  try {
    user = await auth.getUserByEmail(email);
  } catch {
    user = await auth.createUser({ email, password });
  }
  await auth.setCustomUserClaims(user.uid, { admin: true });
  await db.collection('admins').doc(user.uid).set({
    email,
    grantedAt: new Date().toISOString(),
    grantedBy: 'seed',
  });
  console.log(`✔ Admin de prueba listo: ${email} (uid ${user.uid})`);
}

const lt = (es, en, de) => ({ es, en, de });

/** Carta de demo con 3 idiomas, alérgenos UE y menú del día. */
const demoMenu = {
  orgId: 'default',
  name: 'Carta Terraza',
  currency: 'EUR',
  daily: {
    title: lt('Menú del día', 'Menu of the day', 'Tagesmenü'),
    price: 1650,
    courses: [
      { label: lt('Primero', 'Starter', 'Vorspeise'), options: [lt('Trampó mallorquín', 'Majorcan trampó salad', 'Mallorquinischer Trampó-Salat'), lt('Crema de calabaza', 'Pumpkin cream', 'Kürbiscremesuppe')] },
      { label: lt('Segundo', 'Main', 'Hauptgericht'), options: [lt('Lomo de dorada', 'Sea bream fillet', 'Doradenfilet'), lt('Frito mallorquín', 'Majorcan "frito"', 'Mallorquinisches "Frito"')] },
      { label: lt('Postre', 'Dessert', 'Nachtisch'), options: [lt('Gató con helado', 'Almond cake with ice cream', 'Mandelkuchen mit Eis')] },
    ],
  },
  categories: [
    {
      id: 'entrantes',
      name: lt('Entrantes', 'Starters', 'Vorspeisen'),
      items: [
        { id: 'pa-amb-oli', name: lt('Pa amb oli de jamón', 'Pa amb oli with ham', 'Pa amb oli mit Schinken'), description: lt('Pan payés, tomate de ramellet, jamón ibérico', 'Country bread, ramellet tomato, Iberian ham', 'Bauernbrot, Ramellet-Tomate, iberischer Schinken'), price: 950, allergens: ['gluten'], tags: ['house-special'], available: true },
        { id: 'croquetas', name: lt('Croquetas de sobrasada', 'Sobrasada croquettes', 'Sobrasada-Kroketten'), price: 850, allergens: ['gluten', 'milk', 'eggs'], tags: [], available: true },
        { id: 'gambas', name: lt('Gambas al ajillo', 'Garlic prawns', 'Knoblauchgarnelen'), price: 1450, allergens: ['crustaceans'], tags: ['spicy'], available: true },
      ],
    },
    {
      id: 'principales',
      name: lt('Principales', 'Mains', 'Hauptgerichte'),
      items: [
        { id: 'paella', name: lt('Paella de marisco', 'Seafood paella', 'Meeresfrüchte-Paella'), description: lt('Mínimo 2 personas', 'Minimum 2 people', 'Mindestens 2 Personen'), price: 1950, priceSuffix: '/pers.', allergens: ['crustaceans', 'molluscs', 'fish'], tags: ['house-special'], available: true },
        { id: 'tumbet', name: lt('Tumbet con huevo', 'Tumbet with egg', 'Tumbet mit Ei'), price: 1250, allergens: ['eggs'], tags: ['vegetarian'], available: true },
        { id: 'lechona', name: lt('Lechona asada', 'Roast suckling pig', 'Gebratenes Spanferkel'), price: 1850, allergens: [], tags: [], available: true },
      ],
    },
    {
      id: 'postres',
      name: lt('Postres', 'Desserts', 'Nachspeisen'),
      items: [
        { id: 'gato', name: lt('Gató de almendra', 'Almond cake', 'Mandelkuchen'), price: 650, allergens: ['nuts', 'eggs', 'milk'], tags: ['house-special'], available: true },
        { id: 'helados', name: lt('Helados artesanos', 'Artisan ice cream', 'Hausgemachtes Eis'), price: 550, allergens: ['milk'], tags: ['gluten-free'], available: true },
      ],
    },
  ],
  updatedAt: new Date().toISOString(),
};

/** Playlist de demo con los tipos de slide de plantilla. */
const demoPlaylist = {
  orgId: 'default',
  name: 'Loop Lobby',
  profileId: 'default',
  transition: 'fade',
  slides: [
    { id: 's1', type: 'weather-clock', timeSlot: 'all', durationSec: 10 },
    { id: 's2', type: 'promo', promoId: '1', timeSlot: 'morning', durationSec: 8 },
    { id: 's3', type: 'promo', promoId: '3', timeSlot: 'night', durationSec: 8 },
    { id: 's4', type: 'agenda', timeSlot: 'all', durationSec: 12 },
    { id: 's5', type: 'image', url: 'https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&q=80&w=1080', timeSlot: 'all', durationSec: 8, kenburns: true },
    { id: 's6', type: 'menu-summary', menuId: 'demo-menu', timeSlot: 'all', durationSec: 12 },
  ],
  updatedAt: new Date().toISOString(),
};

/**
 * Siembra 3 pantallas de demo, una por modo, con ids fijos para poder abrirlas
 * directamente: /s/demo-lobby, /s/demo-signage, /s/demo-carta.
 */
async function seedScreens() {
  const now = new Date().toISOString();
  const screens = [
    { id: 'demo-lobby', name: 'Tótem Lobby (demo)', mode: 'interactive', themeId: 'custom' },
    { id: 'demo-signage', name: 'Tótem Animación (demo)', mode: 'signage-loop', themeId: 'mediterraneo', playlistId: 'demo-playlist' },
    { id: 'demo-carta', name: 'Carta Terraza (demo)', mode: 'menu-board', themeId: 'terracota', menuSchedule: { entries: [], fallbackMenuId: 'demo-menu' } },
  ];
  await Promise.all([
    ...screens.map(({ id, ...s }) =>
      db.collection('screens').doc(id).set(
        {
          orgId: 'default',
          orientation: 'portrait',
          profileId: 'default',
          createdAt: now,
          ...s,
        },
        { merge: true },
      ),
    ),
    db.collection('menus').doc('demo-menu').set(demoMenu, { merge: true }),
    db.collection('playlists').doc('demo-playlist').set(demoPlaylist, { merge: true }),
  ]);
  console.log('✔ Pantallas demo (demo-lobby, demo-signage, demo-carta) + carta demo-menu + playlist demo-playlist');
}

async function main() {
  const target = process.env.FIRESTORE_EMULATOR_HOST
    ? `emulador (${process.env.FIRESTORE_EMULATOR_HOST})`
    : `producción (${projectId})`;
  console.log(`Sembrando contenido del CMS en ${target}…`);

  // Esquema actual (por perfiles) y legacy a la vez, para poder probar también
  // el fallback de lectura del cliente.
  const slices = db.collection('profiles').doc('default').collection('slices');
  await Promise.all([
    slices.doc('content').set(content, { merge: true }),
    slices.doc('marketing').set(marketing, { merge: true }),
    slices.doc('animation').set(animation, { merge: true }),
    slices.doc('environment').set(environment, { merge: true }),
    db.collection('profiles').doc('default').set({ orgId: 'default', name: 'Perfil principal' }, { merge: true }),
    db.collection('content').doc('main').set(content, { merge: true }),
    db.collection('marketing').doc('main').set(marketing, { merge: true }),
    db.collection('animation').doc('main').set(animation, { merge: true }),
    db.collection('environment').doc('main').set(environment, { merge: true }),
  ]);
  console.log('✔ Listo: profiles/default/slices/* (+ legacy content|marketing|animation|environment/main)');

  await seedScreens();
  await seedAdmin();
  process.exit(0);
}

main().catch((err) => {
  console.error('✖ Error al sembrar:', err);
  process.exit(1);
});
