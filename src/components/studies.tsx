import { SECTIONS } from "@/content/promise";
import { findStudies, studySource, type Study } from "@/lib/studies";
import { CiteButton } from "./cite";
import { Section } from "./ui";

const byline = (authors: string[]) =>
  authors.length <= 3 ? authors.join(", ") : `${authors.slice(0, 3).join(", ")} and ${authors.length - 3} other${authors.length - 3 > 1 ? "s" : ""}`;

/** Research papers with their authors, year and journal, a free copy when there is one, and a Cite button. */
export function StudyList({ studies, heading: H = "h3" }: { studies: Study[]; heading?: "h3" | "h4" }) {
  return (
    <ul className="studies">
      {studies.map((s) => (
        <li key={s.id}>
          <H className="headline"><a href={s.url}>{s.title}</a></H>
          <p className="meta">{[byline(s.authors), s.year, s.venue].filter(Boolean).join(". ")}</p>
          <div className="row">
            {s.openAccess && <a href={s.openAccess}>Free to read</a>}
            <CiteButton items={[{ source: studySource(s) }]} quiet what={`the study ${s.title}`} />
          </div>
        </li>
      ))}
    </ul>
  );
}

/** "Go deeper" under a story: up to five studies for the query, or nothing at all when OpenAlex has none or is down. */
export async function StudiesSection({ query, id = "studies" }: { query: string; id?: string }) {
  const res = await findStudies(query);
  if (!res.ok || !res.data.length) return null;
  return (
    <Section id={id} title={SECTIONS.studies}>
      <StudyList studies={res.data} />
      <p className="source">Found through <a href="https://openalex.org/">OpenAlex</a>, {SECTIONS.studiesNote}</p>
    </Section>
  );
}
