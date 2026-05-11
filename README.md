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
npm run dev
```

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

## Bootstrap del primer admin

1. Crea el usuario en Firebase Authentication (email/password).
2. Despliega las functions con la variable de entorno `BOOTSTRAP_ADMIN_EMAIL` apuntando al email de ese usuario.
3. Llama a la callable `grantAdminRole` desde el cliente autenticado con ese email pasando `{ email }`.
4. A partir de ahí, esa cuenta puede promocionar a otros admins.

## Proyecto Firebase

- Project ID: `smartsinge`
- Hosting: `smartsinge.firebaseapp.com`
- Storage bucket: `smartsinge.firebasestorage.app`
