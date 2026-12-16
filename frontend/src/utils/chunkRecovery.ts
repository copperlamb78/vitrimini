const CHUNK_RELOAD_STORAGE_KEY = 'vite_preload_reload';
const CHUNK_RELOAD_CLEAR_DELAY_MS = 10_000;

const DYNAMIC_IMPORT_ERROR_PATTERNS = [
  /failed to fetch dynamically imported module/i,
  /importing a module script failed/i,
  /error loading dynamically imported module/i,
  /unable to preload css/i,
];

const BOT_USER_AGENT_REGEX =
  /Googlebot|Google-InspectionTool|bingbot|crawler|spider|WhatsApp|facebookexternalhit|Facebot|Twitterbot|LinkedInBot|Slackbot|TelegramBot|Discordbot|Applebot|Pinterest|\bbot\b/i;

let chunkReloadInProgress = false;

export function isDynamicImportError(message: string, stack?: string): boolean {
  const combined = `${message}\n${stack || ''}`;
  return DYNAMIC_IMPORT_ERROR_PATTERNS.some((pattern) => pattern.test(combined));
}

export function isBotUserAgent(userAgent?: string): boolean {
  const ua =
    userAgent ??
    (typeof navigator !== 'undefined' ? navigator.userAgent : '');
  return Boolean(ua && BOT_USER_AGENT_REGEX.test(ua));
}

export function isChunkReloadInProgress(): boolean {
  return chunkReloadInProgress;
}

export function registerViteChunkRecovery(): void {
  if (typeof window === 'undefined') return;

  const currentRoute = window.location.pathname || '/';

  // Limpa a trava apenas após o carregamento estável da página/rota
  try {
    if (window.sessionStorage.getItem(CHUNK_RELOAD_STORAGE_KEY) === currentRoute) {
      window.setTimeout(() => {
        try {
          if (window.sessionStorage.getItem(CHUNK_RELOAD_STORAGE_KEY) === currentRoute) {
            window.sessionStorage.removeItem(CHUNK_RELOAD_STORAGE_KEY);
          }
        } catch {
          // Ignora falhas de sessionStorage
        }
      }, CHUNK_RELOAD_CLEAR_DELAY_MS);
    }
  } catch {
    // Ignora falhas de sessionStorage
  }

  window.addEventListener('vite:preloadError', (event) => {
    try {
      const alreadyReloadedRoute = window.sessionStorage.getItem(
        CHUNK_RELOAD_STORAGE_KEY
      );
      if (alreadyReloadedRoute === currentRoute) {
        return;
      }

      event.preventDefault();
      window.sessionStorage.setItem(CHUNK_RELOAD_STORAGE_KEY, currentRoute);
      chunkReloadInProgress = true;
      window.location.reload();
    } catch {
      // Se sessionStorage estiver bloqueado, evita loop infinito de reload
    }
  });
}
