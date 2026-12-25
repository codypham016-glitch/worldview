import type { Format, UsIndicator } from "@/content/indicators";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "2026-12-24" becomes "24 Dec 2026"; "1913-12" and "1913" keep their precision. */
export function formatDate(date: string): string {
  const [y, m, d] = date.slice(0, 10).split("-");
  const name = m ? MONTHS[Number(m) - 1] : undefined;
  if (!name) return y!;
  return d ? `${Number(d)} ${name} ${y}` : `${name} ${y}`;
}
export const formatSpan = (date: string, end?: string) => (end ? `${formatDate(date)} to ${formatDate(end)}` : formatDate(date));
/** For the page as the server sends it, before the reader's own clock is known. */
export const formatDateTime = (iso: string) => `${formatDate(iso)}, ${iso.slice(11, 16)} UTC`;
const pad = (n: number) => String(n).padStart(2, "0");
/** The day and the clock time where the reader is. Runs in the browser only. */
export const localDay = (d: Date) => formatDate(`${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`);
export const localClock = (d: Date) => `${d.getHours() % 12 || 12}:${pad(d.getMinutes())}\u00a0${d.getHours() < 12 ? "AM" : "PM"}`;

const nf = (digits: number) => new Intl.NumberFormat("en-US", { maximumFractionDigits: digits, minimumFractionDigits: 0 });
const compact = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 });
const minus = (s: string) => s.replace("-", "−");

export type AnyFormat = Format | UsIndicator["format"];

function big(n: number, dense: boolean): string {
  const a = Math.abs(n);
  if (dense) return compact.format(n);
  if (a >= 1e12) return `${nf(2).format(n / 1e12)} trillion`;
  if (a >= 1e9) return `${nf(2).format(n / 1e9)} billion`;
  if (a >= 1e6) return `${nf(1).format(n / 1e6)} million`;
  return nf(0).format(n);
}
const dollars = (n: number, dense: boolean) => (n < 0 ? `-$${big(-n, dense)}` : `$${big(n, dense)}`);

/** Values for labels and tooltips. Large numbers use words so they read well aloud. */
export function formatValue(v: number, format: AnyFormat, dense = false): string {
  switch (format) {
    case "number": return minus(big(v, dense));
    case "usd": return minus(dollars(v, dense));
    case "percent": return minus(`${(Math.abs(v) < 0.05 ? 0 : v).toFixed(1)}%`);
    case "years": return `${v.toFixed(1)}${dense ? "" : " years"}`;
    case "per1000": return `${v.toFixed(1)}${dense ? "" : " per 1,000"}`;
    case "tonnes": return `${v.toFixed(1)}${dense ? "" : " metric tons"}`;
    case "thousands": return minus(big(v * 1000, dense));
    case "millions-usd": return minus(dollars(v * 1e6, dense));
    case "billions": return minus(dollars(v * 1e9, dense));
  }
}
/** Axis labels share one precision: whole numbers unless a step falls between them. */
export function formatTicks(ticks: number[], format: AnyFormat): string[] {
  const whole = ticks.every((t) => Math.abs(t - Math.round(t)) < 1e-9);
  return ticks.map((t) => { const label = formatValue(t, format, true); return whole ? label.replace(/\.0(?=%?$)/, "") : label; });
}
export const plural = (n: number, one: string, many = `${one}s`) => `${nf(0).format(n)} ${n === 1 ? one : many}`;
export const listOf = (items: string[]) => (items.length < 2 ? items.join("") : `${items.slice(0, -1).join(", ")} and ${items.at(-1)}`);
