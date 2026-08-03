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
