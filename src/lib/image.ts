/**
 * Image delivery helpers.
 *
 * Storage-hosted images are routed through the image transformation endpoint so
 * the browser downloads a small, modern-format (WebP/AVIF via content negotiation)
 * render instead of the multi-megabyte original. Results are edge-cached with a
 * long TTL, so repeat views come straight from the device cache.
 */

const OBJECT_PATH = "/storage/v1/object/public/";
const RENDER_PATH = "/storage/v1/render/image/public/";

export type ImageResize = "cover" | "contain" | "fill";

export interface OptimizeOptions {
  /** Rendered CSS width in px. The helper requests 2x for retina screens. */
  width?: number;
  height?: number;
  quality?: number;
  resize?: ImageResize;
}

const isTransformable = (url: string) =>
  typeof url === "string" && url.includes(OBJECT_PATH);

/** Returns a resized/compressed URL when the source lives in storage. */
export function optimizedImageUrl(
  url?: string | null,
  { width, height, quality = 70, resize = "cover" }: OptimizeOptions = {},
): string | undefined {
  if (!url) return undefined;
  if (!isTransformable(url)) return url;

  const [base, existingQuery] = url.replace(OBJECT_PATH, RENDER_PATH).split("?");
  const params = new URLSearchParams(existingQuery);
  if (width) params.set("width", String(Math.round(width)));
  if (height) params.set("height", String(Math.round(height)));
  params.set("quality", String(quality));
  params.set("resize", resize);
  return `${base}?${params.toString()}`;
}

/** Builds a 1x/2x srcSet so retina phones stay sharp without oversized files. */
export function optimizedSrcSet(
  url?: string | null,
  options: OptimizeOptions = {},
): string | undefined {
  if (!url || !isTransformable(url) || !options.width) return undefined;
  const oneX = optimizedImageUrl(url, options);
  const twoX = optimizedImageUrl(url, {
    ...options,
    width: options.width * 2,
    height: options.height ? options.height * 2 : undefined,
  });
  if (!oneX || !twoX) return undefined;
  return `${oneX} 1x, ${twoX} 2x`;
}

/**
 * Warms the browser cache for images that are about to be needed
 * (next screen, next carousel page) while the user is still on this one.
 */
export function prefetchImages(
  urls: Array<string | null | undefined>,
  options: OptimizeOptions = {},
) {
  if (typeof window === "undefined") return;
  const run = () => {
    urls.slice(0, 12).forEach((url) => {
      const src = optimizedImageUrl(url, options);
      if (!src) return;
      const img = new Image();
      img.decoding = "async";
      img.src = src;
    });
  };
  if ("requestIdleCallback" in window) {
    (window as unknown as { requestIdleCallback: (cb: () => void) => void })
      .requestIdleCallback(run);
  } else {
    setTimeout(run, 300);
  }
}

/* ------------------------------------------------------------------ *
 * In-memory decoded-image registry
 *
 * Browsers keep decoded images alive only while something references them.
 * Holding a small pool of Image objects (plus a set of URLs we've already
 * decoded) means returning to a menu paints instantly: SmartImage can skip
 * its skeleton/fade entirely and the network is never touched again.
 * ------------------------------------------------------------------ */

const loadedUrls = new Set<string>();
/** Keep-alive pool so the browser doesn't evict recently decoded bitmaps. */
const keepAlive: HTMLImageElement[] = [];
const MAX_KEEP_ALIVE = 120;
const inFlight = new Map<string, Promise<void>>();

export function isImageReady(url?: string | null): boolean {
  return !!url && loadedUrls.has(url);
}

export function markImageReady(url?: string | null) {
  if (url) loadedUrls.add(url);
}

function retain(img: HTMLImageElement) {
  keepAlive.push(img);
  if (keepAlive.length > MAX_KEEP_ALIVE) keepAlive.shift();
}

/** Downloads + decodes a single URL once. Repeat calls are no-ops. */
export function loadImage(
  url?: string | null,
  options: OptimizeOptions = {},
): Promise<void> {
  const src = optimizedImageUrl(url, options);
  if (!src || typeof window === "undefined") return Promise.resolve();
  if (loadedUrls.has(src)) return Promise.resolve();
  const existing = inFlight.get(src);
  if (existing) return existing;

  const promise = new Promise<void>((resolve) => {
    const img = new Image();
    img.decoding = "async";
    (img as HTMLImageElement & { fetchPriority?: string }).fetchPriority = "low";
    const done = () => {
      loadedUrls.add(src);
      retain(img);
      inFlight.delete(src);
      resolve();
    };
    img.onload = done;
    img.onerror = () => {
      inFlight.delete(src);
      resolve();
    };
    img.src = src;
  });
  inFlight.set(src, promise);
  return promise;
}


/**
 * Awaits the images needed for the first visible screen (decoded, not just
 * fetched) so a page can stay hidden behind the loader until it can paint
 * complete. Never blocks longer than `timeout` so a slow CDN can't trap users.
 */
export function preloadCritical(
  urls: Array<string | null | undefined>,
  options: OptimizeOptions & { count?: number; timeout?: number } = {},
): Promise<void> {
  const { count = 6, timeout = 3500, ...opts } = options;
  const unique = Array.from(new Set(urls.filter(Boolean) as string[])).slice(0, count);
  if (!unique.length) return Promise.resolve();
  return Promise.race([
    Promise.all(unique.map((u) => loadImage(u, opts))).then(() => undefined),
    new Promise<void>((resolve) => setTimeout(resolve, timeout)),
  ]);
}

/**
 * Loads (and decodes) every URL given, reporting progress as it goes so a
 * loader can show "Loading images 12/30". Resolves when all are done or the
 * safety timeout fires, so the page is never revealed mid-download.
 */
export function preloadAllWithProgress(
  urls: Array<string | null | undefined>,
  options: OptimizeOptions & {
    timeout?: number;
    onProgress?: (loaded: number, total: number) => void;
  } = {},
): Promise<void> {
  const { timeout = 12000, onProgress, ...opts } = options;
  const unique = Array.from(new Set(urls.filter(Boolean) as string[]));
  const total = unique.length;
  if (!total) {
    onProgress?.(0, 0);
    return Promise.resolve();
  }
  let loaded = 0;
  onProgress?.(0, total);
  const all = Promise.all(
    unique.map((u) =>
      loadImage(u, opts).then(() => {
        loaded += 1;
        onProgress?.(loaded, total);
      }),
    ),
  ).then(() => undefined);
  return Promise.race([
    all,
    new Promise<void>((resolve) => setTimeout(resolve, timeout)),
  ]);
}



/**
 * Warms a whole menu: the first `eager` images are fetched immediately so the
 * visible cards paint without a skeleton, the rest trickle in while the device
 * is idle so scrolling never hits the network.
 */
export function warmImages(
  urls: Array<string | null | undefined>,
  options: OptimizeOptions & { eager?: number } = {},
) {
  if (typeof window === "undefined") return;
  const { eager = 6, ...opts } = options;
  const unique = Array.from(new Set(urls.filter(Boolean) as string[]));
  const first = unique.slice(0, eager);
  const rest = unique.slice(eager);

  first.forEach((u) => loadImage(u, opts));

  const drain = async () => {
    for (const u of rest) {
      // Sequential so background warming never competes with visible loads.
      await loadImage(u, opts);
    }
  };
  const idle = (window as unknown as {
    requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => void;
  }).requestIdleCallback;
  if (idle) idle(() => void drain(), { timeout: 2000 });
  else setTimeout(() => void drain(), 400);
}
