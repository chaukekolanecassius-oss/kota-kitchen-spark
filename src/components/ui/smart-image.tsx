import * as React from "react";
import { cn } from "@/lib/utils";
import { optimizedImageUrl, optimizedSrcSet, type ImageResize } from "@/lib/image";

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
    const [loaded, setLoaded] = React.useState(false);
    const [failed, setFailed] = React.useState(false);

    const effectiveSrc = failed && fallbackSrc ? fallbackSrc : src;
    const opts = { width, height, quality, resize };
    const finalSrc = optimizedImageUrl(effectiveSrc, opts);
    const srcSet = optimizedSrcSet(effectiveSrc, opts);

    React.useEffect(() => {
      setLoaded(false);
      setFailed(false);
    }, [src]);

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
            loading={priority ? "eager" : "lazy"}
            decoding="async"
            fetchPriority={priority ? "high" : "auto"}
            className={cn(
              "transition-opacity duration-300",
              loaded ? "opacity-100" : "opacity-0",
              className,
            )}
            onLoad={(e) => {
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
