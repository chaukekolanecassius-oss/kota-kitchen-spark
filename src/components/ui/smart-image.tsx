import * as React from "react";
import { cn } from "@/lib/utils";
import {
  optimizedImageUrl,
  optimizedSrcSet,
  isImageReady,
  markImageReady,
  type ImageResize,
} from "@/lib/image";

export interface SmartImageProps
  extends Omit<React.ImgHTMLAttributes<HTMLImageElement>, "src" | "srcSet"> {
  src?: string | null;
  /** Rendered width in px — drives the resized file we request. */
  width?: number;
  height?: number;
  quality?: number;
  resize?: ImageResize;
  /** Set for above-the-fold images so they load immediately. */
  priority?: boolean;
  fallbackSrc?: string;
  /** Wrapper class — the skeleton sits behind the image. */
  wrapperClassName?: string;
}

/**
 * Image with a grey skeleton placeholder, lazy loading, async decoding and
 * automatic resizing/compression for storage-hosted sources.
 */
export const SmartImage = React.forwardRef<HTMLImageElement, SmartImageProps>(
  (
    {
      src,
      alt = "",
      width,
      height,
      quality,
      resize,
      priority = false,
      fallbackSrc,
      className,
      wrapperClassName,
      onLoad,
      onError,
      ...props
    },
    ref,
  ) => {
    const [failed, setFailed] = React.useState(false);

    const effectiveSrc = failed && fallbackSrc ? fallbackSrc : src;
    const opts = { width, height, quality, resize };
    const finalSrc = optimizedImageUrl(effectiveSrc, opts);
    const srcSet = optimizedSrcSet(effectiveSrc, opts);

    // Already decoded in this session (e.g. navigating back to a menu):
    // paint it straight away — no skeleton, no fade, no flicker.
    const [loaded, setLoaded] = React.useState(() => isImageReady(finalSrc));

    React.useEffect(() => {
      setFailed(false);
    }, [src]);

    React.useEffect(() => {
      setLoaded(isImageReady(finalSrc));
    }, [finalSrc]);

    return (
      <span
        className={cn(
          "relative block overflow-hidden bg-muted",
          !loaded && "animate-pulse",
          wrapperClassName,
        )}
      >
        {finalSrc && (
          <img
            ref={ref}
            src={finalSrc}
            srcSet={srcSet}
            alt={alt}
            loading={priority || loaded ? "eager" : "lazy"}
            decoding="async"
            fetchPriority={priority ? "high" : "auto"}
            className={cn(
              "transition-opacity duration-300",
              loaded ? "opacity-100" : "opacity-0",
              className,
            )}
            onLoad={(e) => {
              markImageReady(finalSrc);
              setLoaded(true);
              onLoad?.(e);
            }}
            onError={(e) => {
              if (!failed && fallbackSrc) setFailed(true);
              else setLoaded(true);
              onError?.(e);
            }}
            {...props}
          />
        )}
      </span>
    );
  },
);
SmartImage.displayName = "SmartImage";
