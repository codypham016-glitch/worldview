"use client";
import { useCallback, useState, type ReactNode } from "react";

interface Props { src: string; srcSet?: string; sizes?: string; alt: string; width?: number; height?: number; priority?: boolean; fallback: ReactNode; caption?: ReactNode;
  /** The panorama used on screens wide enough for it. */
  wide?: string }

/** Shows the fallback artwork if the image host does not answer, so no broken icon or empty frame appears. */
export function SafeImage({ src, srcSet, sizes, alt, width, height, priority, fallback, wide, onFail }: Omit<Props, "caption"> & { onFail?: () => void }) {
  // A size in the set can be missing for a small original, so the base file is tried once before giving up.
  const [state, setState] = useState<"set" | "base" | "failed">(srcSet ? "set" : "base");
  const fail = useCallback(() => { if (state === "set") setState("base"); else { setState("failed"); onFail?.(); } }, [state, onFail]);
  // An image can fail before this component wakes up in the browser, when no error event will follow.
  const check = useCallback((el: HTMLImageElement | null) => { if (el?.complete && el.naturalWidth === 0) fail(); }, [fail]);
  if (state === "failed") return <>{fallback}</>;
  const picture = (
    // eslint-disable-next-line @next/next/no-img-element
    <img ref={check} src={src} srcSet={state === "set" ? srcSet : undefined} sizes={sizes} alt={alt} width={width} height={height} loading={priority ? "eager" : "lazy"} fetchPriority={priority ? "high" : undefined} decoding="async" referrerPolicy="strict-origin-when-cross-origin" onError={fail} />
  );
  return wide && state === "set" ? <picture><source media="(min-width: 861px)" srcSet={wide} />{picture}</picture> : picture;
}

/** A framed picture whose caption and credit go away together with a picture that did not load. */
export function FramedImage({ caption, ...image }: Props) {
  const [failed, setFailed] = useState(false);
  const onFail = useCallback(() => setFailed(true), []);
  return (
    <>
      <span className="frame"><SafeImage {...image} onFail={onFail} /></span>
      {!failed && caption && <figcaption>{caption}</figcaption>}
    </>
  );
}
