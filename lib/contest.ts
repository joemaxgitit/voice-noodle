/*
  Pat's December sales contest (temporary). $100 a day for each of the nine
  work days Dec 3-15, 2026. Points from the day's numbers -- the same daily
  report uploaded on Rotation (rep_daily):
    1 point per 50 dials, 1 point per 2 hours of talk time, 1.5 per deal.
  Highest score wins the day. Ties: December deals to date (through that
  day), then conversion (December deals per dial, through that day).
  Shown to the super admin and Pat only, and only until the end of the 16th.
*/
export const CONTEST = {
  start: "2026-12-03",
  end: "2026-12-15",
  /** The tab goes away after this day (Pacific). */
  showUntil: "2026-12-16",
  prize: 100,
  perDials: 50,
  perTalkHours: 2,
  perDeal: 1.5,
};

/** Today in Pacific time, YYYY-MM-DD. */
export const pacificToday = () => new Date().toLocaleDateString("en-CA", { timeZone: "America/Los_Angeles" });
export const contestOn = () => pacificToday() <= CONTEST.showUntil;
/** Who sees it: the super admin and Pat. */
export const contestFor = (p: { superAdmin: boolean; role?: string | null; name?: string | null }) =>
  p.superAdmin || (p.role === "admin" && /^pat(rick)?\b/i.test((p.name || "").trim()));

export type DayRow = { salesman: string; rep_id: string | null; day: string; talk_hours: number | null; calls: number | null; deals: number | null; status: string };

/** Whole blocks only: 99 dials is 1 point, 100 is 2. */
export function pointsOf(r: { calls: number | null; talk_hours: number | null; deals: number | null }) {
  const dials = Math.floor((r.calls ?? 0) / CONTEST.perDials);
  const talk = Math.floor((r.talk_hours ?? 0) / CONTEST.perTalkHours);
  const deals = (r.deals ?? 0) * CONTEST.perDeal;
  return { dials, talk, deals, total: Math.round((dials + talk + deals) * 10) / 10 };
}

export type Standing = { name: string; key: string; pts: ReturnType<typeof pointsOf>; row: DayRow; mtdDeals: number; mtdCalls: number; conv: number | null };

/** One contest day: everyone who worked, best first, with the tie-breakers applied. */
export function rankDay(day: string, rows: DayRow[], nameOf: (r: DayRow) => string): Standing[] {
  const keyOf = (r: DayRow) => r.rep_id ?? r.salesman.toLowerCase();
  const today = rows.filter((r) => r.day === day && r.status !== "absent");
  return today
    .map((r) => {
      const mtd = rows.filter((x) => keyOf(x) === keyOf(r) && x.day >= "2026-12-01" && x.day <= day);
      const mtdDeals = mtd.reduce((n, x) => n + (Number(x.deals) || 0), 0);
      const mtdCalls = mtd.reduce((n, x) => n + (Number(x.calls) || 0), 0);
      return { name: nameOf(r), key: keyOf(r), pts: pointsOf(r), row: r, mtdDeals, mtdCalls, conv: mtdCalls ? mtdDeals / mtdCalls : null };
    })
    .sort((a, b) => b.pts.total - a.pts.total || b.mtdDeals - a.mtdDeals || (b.conv ?? 0) - (a.conv ?? 0) || a.name.localeCompare(b.name));
}

/** Mon-Fri from start to end, minus company days off (none in this window). */
export function contestDays(): string[] {
  const out: string[] = [];
  for (let d = new Date(`${CONTEST.start}T12:00:00`); d <= new Date(`${CONTEST.end}T12:00:00`); d.setDate(d.getDate() + 1)) {
    if (d.getDay() !== 0 && d.getDay() !== 6) out.push(d.toLocaleDateString("en-CA"));
  }
  return out;
}
