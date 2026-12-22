interface ImportMetaEnv {
  // the live site address, set by vite.config.ts
  readonly VITE_SITE_URL: string;
  // the shop's server, empty when there is none
  readonly VITE_API_URL?: string;
}
