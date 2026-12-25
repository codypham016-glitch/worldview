import Link from "next/link";
import type { ReactNode } from "react";
import { profileTypeLabel, type Profile } from "@/content/profiles";
import type { SourceRef, Timeline } from "@/content/types";
import type { CardData } from "@/lib/card";
import { formatDate, plural } from "@/lib/format";
import { cleanIntro } from "@/lib/text";
import { articleFor, countryName, imageFor, revisionUrl, type ArticleSnapshot, type ImageInfo } from "@/lib/snapshot";
import { Icon } from "./icons";
import { CardImage } from "./media";
import { SafeImage } from "./safe-image";
import { Time } from "./time";

/* ---------- Page furniture ---------- */

export type Crumb = [label: string, href: string];
export function Crumbs({ items }: { items: Crumb[] }) {
  return (
    <nav className="crumbs" aria-label="Breadcrumb">
      <ol>{items.map(([label, href]) => <li key={href}><Link href={href}>{label}</Link></li>)}</ol>
    </nav>
  );
}

export function PageHead({ title, intro, crumbs, actions, art, artTop, updated }: { title: string; intro?: ReactNode; crumbs?: Crumb[]; actions?: ReactNode; art?: ReactNode; artTop?: boolean; updated?: ReactNode }) {
  const text = (
    <div>
      {crumbs && <Crumbs items={crumbs} />}
      <h1>{title}</h1>
      {intro && <p className="intro">{intro}</p>}
      {actions && <div className="row actions">{actions}</div>}
      {updated && <p className="updated">{updated}</p>}
    </div>
  );
  return <header className="page-head">{art ? <div className={artTop ? "with-art top" : "with-art"}>{text}{art}</div> : text}</header>;
}

/** Marks a story that is still going on. */
export const Developing = () => <span className="marker">Developing</span>;

/** A part of a page. `reference` marks lists to look things up in, which are set smaller than the parts that tell the story. */
export function Section({ id, title, intro, more, reference, children }: { reference?: boolean; id?: string; title: string; intro?: ReactNode; more?: { href: string; label: string }; children: ReactNode }) {
  return (
    <section id={id} className={`section${reference ? " reference" : ""}`}>
      <div className="section-head">
        <h2>{title}</h2>
        {more && <p className="more"><Link href={more.href}>{more.label}</Link></p>}
        {intro && <p className="intro">{intro}</p>}
      </div>
      {children}
    </section>
  );
}

export function OnPage({ items }: { items: [id: string, label: string][] }) {
  return (
    <nav className="onpage" aria-label="On this page">
      <ul>{items.map(([id, label]) => <li key={id}><a href={`#${id}`}>{label}</a></li>)}</ul>
    </nav>
  );
}

/** Used when a source cannot be reached or a feature is only planned. It always says which. */
export function Notice({ title, children }: { title: string; children?: ReactNode }) {
  return <div className="notice"><Icon name="info" size={18} /><p><strong>{title}</strong> {children}</p></div>;
}
export const Unavailable = ({ source, url, reason, children }: { source: string; url?: string; reason?: string; children?: ReactNode }) => (
  <Notice title={`${source} is not available right now.`}>
    {children ?? ""}{reason ? ` Reason: ${reason.replace(/\.$/, "")}.` : ""}{" "}
    {url && <a href={url}>Open the source</a>}
  </Notice>
);

/** Pages that belong together, one level below the main navigation. */
const TABS = {
  Kept: [["Following", "/following"], ["Saved", "/saved"]],
  Data: [["Explainers and papers", "/research"], ["Country data", "/research/data"], ["US economy", "/economy"]],
} satisfies Record<string, Crumb[]>;
export function SectionTabs({ of, current }: { of: keyof typeof TABS; current: string }) {
  return (
    <nav className="tabs" aria-label={`${of} pages`}>
      <ul>{TABS[of].map(([label, href]) => <li key={href}><Link href={href!} aria-current={href === current ? "page" : undefined}>{label}</Link></li>)}</ul>
    </nav>
  );
}

/* ---------- Stories ---------- */

/** How many publishers stand behind a card. Opening it names them. */
export function SourceCount({ names }: { names: string[] }) {
  if (names.length < 2) return null;
  return (
    <details className="source-count">
      <summary>{names.length} sources</summary>
      <ul>{names.slice(0, 12).map((n) => <li key={n}>{n}</li>)}{names.length > 12 && <li>and {names.length - 12} more</li>}</ul>
    </details>
  );
}

/** Publisher and time, then how many sources there are. Always one line. */
export function CardMeta({ card }: { card: CardData }) {
  return (
    <div className="meta one-line">
      <span className="by">{card.viaWikipedia ? <>Wikipedia, citing <strong>{card.publisher}</strong></> : <strong>{card.publisher}</strong>}{card.kind && `, ${card.kind.toLowerCase()}`}</span>
      <Time iso={card.date} />
      <SourceCount names={card.sources} />
    </div>
  );
}

export type CardVariant = "feature" | "image" | "tile" | "row" | "text" | "brief";
const SIZES: Partial<Record<CardVariant, string>> = { feature: "(max-width: 760px) 100vw, 600px", row: "128px", tile: "(max-width: 760px) 112px, 300px" };

/**
 * One story. The variant sets its weight on the page: feature, image, tile, row, text, then brief (headline and source only).
 * Every tile and row has a picture of the same size, so a group stays even: a photograph, the place from orbit, or the
 * illustration of the subject. Any other story without a photograph is set in type alone.
 */
