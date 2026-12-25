"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { geoPath } from "d3-geo";
import { elections, STATE_NAMES } from "@/content/elections";
import { CiteButton } from "./cite";
import { loadShapes, type Shapes } from "./geo";

const CODE = new Map(Object.entries(STATE_NAMES).map(([code, name]) => [name, code]));
const nf = new Intl.NumberFormat("en-US");

/** US presidential results by state, 2000 to 2024. */
export function ElectionMap({ heading: H = "h3" }: { heading?: "h2" | "h3" }) {
  const [shapes, setShapes] = useState<Shapes>();
  const [error, setError] = useState(false);
  const [year, setYear] = useState(elections[0]!.year);
  const [tip, setTip] = useState<{ code: string; x: number; y: number }>();
  const stage = useRef<HTMLDivElement>(null);
  useEffect(() => { loadShapes("us-states", "states").then(setShapes, () => setError(true)); }, []);
  const states = useMemo(() => {
    const path = geoPath().digits(1);
    return shapes?.features.flatMap((f) => { const code = CODE.get(f.properties.name); return code ? [{ code, d: path(f) ?? "", at: path.centroid(f) }] : []; });
  }, [shapes]);

  const e = elections.find((x) => x.year === year)!;
  const dem = new Set(e.demStates);
  const describe = (code: string) => {
    const party = dem.has(code) ? "Democratic" : "Republican";
    const split = e.split?.[code];
    const total = e.electors[code]!;
    return `${total} electors, ${party}${split ? ` (${split.count} went ${split.to === "D" ? "Democratic" : "Republican"})` : ""}`;
  };
  const total = e.democrat.electors + e.republican.electors;
  const small = new Set(["DC", "DE", "RI", "CT", "NJ", "MD", "MA", "NH", "VT", "HI"]);

  const side = (who: typeof e.democrat, party: string, color: string) => (
    <div className="side" style={{ "--k": color } as React.CSSProperties}>
      <b>{who.electors}</b><strong>{who.name}</strong><span>{party}, {who.share}% of the vote ({nf.format(who.votes)})</span>
    </div>
  );

  return (
    <figure className="chart election" aria-label={`US presidential election of ${year}`}>
      <div className="result">
        <div className="chart-head">
          <H>US presidential election of {year}</H>
          <p>States by the party that won the statewide vote. It takes 270 electors to win.</p>
        </div>
        <div className="ranges" role="group" aria-label="Election year">
          {elections.map((x) => <button key={x.year} type="button" aria-pressed={x.year === year} onClick={() => setYear(x.year)}>{x.year}</button>)}
        </div>
        {side(e.democrat, "Democrat", "var(--dem)")}
        {side(e.republican, "Republican", "var(--rep)")}
        <div className="ev-bar" aria-hidden="true">
          <i style={{ "--k": "var(--dem)", width: `${(e.democrat.electors / total) * 100}%` } as React.CSSProperties} />
          <i style={{ "--k": "var(--rep)", flex: 1 } as React.CSSProperties} />
        </div>
        <p className="small muted">The mark in the middle of the bar is half of all electors.{e.note ? ` ${e.note}` : ""}</p>
      </div>
      <div className="plot" ref={stage}>
        <svg viewBox="0 0 975 610" role="img" aria-label={`Map of the ${year} result: ${dem.size} Democratic and ${51 - dem.size} Republican states, counting Washington, D.C. The table below lists each one.`}>
          {states?.map(({ code, d }) => (
            <path key={code} d={d} fill={dem.has(code) ? "var(--dem)" : "var(--rep)"} stroke="var(--bg)" strokeWidth="1.5"
              onPointerMove={(ev) => { const r = stage.current!.getBoundingClientRect(); setTip({ code, x: ev.clientX - r.left, y: ev.clientY - r.top }); }} onPointerLeave={() => setTip(undefined)} opacity={tip && tip.code !== code ? 0.72 : 1} />
          ))}
          {states?.filter((s) => !small.has(s.code)).map(({ code, at }) => <text key={code} x={at[0]} y={at[1] + 5} textAnchor="middle" style={{ fill: "#fff", fontWeight: 600, fontSize: 16, pointerEvents: "none", paintOrder: "stroke", stroke: "rgb(0 0 0 / 0.55)", strokeWidth: 3 }}>{code}</text>)}
          {!states && <text x="487" y="305" textAnchor="middle">{error ? "The map outlines did not load. The table below has every result." : "Loading map"}</text>}
        </svg>
        {tip && <div className="tip" style={{ top: Math.max(0, tip.y - 62), ...(tip.x > (stage.current?.clientWidth ?? 900) * 0.6 ? { right: `calc(100% - ${tip.x - 12}px)` } : { left: tip.x + 12 }) }}><b>{STATE_NAMES[tip.code]}</b><br /><span>{describe(tip.code)}</span></div>}
      </div>
      <div className="foot">
      <details>
        <summary>View as a table</summary>
        <div className="table-wrap tall" tabIndex={0} role="region" aria-label={`${year} results by state, table`}>
          <table><thead><tr><th scope="col">State</th><th scope="col">Won by</th><th scope="col" className="num">Electors</th></tr></thead>
            <tbody>{Object.entries(STATE_NAMES).sort((a, b) => a[1].localeCompare(b[1])).map(([code, name]) => { const s = e.split?.[code]; return <tr key={code}><th scope="row">{name}</th><td>{dem.has(code) ? "Democratic" : "Republican"}{s ? `, with ${s.count} elector to the ${s.to === "D" ? "Democrat" : "Republican"}` : ""}</td><td className="num">{e.electors[code]}</td></tr>; })}</tbody></table>
        </div>
      </details>
      <p className="source">Certified results as listed by the <a href="https://www.archives.gov/electoral-college/results">US National Archives</a> and the <a href="https://www.fec.gov/introduction-campaign-finance/election-results-and-voting-information/">Federal Election Commission</a>. Maine and Nebraska award some electors by district.</p>
      <CiteButton quiet label="Cite this data" what="for the election results" items={[
        { label: "US National Archives", source: { kind: "dataset", author: "U.S. National Archives and Records Administration", title: "Electoral College Results", url: "https://www.archives.gov/electoral-college/results" } },
        { label: "Federal Election Commission", source: { kind: "dataset", author: "Federal Election Commission", title: "Election Results and Voting Information", url: "https://www.fec.gov/introduction-campaign-finance/election-results-and-voting-information/" } },
      ]} />
      </div>
    </figure>
  );
}
