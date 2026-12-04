"use client";

import { useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useMode } from "@/lib/superMode";
import { displayName } from "@/lib/kpi";
import { fmtDay, fmtHours, readDay } from "@/lib/rotation";
import { readSheet } from "@/lib/xlsx";
import { CONTEST, contestDays, contestFor, pacificToday, rankDay, type DayRow } from "@/lib/contest";
import "../calls/calls.css";
import "../reps/reps.css";

/*
  Pat's December contest (lib/contest.ts): each day's winner from the daily
  report uploaded on Rotation. Temporary -- the super admin and Pat only,
  gone from the menu after the 16th.
*/
export default function Contest() {
  const supabase = useMemo(() => createClient(), []);
  const mode = useMode();
  const [me, setMe] = useState<{ role: string | null; name: string | null } | null>(null);
  const [rows, setRows] = useState<DayRow[] | null>(null);
  const [names, setNames] = useState<Map<string, string>>(new Map());
  const [open, setOpen] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  // A mid-shift check: today's dashboard so far, ranked by contest points. Never saved.
  const [people, setPeople] = useState<{ id: string; full_name: string | null; kpi_name?: string | null }[]>([]);
  const [mid, setMid] = useState<{ at: string; rows: DayRow[] } | null>(null);
  const [midErr, setMidErr] = useState("");
  const [midCopied, setMidCopied] = useState(false);

  useEffect(() => {
    void (async () => {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session) return;
      const { data: p } = await supabase.from("profiles").select("role, full_name").eq("id", session.user.id).single();
      setMe({ role: (p?.role as string) ?? null, name: (p?.full_name as string) ?? null });
      const [{ data }, { data: people }] = await Promise.all([
        supabase.from("rep_daily").select("salesman, rep_id, day, talk_hours, calls, deals, status").gte("day", "2026-12-01").lte("day", CONTEST.end).limit(5000),
        supabase.from("profiles").select("id, full_name, kpi_name"),
      ]);
      setPeople((people || []) as { id: string; full_name: string | null; kpi_name?: string | null }[]);
      setRows((data || []) as DayRow[]);
      setNames(new Map(((people || []) as { id: string; full_name: string | null }[]).map((x) => [x.id, x.full_name || ""])));
    })();
  }, [supabase]);

  if (!mode.loaded || !me) return null;
  if (!contestFor({ superAdmin: mode.superAdmin, role: me.role, name: me.name }))
    return (
      <main className="shell">
        <p className="muted">This page isn&rsquo;t available.</p>
      </main>
    );

  const nameOf = (r: DayRow) => (r.rep_id && names.get(r.rep_id)) || displayName(r.salesman);
  const today = pacificToday();
  const days = contestDays();
  const ranked = days.map((d) => ({ day: d, list: rows ? rankDay(d, rows, nameOf) : [] }));
  const winners = ranked.filter((d) => d.list.length);
  const tally = new Map<string, { name: string; wins: number }>();
  for (const d of winners) {
    const w = d.list[0];
    tally.set(w.key, { name: w.name, wins: (tally.get(w.key)?.wins ?? 0) + 1 });
  }
  const board = [...tally.values()].sort((a, b) => b.wins - a.wins || a.name.localeCompare(b.name));
  const pct = (x: number | null) => (x === null ? "--" : `${(x * 100).toFixed(1)}%`);
  const short = (d: string) => fmtDay(d);

  async function readMid(f: File) {
    setMidErr("");
    try {
      const grid = readSheet(f.name, new Uint8Array(await f.arrayBuffer()));
      const r = readDay(grid, people);
      const day = pacificToday();
      setMid({
        at: new Date().toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", timeZone: "America/Los_Angeles" }),
        rows: r.rows.map((x) => ({ salesman: x.salesman, rep_id: x.rep_id, day, talk_hours: x.numbers.talk_hours, calls: x.numbers.calls, deals: x.numbers.deals, status: "worked" })),
      });
    } catch (e) {
      setMidErr(`Couldn't read ${f.name}: ${e instanceof Error ? e.message : String(e)}`);
    }
  }
  // Today's partial numbers on top of the saved days before it (for the December-deals tie-break).
  const midList = mid && rows ? rankDay(pacificToday(), [...rows.filter((r) => r.day < pacificToday()), ...mid.rows], nameOf).filter((s) => s.pts.total > 0 || (s.row.calls ?? 0) > 0) : [];
  // For Teams: medals, points first, a short breakdown, and the tie rule when the top is tied.
  const midText = (() => {
    if (!mid) return "";
    const top = midList.slice(0, 10);
    const medal = ["🥇", "🥈", "🥉"];
    const tied = (i: number) => top.some((x, j) => j !== i && x.pts.total === top[i].pts.total);
    const d = (x: (typeof top)[number]) => `${x.row.deals ?? 0} deal${x.row.deals === 1 ? "" : "s"}`;
    return [
      `🏆 DECEMBER CONTEST · ${fmtDay(pacificToday())} · as of ${mid.at}`,
      `$${CONTEST.prize} to today's top score`,
      "",
      ...top.map((x, i) => `${medal[i] ?? `${i + 1}.`} ${x.name} · ${x.pts.total} pts${tied(i) ? " (tied)" : ""}  —  ${d(x)} · ${x.row.calls ?? 0} dials · ${fmtHours(x.row.talk_hours)} talk`),
      "",
      `Scoring: 50 dials = 1 pt · 2 hrs talk = 1 pt · each deal = 1.5 pts`,
      ...(top.length > 1 && top[0].pts.total === top[1].pts.total ? ["Tied at the top? Most December deals wins, then conversion."] : []),
    ].join("\n");
  })();

  const copyText = [
    `December contest winners (${CONTEST.start.slice(5).replace("-", "/")}–${CONTEST.end.slice(5).replace("-", "/")}), $${CONTEST.prize} a day`,
    ...winners.map((d) => `${short(d.day)}: ${d.list[0].name} — ${d.list[0].pts.total} pts`),
    "",
    ...board.map((b) => `${b.name}: ${b.wins} day${b.wins === 1 ? "" : "s"} = $${b.wins * CONTEST.prize}`),
  ].join("\n");

  return (
    <main className="shell" style={{ maxWidth: 1000 }}>
      <div className="eyebrow">Temporary &middot; Pat and Max only &middot; leaves the menu after Dec 16</div>
      <h1>December contest</h1>
      <p className="muted" style={{ maxWidth: "72ch" }}>
        ${CONTEST.prize} a day, Dec 3&ndash;15 (nine work days). 1 point per {CONTEST.perDials} dials, 1 per {CONTEST.perTalkHours} hours of talk time, {CONTEST.perDeal} per deal (whole blocks: 99 dials is 1 point). Highest score wins the day; ties go to December deals to date, then
        conversion (December deals per dial). Numbers come from the daily report you upload on Rotation, so each day shows once its report is in.
      </p>

      {today >= CONTEST.start && today <= CONTEST.end && (
        <section className="card" style={{ marginTop: 14 }}>
          <b>Mid-shift check</b>
          <p className="muted" style={{ margin: "4px 0 8px", fontSize: 14 }}>
            Upload today&rsquo;s dashboard any time during the shift to see where the contest stands right now, then copy it for the team chat. Nothing is saved &mdash; Rotation and the final results still come from the end-of-day report.
          </p>
          <input type="file" accept=".xlsx,.xls,.csv" onChange={(e) => e.target.files?.[0] && void readMid(e.target.files[0])} />
          {midErr && <div className="error">{midErr}</div>}
          {mid && (
            <>
              <div className="row" style={{ justifyContent: "space-between", alignItems: "center", marginTop: 10, gap: 8, flexWrap: "wrap" }}>
                <b>As of {mid.at}</b>
                <button
                  className="btn primary"
                  onClick={() => {
                    void navigator.clipboard.writeText(midText).then(() => {
                      setMidCopied(true);
                      setTimeout(() => setMidCopied(false), 1500);
                    });
                  }}
                >
                  {midCopied ? "Copied" : "Copy for the team chat"}
                </button>
              </div>
              <table className="rx-table" style={{ marginTop: 6 }}>
                <thead>
                  <tr>
                    <th>Rep</th>
                    <th className="num">Dials</th>
                    <th className="num">Talk</th>
                    <th className="num">Deals</th>
                    <th className="num">Points</th>
                  </tr>
                </thead>
                <tbody>
                  {midList.map((x, i) => (
                    <tr key={x.key}>
                      <td>
                        {i + 1}. {x.name}
                      </td>
                      <td className="num">{x.row.calls ?? "--"}</td>
                      <td className="num">{fmtHours(x.row.talk_hours)}</td>
                      <td className="num">{x.row.deals ?? 0}</td>
                      <td className="num">
                        <b>{x.pts.total}</b>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </>
          )}
        </section>
      )}

      {board.length > 0 && (
        <section className="card" style={{ marginTop: 14 }}>
          <div className="row" style={{ justifyContent: "space-between", flexWrap: "wrap", gap: 8 }}>
            <b>Payouts so far</b>
            <button
              className="btn"
              onClick={() => {
                void navigator.clipboard.writeText(copyText).then(() => {
                  setCopied(true);
                  setTimeout(() => setCopied(false), 1500);
                });
              }}
            >
              {copied ? "Copied" : "Copy for payroll"}
            </button>
          </div>
          <p style={{ margin: "8px 0 0", display: "flex", gap: 8, flexWrap: "wrap" }}>
            {board.map((b) => (
              <span key={b.name} className="pill good">
                {b.name}: {b.wins} &times; ${CONTEST.prize} = ${b.wins * CONTEST.prize}
              </span>
            ))}
          </p>
        </section>
      )}

      {rows === null && <p className="muted">Loading&hellip;</p>}
      {rows &&
        ranked.map(({ day, list }) => {
          const future = day > today;
          const w = list[0];
          const tie = list[1] && list[1].pts.total === w?.pts.total;
          return (
            <section key={day} className="card" style={{ marginTop: 12 }}>
              <div className="row" style={{ justifyContent: "space-between", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
                <b>{short(day)}</b>
                {w ? (
                  <span>
                    <span className="pill good">
                      Winner: {w.name} &middot; {w.pts.total} pts
                    </span>
                    {tie && <small className="muted"> &middot; tie broken by {list[1].mtdDeals !== w.mtdDeals ? "December deals" : "conversion"}</small>}{" "}
                    <button className="link-btn" onClick={() => setOpen(open === day ? null : day)}>
                      {open === day ? "Hide" : "Everyone"}
                    </button>
                  </span>
                ) : (
                  <small className="muted">{future ? "Coming up" : "Waiting for this day's report on Rotation"}</small>
                )}
              </div>
              {w && open === day && (
                <table className="rx-table" style={{ marginTop: 8 }}>
                  <thead>
                    <tr>
                      <th>Rep</th>
                      <th className="num">Dials</th>
                      <th className="num">Talk</th>
                      <th className="num">Deals</th>
                      <th className="num">Points</th>
                      <th className="num">Dec deals</th>
                      <th className="num">Conversion</th>
                    </tr>
                  </thead>
                  <tbody>
                    {list.map((s, i) => (
                      <tr key={s.key}>
                        <td>
                          {i + 1}. {s.name}
                        </td>
                        <td className="num" title={`${s.pts.dials} pts`}>
                          {s.row.calls ?? "--"}
                        </td>
                        <td className="num" title={`${s.pts.talk} pts`}>
                          {fmtHours(s.row.talk_hours)}
                        </td>
                        <td className="num" title={`${s.pts.deals} pts`}>
                          {s.row.deals ?? 0}
                        </td>
                        <td className="num">
                          <b>{s.pts.total}</b>
                        </td>
                        <td className="num">{s.mtdDeals}</td>
                        <td className="num">{pct(s.conv)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </section>
          );
        })}
    </main>
  );
}
