/**
 * fetch() with a hard timeout via AbortController — the browser-extension
 * equivalent of axios's `timeout` option. Note: unlike axios (which ran
 * server-side in Node), a service worker's fetch() cannot set a custom
 * User-Agent header — browsers treat it as a forbidden header and silently
 * ignore it, so crawled sites see the extension's real UA, not a bot UA.
 */
export async function fetchWithTimeout(url: string, timeoutMs: number): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {
      signal: controller.signal,
      headers: { Accept: 'text/html,application/xhtml+xml' },
    });
  } finally {
    clearTimeout(timer);
  }
}