export function StoryCard({ card, variant = "text", heading: H = "h3", priority, ratio }: { card: CardData; variant?: CardVariant; heading?: "h2" | "h3" | "h4"; priority?: boolean; ratio?: string }) {
  const placed = variant === "row" || variant === "tile";
  const art = card.art?.kind === "none" ? false : placed || Boolean(card.image) && variant !== "text" && variant !== "brief";
  const text = (
    <>
      <H className="headline"><Link href={card.href}>{card.title}</Link></H>
      {card.summary && variant !== "brief" && !placed && <p className="dek">{card.summary}</p>}
      {card.note && <p className="figure-note">{card.note}.</p>}
      <CardMeta card={card} />
    </>
  );
  const bare = placed && !art ? " bare" : "";
  const style = variant === "tile" ? " tile" : variant === "row" ? " row-card" : variant === "feature" || variant === "brief" ? ` ${variant}` : "";
  return (
    <article className={`story${style}${bare}`}>
      {art && <CardImage card={card} priority={priority} ratio={ratio ?? (variant === "row" ? "4 / 3" : undefined)} sizes={SIZES[variant]} />}
      {placed ? <div>{text}</div> : text}
    </article>
  );
}

export const StoryList = ({ cards, variant = "text", heading }: { cards: CardData[]; variant?: "row" | "text" | "brief"; heading?: "h2" | "h3" | "h4" }) => (
  <ul className={`list${variant === "brief" ? " tight" : ""}`}>{cards.map((c) => <li key={c.key}><StoryCard card={c} variant={variant} heading={heading} /></li>)}</ul>
);

/* ---------- Entities ---------- */

/** Logos and seals sit whole on white. Photographs fill their frame. */
export const isLogo = (type: Profile["type"], image?: ImageInfo) => type !== "person" && Boolean(image && /logo|seal|emblem|flag|\.svg/i.test(image.src));
export function Thumb({ profile }: { profile: Profile }) {
  const image = imageFor(profile.wiki);
  const initials = profile.name.replace(/^(The|US|U\.S\.) |\s*\([^)]*\)/g, "").split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase();
  return (
    <span className={`thumb${isLogo(profile.type, image) ? " logo" : ""}`} aria-hidden="true">
      {image ? <SafeImage src={image.src.replace(/\/960px-/, "/120px-")} alt="" fallback={initials} /> : initials}
    </span>
  );
}
export function ProfileCard({ profile, note }: { profile: Profile; note?: string }) {
  return (
    <Link className="entity" href={`/profiles/${profile.slug}`}>
      <Thumb profile={profile} />
      <span>
        <strong>{profile.name}</strong>
        <span className="about">{note ?? articleFor(profile.wiki)?.description ?? profileTypeLabel[profile.type]}</span>
      </span>
    </Link>
  );
}
export const ProfileGrid = ({ items, cols = 3 }: { items: Profile[]; cols?: 2 | 3 }) => (
  <ul className={`grid cols-${cols}`} style={{ rowGap: "var(--sp-32)" }}>{items.map((p) => <li key={p.slug}><ProfileCard profile={p} /></li>)}</ul>
);
/** Profiles sorted by the part they play, with the role named beside each group. */
export const PeopleGroups = ({ groups, heading: H = "h3" }: { groups: { title: string; note?: string; items: Profile[] }[]; heading?: "h2" | "h3" }) => (
  <div>
    {groups.filter((g) => g.items.length).map((g) => (
      <section key={g.title} className="people-group">
        <div><H>{g.title}</H>{g.note && <p className="small muted" style={{ marginTop: "var(--sp-8)" }}>{g.note}</p>}</div>
        <ProfileGrid items={g.items} />
      </section>
    ))}
  </div>
);

/** Small thumbnails cannot carry a credit, so pages that use them link to this list of authors and licenses. */
export const ImageCreditsLink = () => <p className="credit" style={{ marginTop: "var(--sp-24)" }}><Link href="/sources/images">Credits for all small images</Link></p>;

/* ---------- Links and sources ---------- */

export interface LinkItem { href: string; title: string; note?: string }
export function LinkList({ items }: { items: LinkItem[] }) {
  return <ul className="links">{items.map((x) => <li key={x.href + x.title}><Link className="go" href={x.href}><strong>{x.title}</strong>{x.note && <span>{x.note}</span>}</Link></li>)}</ul>;
}
export const timelineLink = (t: Timeline): LinkItem => ({ href: `/history/${t.slug}`, title: t.title, note: `${plural(t.events.length, "event")}, ${t.events[0]!.date.slice(0, 4)} to ${t.events.at(-1)!.date.slice(0, 4)}` });

/** A titled list for side columns. */
export const Aside = ({ title, id, children }: { title: string; id?: string; children: ReactNode }) => <section id={id}><h2 className="aside-title">{title}</h2>{children}</section>;

export function Sources({ items }: { items: SourceRef[] }) {
  return (
    <ul className="links">
      {items.map((s) => <li key={s.url}><a className="go" href={s.url}><strong>{s.title}</strong><span>{s.category}, {new URL(s.url).hostname.replace(/^www\./, "")}</span></a></li>)}
    </ul>
  );
}

/** Text taken from Wikipedia, always with the exact revision and license. */
export function WikiText({ article, paragraphs = 2, retrieved }: { article: ArticleSnapshot; paragraphs?: number; retrieved: string }) {
  const parts = cleanIntro(article.intro).split(/\n+/).filter(Boolean).slice(0, paragraphs);
  return (
    <div className="prose">
      {parts.map((p, i) => <p key={i}>{p}</p>)}
      <p className="attribution">From Wikipedia: <a href={revisionUrl(article)}>{article.title}</a>, {formatDate(retrieved)}. <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>.</p>
    </div>
  );
}

export function Facts({ rows }: { rows: [string, ReactNode][] }) {
  return <dl className="facts">{rows.filter(([, v]) => v !== "" && v !== undefined && v !== null).map(([k, v]) => <div key={k} style={{ display: "contents" }}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>;
}
