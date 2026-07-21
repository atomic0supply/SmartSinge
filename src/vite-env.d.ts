/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Si es 'true', el cliente se conecta a los emuladores locales de Firebase. */
  readonly VITE_USE_EMULATORS?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
