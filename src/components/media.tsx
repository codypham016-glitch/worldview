import Link from "next/link";
import { placeOf, type CardData } from "@/lib/card";
import type { ImageInfo } from "@/lib/snapshot";
import type { HubSlug } from "@/content/types";
import { countryName, getCountry } from "@/lib/snapshot";
import { creditName } from "@/lib/text";
import { Motif } from "./motif";
import { FramedImage, SafeImage } from "./safe-image";

/** Widths Wikimedia keeps ready-made. Other widths are refused. */
const WIDTHS = [330, 500, 960, 1280];
function srcSet(image: ImageInfo): string | undefined {
  if (!/\/960px-/.test(image.src)) return undefined;
  return WIDTHS.map((w) => `${image.src.replace(/\/960px-/, `/${w}px-`)} ${w}w`).join(", ");
}

/** Maps, flags and logos lose their meaning when cropped, so they are shown whole. */
export const isDrawing = (image?: ImageInfo) => /\.(svg|png|gif)\b/i.test(image?.src ?? "");

export function Credit({ image }: { image: ImageInfo }) {
  return (
    <span className="credit">
      <span className="by">Image: <a href={image.page}>{creditName(image.artist)}</a></span>
      <span>, {image.licenseUrl ? <a href={image.licenseUrl}>{image.license}</a> : image.license}</span>
    </span>
  );
}

/** Every satellite picture is a page of the atlas: its label opens the country it shows. */
function PlaceName({ country }: { country: string }) {
  if (country === "orbit") return <span className="place-name">Earth, from orbit</span>;
  return getCountry(country) ? <Link className="place-name" href={`/country/${country.toLowerCase()}`}>{countryName(country)}</Link> : <span className="place-name">{countryName(country)}</span>;
}

export interface PictureProps { image?: ImageInfo; alt: string; hub?: HubSlug; country?: string; ratio?: string; sizes?: string; priority?: boolean; caption?: boolean; contain?: boolean;
  /** Shows the place as a panorama that fills the width of the page, with room for words on its left. */
  wide?: boolean;
  /** Leaves the credit out where it would not fit. The page must then link to the credits list. */
  quiet?: boolean }

/**
 * A photograph of the subject itself, with its credit. Without one, the country the story is about as seen from
 * orbit, then the category illustration. File photos are never used as filler. The satellite pictures are made by scripts/build-maps.ts.
 */
export function Picture({ image, alt, hub, country, ratio, sizes = "(max-width: 760px) 100vw, 480px", priority, caption, contain, quiet, wide }: PictureProps) {
  const motif = <Motif hub={hub} />;
  const from = `/earth/${country?.toLowerCase()}`;
  const locator = country ? <SafeImage src={`${from}.webp`} srcSet={`${from}-400.webp 400w, ${from}.webp 960w`} sizes={sizes} alt="" width={960} height={600} wide={wide && country !== "orbit" ? `${from}-wide.webp` : undefined} fallback={motif} priority={priority} /> : motif;
  return (
    <figure className={`media${contain ? " contain" : ""}${image ? "" : country ? " earth" : " drawn ocean"}`} style={ratio ? ({ "--ratio": ratio } as React.CSSProperties) : undefined}>
      {image
        ? <FramedImage src={image.src} srcSet={srcSet(image)} sizes={sizes} alt={alt} width={image.width} height={image.height} priority={priority} fallback={locator} caption={quiet ? undefined : <>{caption && image.caption ? `${image.caption.replace(/[^…]$/, "$&.")} ` : ""}<Credit image={image} /></>} />
        : <span className="frame">{locator}{country && <PlaceName country={country} />}</span>}
    </figure>
  );
}

/** A photograph of the person or place a headline names. It says that it is a file photo, and pages that use it link to the credits. */
export function FilePhoto({ of, image, ratio, sizes = "160px", priority }: { of: string; image: ImageInfo } & Pick<PictureProps, "ratio" | "sizes" | "priority">) {
  return (
    <figure className="media file" style={ratio ? ({ "--ratio": ratio } as React.CSSProperties) : undefined}>
      <span className="frame"><SafeImage src={image.src} srcSet={srcSet(image)} sizes={sizes} alt={of} width={image.width} height={image.height} priority={priority} fallback={<Motif />} /><span className="place-name">File photo</span></span>
    </figure>
  );
}

export const CardImage = ({ card, ...rest }: { card: CardData } & Pick<PictureProps, "ratio" | "sizes" | "priority">) => card.art?.kind === "none" ? null : card.art?.kind === "file" ? <FilePhoto {...card.art} {...rest} /> : card.art?.kind === "place" ? <Picture alt="" country={card.art.iso} {...rest} /> : (
  <Picture image={card.image} alt={card.image?.caption ?? ""} contain={/\.svg/i.test(card.image?.src ?? "")} hub={card.hubs[0]} country={placeOf(card.title, card.countries)} {...rest} />
);
