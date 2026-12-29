/**
 * Canonical BASE_URL-safe static asset helpers and on-demand loaders
 * for the unified MyBlog cinema homepage and editorial routes.
 */

const scriptPromises = new Map<string, Promise<void>>();
const jsonPromises = new Map<string, Promise<unknown>>();
const imagePromises = new Map<string, Promise<HTMLImageElement>>();

/**
 * Resolve a path relative to `public/` respecting Astro `import.meta.env.BASE_URL`.
 * Works both at root (`base: '/'`) and under any subpath (`base: '/MyBlog/'`).
 */
export function assetUrl(relPath: string): string {
  if (/^(?:https?:|data:|blob:|mailto:|#)/i.test(relPath)) {
    return relPath;
  }
  const base = (import.meta.env.BASE_URL || '/').replace(/\/+$/, '/');
  const clean = relPath.replace(/^\/+/, '');
  return `${base}${clean}`;
}

/**
 * Dynamically load a classic script from `public/` (e.g. `vendor/three-r150.min.js`)
 * exactly once. Safe to call concurrently from multiple consumers.
 */
export function loadScriptOnce(relPath: string): Promise<void> {
  const src = assetUrl(relPath);
  const existing = scriptPromises.get(src);
  if (existing) return existing;

  const promise = new Promise<void>((resolve, reject) => {
    if (typeof document === 'undefined') {
      resolve();
      return;
    }
    const already = document.querySelector<HTMLScriptElement>(`script[data-lazy-src="${src}"]`);
    if (already?.dataset.loaded === '1') {
      resolve();
      return;
    }
    const script = document.createElement('script');
    script.src = src;
    script.async = true;
    script.dataset.lazySrc = src;
    script.addEventListener(
      'load',
      () => {
        script.dataset.loaded = '1';
        resolve();
      },
      { once: true }
    );
    script.addEventListener(
      'error',
      () => {
        scriptPromises.delete(src);
        script.remove();
        reject(new Error(`Failed to load script: ${src}`));
      },
      { once: true }
    );
    document.head.appendChild(script);
  });

  scriptPromises.set(src, promise);
  return promise;
}

/**
 * Fetch and cache a static JSON file from `public/` on demand.
 */
export function fetchJsonOnce<T>(relPath: string): Promise<T> {
  const url = assetUrl(relPath);
  const cached = jsonPromises.get(url);
  if (cached) return cached as Promise<T>;

  const promise = fetch(url).then((res) => {
    if (!res.ok) {
      jsonPromises.delete(url);
      throw new Error(`Failed to fetch JSON (${res.status}): ${url}`);
    }
    return res.json() as Promise<T>;
  });

  jsonPromises.set(url, promise);
  return promise;
}

/**
 * Preload and decode a static image from `public/` on demand (memoized).
 */
export function preloadImage(relPath: string): Promise<HTMLImageElement> {
  const src = assetUrl(relPath);
  const cached = imagePromises.get(src);
  if (cached) return cached;

  const promise = new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => resolve(img);
    img.onerror = () => {
      imagePromises.delete(src);
      reject(new Error(`Failed to load image: ${src}`));
    };
    img.src = src;
  });

  imagePromises.set(src, promise);
  return promise;
}
