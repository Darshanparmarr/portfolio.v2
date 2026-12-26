import { useState } from "react";

const toWebp = (src) => src.replace(/\.(png|jpe?g)$/i, ".webp");

/**
 * Serves a lightweight .webp sibling of any /public image (generated next to
 * the original, e.g. work/techupgrad.webp) with the original as fallback.
 * If no .webp exists for a newly added image, it silently falls back to the
 * original file — so adding a project never requires the conversion step.
 */
export default function Picture({ src, alt, className, imgRef, onLoad, ...rest }) {
  const [webpFailed, setWebpFailed] = useState(false);
  const webp = toWebp(src);
  const hasWebp = !webpFailed && webp !== src;

  return (
    <picture key={hasWebp ? "webp" : "orig"}>
      {hasWebp && <source srcSet={webp} type="image/webp" />}
      <img
        ref={imgRef}
        src={src}
        alt={alt}
        className={className}
        onLoad={onLoad}
        onError={() => hasWebp && setWebpFailed(true)}
        {...rest}
      />
    </picture>
  );
}
