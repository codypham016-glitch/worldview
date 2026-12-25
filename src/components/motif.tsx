import type { HubSlug } from "@/content/types";

const r = (n: number) => Math.round(n * 10) / 10;

/** The front of a parliament or court. It carries no seats or shares, which could be read as real figures. */
function Politics() {
  return (
    <>
      <path d="M160 26 292 80H28Z" fill="var(--border)" /><path d="M160 44 238 74H82Z" fill="var(--surface-2)" opacity="0.45" />
      <path d="M36 84h248v12H36zM24 170h272v10H24zM12 184h296v10H12z" fill="var(--text-muted)" />
      {[52, 92, 132, 172, 212, 252].map((x) => (
        <g key={x}>
          <path d={`M${x - 3} 100h22v6h-22zM${x - 3} 160h22v6h-22z`} fill="var(--text-muted)" />
          <rect x={x} y="106" width="16" height="54" fill="var(--border)" />
          <path d={`M${x + 5} 108v50M${x + 11} 108v50`} stroke="var(--surface-2)" strokeOpacity="0.4" strokeWidth="1.5" />
        </g>
      ))}
    </>
  );
}
/** Meridians, parallels and routes between places. */
function Global() {
  return (
    <g fill="none" stroke="var(--border)" strokeWidth="1.5">
      <circle cx="160" cy="150" r="124" stroke="var(--text-muted)" strokeWidth="2" />
      {[30, 66, 102].map((x) => <ellipse key={x} cx="160" cy="150" rx={x} ry="124" />)}
      <path d="M160 26v248M36 150h248" />
      {[42, 84].map((d) => { const w = r(Math.sqrt(124 ** 2 - d ** 2)); return <path key={d} d={`M${160 - w} ${150 - d}h${w * 2}`} />; })}
      <path d="M84 116C112 62 190 54 226 104M96 168C130 118 186 122 226 104" stroke="var(--text)" strokeWidth="2" />
      {[[84, 116], [226, 104], [96, 168]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="5" fill="var(--text)" stroke="none" />)}
    </g>
  );
}
/** Stacked freight containers. Nothing here should look like a chart of real figures. */
function Business() {
  const rows = [[0, 104, 62, 90, 64], [-40, 96, 104, 62, 98], [0, 62, 104, 90, 64], [-28, 104, 62, 104, 78], [0, 90, 104, 62, 64]];
  return (
    <>
      {rows.flatMap(([start, ...widths], row) => {
        let x = start!;
        return widths.map((w, i) => {
          const left = x;
          x += w;
          const light = (row * 2 + i) % 5 === 1;
          return (
            <g key={`${row}-${i}`}>
              <rect x={left + 1.5} y={row * 40 + 1.5} width={w - 3} height="37" fill={light ? "var(--text-muted)" : "var(--border)"} opacity={light ? 0.9 : (row + i) % 2 ? 0.75 : 0.45} />
              <path d={Array.from({ length: Math.floor((w - 12) / 9) }, (_, k) => `M${left + 9 + k * 9} ${row * 40 + 8}v24`).join("")} stroke="var(--surface-2)" strokeOpacity="0.35" strokeWidth="1.5" />
            </g>
          );
        });
      })}
    </>
  );
}
/** A chip and its connections. */
function Technology() {
  const pins = Array.from({ length: 7 }, (_, i) => i);
  return (
    <g fill="none" stroke="var(--border)" strokeWidth="2">
      {pins.map((i) => <path key={i} d={`M${118 + i * 14} 58V${i % 2 ? 0 : 26}h${i < 3 ? -40 : 40}M${118 + i * 14} 142V${i % 2 ? 200 : 172}h${i < 3 ? -40 : 40}M118 ${64 + i * 12}H${i % 2 ? 0 : 60}M202 ${64 + i * 12}H${i % 2 ? 320 : 262}`} />)}
      <rect x="112" y="54" width="96" height="92" rx="6" fill="var(--surface-2)" stroke="var(--text-muted)" strokeWidth="2.5" />
      {pins.slice(0, 4).flatMap((a) => pins.slice(0, 4).map((b) => <rect key={`${a}${b}`} x={124 + a * 19} y={65 + b * 18.5} width="14" height="14" rx="2" fill={(a * 3 + b * 5) % 4 === 0 ? "var(--text-muted)" : "var(--border)"} stroke="none" opacity={(a + b) % 3 === 0 ? 1 : 0.55} />))}
    </g>
  );
}
/** A neuron: cell body, branching dendrites, axon and terminals. */
function Science() {
  return (
    <g fill="none" stroke="var(--border)" strokeWidth="3" strokeLinecap="round">
      <path d="M92 96C70 74 58 60 52 26M70 66C58 62 40 62 22 52M92 104C66 108 44 116 18 142M56 114C46 104 30 100 10 104M100 116C92 142 84 158 86 190M90 150C76 158 66 168 58 184M106 88C116 62 114 44 128 14M114 56C104 44 98 32 96 14" />
      <path d="M118 102C160 104 190 86 232 94M232 94C258 98 268 76 296 62M240 95C266 104 278 118 308 124M236 95C252 116 256 138 280 164M262 82C270 64 270 50 284 34" stroke="var(--text-muted)" />
      {[138, 163, 188, 212].map((x, i) => <path key={x} d={`M${x - 8} ${[103, 100, 95, 93][i]}h15`} stroke="var(--text)" strokeWidth="9" opacity="0.85" />)}
      <circle cx="100" cy="102" r="20" fill="var(--text-muted)" stroke="none" /><circle cx="100" cy="102" r="7" fill="var(--surface-2)" stroke="none" />
      {[[296, 62], [308, 124], [280, 164], [284, 34]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="6" fill="var(--text)" stroke="none" />)}
    </g>
  );
}
/** Neutral: the ring from the logo. */
function Plain() {
  return (
    <g fill="none" stroke="var(--border)" strokeWidth="2">
      <circle cx="160" cy="100" r="58" stroke="var(--text-muted)" /><ellipse cx="160" cy="100" rx="24" ry="58" /><path d="M102 100h116" />
      <ellipse cx="160" cy="100" rx="112" ry="30" stroke="var(--text)" strokeWidth="2.5" transform="rotate(-16 160 100)" />
    </g>
  );
}
const art: Record<HubSlug, () => React.ReactNode> = { politics: Politics, "global-affairs": Global, business: Business, technology: Technology, science: Science };

/** Category illustration, used on subject cards and wherever a story has no licensed photograph. */
export function Motif({ hub }: { hub?: HubSlug }) {
  const Art = hub ? art[hub] : Plain;
  return <svg className="motif" viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><Art /></svg>;
}
