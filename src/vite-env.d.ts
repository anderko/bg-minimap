/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Address of the deployed site; set only when building the mobile apps. */
  readonly VITE_SERVER_URL?: string;
}
