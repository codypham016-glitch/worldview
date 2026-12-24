import type { CardData } from "@/lib/card";
import type { ImageInfo } from "@/lib/snapshot";
import type { HubSlug } from "@/content/types";
import { creditName, photoNote } from "@/lib/text";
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
      Image: <a href={image.page}>{creditName(image.artist)}</a>,{" "}
      {image.licenseUrl ? <a href={image.licenseUrl}>{image.license}</a> : image.license}
    </span>
  );
}

export interface PictureProps { image?: ImageInfo; alt: string; hub?: HubSlug; country?: string; ratio?: string; sizes?: string; priority?: boolean; caption?: boolean; contain?: boolean; pictured?: string;
  /** The picture stands beside a news story, so it says when it was taken. */
  story?: boolean;
  /** Leaves the credit out where it would not fit. The page must then link to the credits list. */
  quiet?: boolean }

/**
 * Licensed photograph with its credit. Without one, a locator map of the country the
 * story is about, then the category illustration. Stock photos are never used as filler.
 */
export function Picture({ image, alt, hub, country, ratio, sizes = "(max-width: 760px) 100vw, 480px", priority, caption, contain, pictured, story, quiet }: PictureProps) {
  const note = story && image && !pictured && !isDrawing(image) ? photoNote(image) : "";
  const motif = <Motif hub={hub} />;
  const locator = country ? <SafeImage src={`/locator/${country.toLowerCase()}`} alt="" width={640} height={400} fallback={motif} priority={priority} /> : motif;
  return (
    <figure className={`media${contain ? " contain" : ""}`} style={ratio ? ({ "--ratio": ratio } as React.CSSProperties) : undefined}>
      {image
        ? <FramedImage src={image.src} srcSet={srcSet(image)} sizes={sizes} alt={alt} width={image.width} height={image.height} priority={priority} fallback={locator} caption={quiet ? undefined : <>{note && `${note} `}{pictured ? `File photo: ${pictured}. ` : caption && image.caption ? `${image.caption.replace(/[^…]$/, "$&.")} ` : ""}<Credit image={image} /></>} />
        : <span className="frame">{locator}</span>}
    </figure>
  );
}

export const CardImage = ({ card, ...rest }: { card: CardData } & Pick<PictureProps, "ratio" | "sizes" | "priority">) => (
  <Picture story image={card.image} alt={card.pictured ?? card.image?.caption ?? ""} pictured={card.pictured} contain={/\.svg/i.test(card.image?.src ?? "")} hub={card.hubs[0]} country={card.countries[0]} {...rest} />
);
