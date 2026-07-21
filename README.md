# SmartSinge

CMS y tótem interactivo construido con React + Vite + Firebase.

## Stack

- **Frontend:** React 19, Vite 6, React Router, TailwindCSS 4
- **Backend:** Firebase (Auth, Firestore, Storage, Cloud Functions, Hosting, Analytics)
- **AI:** Google GenAI (`@google/genai`)

## Estructura

- `src/` — aplicación React (tótem público en `/` y panel CMS en `/admin`)
- `functions/` — Cloud Functions (callable para gestión de admins)
- `firestore.rules`, `storage.rules` — reglas de seguridad
- `firebase.json`, `.firebaserc` — configuración del proyecto Firebase (`smartsinge`)

## Desarrollo local

**Prerequisitos:** Node.js 20+, Firebase CLI (`npm i -g firebase-tools`)

```bash
npm install
cp .env.example .env.local   # añade tu GEMINI_API_KEY
npm run dev                  # http://localhost:3000 (usa el Firebase real)
```

### Con emuladores (recomendado para probar el CMS)

Para editar contenido sin tocar producción y sin necesidad de auth admin en el
cliente, usa los emuladores de Firebase:

```bash
# Terminal 1 — arranca emuladores (Firestore, Auth, Storage…)
npm run emulators

# Terminal 2 — siembra contenido inicial en el emulador
#   PowerShell:  $env:FIRESTORE_EMULATOR_HOST="127.0.0.1:8080"; npm --prefix functions run seed
#   bash:        FIRESTORE_EMULATOR_HOST=127.0.0.1:8080 npm --prefix functions run seed

# Terminal 3 — app apuntando a los emuladores
npm run dev:emu
```

## Persistencia (CMS ↔ Firestore)

El estado del CMS se sincroniza con Firestore en tiempo real:

- **Lectura:** el tótem y el panel se suscriben con `onSnapshot` a un documento
  `main` por sección → los cambios se reflejan al instante en todas las pantallas.
- **Escritura (autosave):** cada edición del admin actualiza el estado local de
  inmediato (optimista) y persiste con *debounce* (~700 ms) para no escribir en
  cada pulsación.

| Sección de estado                         | Documento Firestore |
| ----------------------------------------- | ------------------- |
| tokens, hotelInfo, hotelLocation, facilities | `content/main`   |
| promos, activeBanner                      | `marketing/main`    |
| agenda                                    | `animation/main`    |
| environment, sustainability               | `environment/main`  |

Código: [`src/services/cms.ts`](src/services/cms.ts) (capa Firestore) y
[`src/context/AppContext.tsx`](src/context/AppContext.tsx) (suscripción + autosave).

> **Nota:** las reglas permiten lectura pública pero **escritura solo a admins**.
> Contra producción, las escrituras del panel requieren autenticación de admin
> (ver siguiente paso pendiente). En local, los emuladores permiten probar el
> ciclo completo tras sembrar los datos.

## Despliegue Firebase

```bash
# Login (una sola vez)
firebase login

# Reglas y funciones
firebase deploy --only firestore:rules,storage,functions

# Hosting (build de producción)
npm run build
firebase deploy --only hosting
```

## Autenticación y acceso al panel

- El tótem público (`/`) y la vista previa (`/preview`) son de acceso libre.
- El panel (`/admin`) exige **sesión iniciada + rol de admin**. Sin sesión,
  redirige a `/login`; con sesión pero sin permisos, muestra "Acceso denegado".
- El rol de admin se determina igual que en las reglas: custom claim
  `admin: true` **o** existencia del documento `admins/{uid}`.
- Desde el panel, un admin puede promocionar a otros por email (llama a la
  callable `grantAdminRole`) y cerrar sesión.

Código: [`src/context/AuthContext.tsx`](src/context/AuthContext.tsx),
[`src/components/auth/`](src/components/auth) y [`src/services/admin.ts`](src/services/admin.ts).

### Ver el tótem a su resolución

El botón **"Ver Tótem"** del panel abre [`/preview`](src/components/TotemPreview.tsx),
que renderiza el tótem dentro de un iframe a su resolución nativa (1080×1920 y
otros presets 9:16), escalado para caber en pantalla. Se ve exactamente como en
el hardware, con opción de pantalla completa.

## Bootstrap del primer admin

En **producción**:

1. Crea el usuario en Firebase Authentication (email/password).
2. Despliega las functions con la variable de entorno `BOOTSTRAP_ADMIN_EMAIL` apuntando al email de ese usuario.
3. Inicia sesión en `/admin` con ese email; podrás promocionar a otros admins desde el panel.
4. A partir de ahí, esa cuenta puede promocionar a otros admins.

En **local con emuladores** (crea el admin de prueba automáticamente):

```bash
# con los emuladores arrancados (npm run emulators):
#   PowerShell:
$env:FIRESTORE_EMULATOR_HOST="127.0.0.1:8080"
$env:SEED_ADMIN_EMAIL="admin@hotel.com"; $env:SEED_ADMIN_PASSWORD="test1234"
npm --prefix functions run seed
# luego: npm run dev:emu  →  inicia sesión en /login con esas credenciales
```

## Proyecto Firebase

- Project ID: `smartsinge`
- Hosting: `smartsinge.firebaseapp.com`
- Storage bucket: `smartsinge.firebasestorage.app`
