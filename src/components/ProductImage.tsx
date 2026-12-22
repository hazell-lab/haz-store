import { useState } from "react";
import { getPhotoSrcSet } from "../utils/images.ts";

const placeholderSvg =
  '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400"><rect width="400" height="400" fill="#efefed"/><text x="200" y="210" font-family="Arial, sans-serif" font-size="20" text-anchor="middle" fill="#5f5f5b">No image</text></svg>';
const PLACEHOLDER_IMAGE = "data:image/svg+xml," + encodeURIComponent(placeholderSvg);

interface ProductImageProps {
  src: string;
  alt: string;
  sizes?: string;
  eager?: boolean;
  className?: string;
}

// product photo that fades in once loaded and falls back to a placeholder.
// sizes says how wide the photo is shown, so phones do not download the full one; the default suits thumbnails
export function ProductImage({ src, alt, sizes = "180px", eager = false, className = "" }: ProductImageProps) {
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  // set when a smaller copy could not be loaded, to try the full photo before giving up
  const [fullOnly, setFullOnly] = useState(false);
  const srcSet = failed || fullOnly ? undefined : getPhotoSrcSet(src);

  return (
    <img
      sizes={srcSet && sizes}
      srcSet={srcSet}
      src={failed ? PLACEHOLDER_IMAGE : src}
      alt={alt}
      loading={eager ? "eager" : "lazy"}
      fetchPriority={eager ? "high" : undefined}
      decoding="async"
      className={[className, loaded ? "is-loaded" : ""].filter(Boolean).join(" ") || undefined}
      onLoad={() => setLoaded(true)}
      onError={() => {
        if (srcSet) {
          setFullOnly(true);
        } else if (!failed) {
          setFailed(true);
        }
      }}
    />
  );
}
