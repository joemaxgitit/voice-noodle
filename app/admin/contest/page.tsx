"use client";

import { useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useMode } from "@/lib/superMode";
import { displayName } from "@/lib/kpi";
import { fmtDay, fmtHours, readDay } from "@/lib/rotation";
import { readSheet } from "@/lib/xlsx";
import { BOARD_ROWS, drawBoard } from "@/lib/contestImage";
import { CONTEST, contestDays, contestFor, pacificToday, rankDay, readMonth, withMonth, type DayRow, type MonthStat } from "@/lib/contest";
import { displayName as tidyName, matchRep } from "@/lib/kpi";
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
  const [month, setMonth] = useState<{ file: string; stats: Map<string, MonthStat> } | null>(null);
  const [midCopied, setMidCopied] = useState(false);
  const [boardImg, setBoardImg] = useState<{ url: string; blob: Blob } | null>(null);
  const [imgMsg, setImgMsg] = useState("");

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
  async function readMonthFile(f: File) {
    setMidErr("");
    try {
      const grid = readSheet(f.name, new Uint8Array(await f.arrayBuffer()));
      // Same key as the day's rows: the rep's account when the name matches one, else the tidied name.
      const stats = readMonth(grid, (n) => matchRep(n, people) ?? tidyName(n).toLowerCase());
      setMonth({ file: f.name, stats });
    } catch (e) {
      setMidErr(`Couldn't read ${f.name}: ${e instanceof Error ? e.message : String(e)}`);
    }
  }
  const midList = mid && rows ? withMonth(rankDay(pacificToday(), [...rows.filter((r) => r.day < pacificToday()), ...mid.rows], nameOf), month?.stats ?? null).filter((s) => s.pts.total > 0 || (s.row.calls ?? 0) > 0) : [];
  // For Teams: one line per rep with a divider line between them, like the table on the page.
  const midText = mid
    ? [
        `December contest, ${fmtDay(pacificToday())}: standings as of ${mid.at}`,
        `($${CONTEST.prize} to today's top score: 1 pt per ${CONTEST.perDials} dials, 1 per ${CONTEST.perTalkHours} hrs talk, ${CONTEST.perDeal} per deal)`,
        "",
        midList
          .slice(0, 10)
          .map((x, i) => `${i + 1}. ${x.name}: ${x.pts.total} pts (${x.row.calls ?? 0} dials, ${fmtHours(x.row.talk_hours)} talk, ${x.row.deals ?? 0} deal${x.row.deals === 1 ? "" : "s"})`)
          .join("\n------------------------------\n"),
      ].join("\n")
    : "";

  /** Copies the standings as a table, the same look as the Deal Clip (plain text underneath for chats that don't take tables). */
  async function copyMid() {
    if (!mid) return;
    const esc = (t: string) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    const td = "border:1px solid #bbb;padding:4px 8px";
    const title = `December Contest · ${fmtDay(pacificToday())} · as of ${mid.at}`;
    const COLS = ["Points", "Deals", "Dials", "Talk"];
    const html =
      `<table style="border-collapse:collapse;font-family:Arial,sans-serif;font-size:13px">` +
      `<tr><td align="left" style="${td};text-align:left;background:#222;color:#fff;font-weight:bold"><b>${esc(title)}</b></td>${COLS.map((c) => `<th style="${td};background:#222;color:#fff">${c}</th>`).join("")}</tr>` +
      midList
        .map((x, i) => `<tr><td align="left" style="${td};text-align:left">${i + 1}. ${esc(x.name)}</td>${[String(x.pts.total), String(x.row.deals ?? 0), String(x.row.calls ?? 0), fmtHours(x.row.talk_hours)].map((c) => `<td style="${td};text-align:center">${c}</td>`).join("")}</tr>`)
        .join("") +
      `<tr><td colspan="5" style="${td};text-align:left;color:#555">$${CONTEST.prize} to today's top score · 1 pt per ${CONTEST.perDials} dials · 1 per ${CONTEST.perTalkHours} hrs talk · ${CONTEST.perDeal} per deal</td></tr>` +
      `</table>`;
    try {
      await navigator.clipboard.write([new ClipboardItem({ "text/html": new Blob([html], { type: "text/html" }), "text/plain": new Blob([midText], { type: "text/plain" }) })]);
    } catch {
      await navigator.clipboard.writeText(midText);
    }
    setMidCopied(true);
    setTimeout(() => setMidCopied(false), 2000);
  }

  /** The standings on the Christmas board image: everyone (up to 14 rows), ready to copy or download. */
  async function makeBoard() {
    if (!mid) return;
    setImgMsg("Making the image…");
    try {
      const d = new Date(`${pacificToday()}T12:00:00`);
      const date = `${d.toLocaleDateString("en-US", { weekday: "short" })}, ${d.toLocaleDateString("en-US", { month: "short" })} ${d.getDate()} • standings as of ${mid.at}`.toUpperCase();
      const blob = await drawBoard(
        date,
        midList.slice(0, BOARD_ROWS).map((x) => ({ name: x.name, pts: String(x.pts.total), dials: String(x.row.calls ?? 0), talk: fmtHours(x.row.talk_hours), deals: String(x.row.deals ?? 0) }))
      );
      if (boardImg) URL.revokeObjectURL(boardImg.url);
      setBoardImg({ url: URL.createObjectURL(blob), blob });
      setImgMsg("");
    } catch (e) {
      setImgMsg(e instanceof Error ? e.message : String(e));
    }
  }
  async function copyBoard() {
    if (!boardImg) return;
    try {
      await navigator.clipboard.write([new ClipboardItem({ "image/png": boardImg.blob })]);
      setImgMsg("Copied -- paste it in the team chat.");
    } catch {
      setImgMsg("This browser won't copy images -- use Download instead.");
    }
  }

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
          <div className="retention-fields">
            <label className="field">
              <span>Today&rsquo;s dashboard</span>
              <input type="file" accept=".xlsx,.xls,.csv" onChange={(e) => e.target.files?.[0] && void readMid(e.target.files[0])} />
            </label>
            <label className="field">
              <span>This month&rsquo;s dashboard (optional, for ties: December deals, then closing ratio)</span>
              <input type="file" accept=".xlsx,.xls,.csv" onChange={(e) => e.target.files?.[0] && void readMonthFile(e.target.files[0])} />
            </label>
          </div>
          {midErr && <div className="error">{midErr}</div>}
          {mid && (
            <>
              <div className="row" style={{ justifyContent: "space-between", alignItems: "center", marginTop: 10, gap: 8, flexWrap: "wrap" }}>
                <b>As of {mid.at}</b>
                <span className="row" style={{ gap: 8 }}>
                <button className="btn" onClick={() => void makeBoard()}>
                  Make the image
                </button>
                <button
                  className="btn primary"
                  onClick={() => {
                    void copyMid();
                  }}
                >
                  {midCopied ? "Copied" : "Copy for the team chat"}
                </button>
                </span>
              </div>
              {imgMsg && <p className="muted" style={{ margin: "6px 0 0" }}>{imgMsg}</p>}
              {boardImg && (
                <div style={{ marginTop: 10 }}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={boardImg.url} alt="December contest standings" style={{ width: "100%", borderRadius: 10 }} />
                  <div className="row" style={{ gap: 8, marginTop: 8 }}>
                    <button className="btn primary" onClick={() => void copyBoard()}>
                      Copy image
                    </button>
                    <a className="btn" href={boardImg.url} download={`december-contest-${pacificToday()}.png`} style={{ textDecoration: "none" }}>
                      Download
                    </a>
                  </div>
                </div>
              )}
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
