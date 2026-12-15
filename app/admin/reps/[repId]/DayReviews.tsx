"use client";

import { printAs } from "@/lib/printAs";
import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { okToSpend, usd, useEstimate } from "@/lib/spend";
import { daysBetween, fmtTime, niceDay, niceRange, secsOf, type DayNeed, type DayReview } from "@/lib/dayReview";
import RangeCalendar from "./RangeCalendar";
import { OUTCOME_LABEL, type Outcome } from "@/lib/calls";
import { FOCUS_CHECKS } from "@/lib/coachFocus";
import type { Ctx } from "./page";

const localDay = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
const nice = (day: string) => new Date(`${day}T12:00:00`).toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" });

/** One day of the rep's calls, read together against their best call -- for a bad day. */
export default function DayReviews({ ctx }: { ctx: Ctx }) {
  const { supabase, repId, repName, history: h, reload } = ctx;
  const [day, setDay] = useState(localDay);
  const [to, setTo] = useState(localDay);
  const multi = to !== day;
  // Calls per day for the calendar dots (last ~6 months).
  const [counts, setCounts] = useState<Record<string, number>>({});
  useEffect(() => {
    const since = new Date();
    since.setDate(since.getDate() - 190);
    void supabase
      .from("calls")
      .select("call_date")
      .eq("rep_id", repId)
      .neq("source", "roleplay")
      .gte("call_date", since.toISOString().slice(0, 10))
      .limit(5000)
      .then(({ data }) => {
        const m: Record<string, number> = {};
        for (const r of (data || []) as { call_date: string | null }[]) if (r.call_date) m[r.call_date] = (m[r.call_date] ?? 0) + 1;
        setCounts(m);
      });
  }, [supabase, repId]);
  // Days in the pick that have calls -- a longer range reads more calls and costs more.
  const callDays = Object.keys(counts).filter((d) => d >= day && d <= to).length;
  const [focus, setFocus] = useState("");
  const [error, setError] = useState("");
  const [starting, setStarting] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  const est = useEstimate(supabase, "review");
  const working = h.dayReviews.find((r) => r.status === "working" && Date.now() - new Date(r.created_at).getTime() < 10 * 60000);
  const shown = h.dayReviews.find((r) => r.id === openId) ?? h.dayReviews.find((r) => r.status !== "working");

  useEffect(() => {
    if (!working) return;
    const t = setInterval(() => void reload(), 4000);
    return () => clearInterval(t);
  }, [working, reload]);

  async function run() {
    if (!(await okToSpend(supabase, (est ?? 0) * Math.max(1, callDays), multi ? "This review" : "This day review"))) return;
    setStarting(true);
    setError("");
    const token = (await supabase.auth.getSession()).data.session?.access_token;
    const res = await fetch("/api/reps/day-review", { method: "POST", headers: { Authorization: `Bearer ${token ?? ""}`, "Content-Type": "application/json" }, body: JSON.stringify({ repId, day, to, focus }) }).catch((e) => e as Error);
    setStarting(false);
    if (res instanceof Error) return setError(res.message);
    if (!res.ok) return setError((await res.json().catch(() => ({})))?.error || `Request failed (${res.status}).`);
    setOpenId(null);
    setFocus("");
    await reload();
  }

  const v = shown?.status === "done" ? (shown.review as unknown as DayReview | null) : null;

  return (
    <div style={{ marginBottom: 22 }}>
      <section className="card rx-noprint">
        <h3 className="rx-sec-title">Review a day or a stretch of days</h3>
        <p className="hint" style={{ marginTop: 0 }}>
          For a bad day (or a bad week): every call {repName.split(" ")[0]} made on those dates -- full calls, voicemails and short calls, in order -- read together against their own best call. Where the deals
          slipped, how the opening held up, and their mood through the day. Upload the day&rsquo;s calls first (Call review &rarr; A whole day).
        </p>
        <div className="row" style={{ gap: 10, alignItems: "end", flexWrap: "wrap" }}>
          <RangeCalendar
            from={day}
            to={to}
            max={localDay()}
            counts={counts}
            onChange={(f, t) => {
              setDay(f);
              setTo(t);
            }}
          />
          <label className="field" style={{ margin: 0, flex: "1 1 240px" }}>
            <span className="label">Anything to look at especially? (optional)</span>
            <input value={focus} onChange={(e) => setFocus(e.target.value)} placeholder="e.g. why nothing closed after lunch" />
          </label>
          <button className="primary" disabled={starting || !!working || !day} onClick={() => void run()}>
            {working
              ? "Reading the calls…"
              : starting
                ? "Starting…"
                : `Review ${multi ? `${niceRange(day, to)} (${daysBetween(day, to)} days)` : day === localDay() ? "today" : nice(day)}${est !== null ? ` · about ${usd(est * Math.max(1, callDays))}` : ""}`}
          </button>
        </div>
        {error && <div className="error">{error}</div>}
      </section>

      {working && (
        <div className="card rx-working" style={{ marginTop: 14 }}>
          <span className="rx-spin" aria-hidden="true" />
          <span>Reading {working.period_from ? niceRange(working.period_from, working.period_to) : "the day"}&rsquo;s calls against the best one. Takes a minute{working.period_to && working.period_to !== working.period_from ? " or two" : ""}.</span>
        </div>
      )}

      {shown?.status === "failed" && <div className="error" style={{ marginTop: 14 }}>That day review failed: {shown.error}</div>}

      {v && shown && <DayView v={v} shown={shown} ctx={ctx} />}

      {h.dayReviews.length > 1 && (
        <details style={{ marginTop: 12 }} className="rx-noprint">
          <summary className="hint" style={{ cursor: "pointer" }}>
            Earlier day reviews ({h.dayReviews.length})
          </summary>
          <table className="rx-table">
            <tbody>
              {h.dayReviews.map((r) => (
                <tr key={r.id} className="link" onClick={() => setOpenId(r.id)} style={r.id === shown?.id ? { background: "var(--ink-2)" } : undefined}>
                  <td style={{ whiteSpace: "nowrap" }}>{r.period_from ? niceRange(r.period_from, r.period_to) : ""}</td>
                  <td>{r.status === "done" ? (r.review as unknown as DayReview | null)?.headline : r.status === "working" ? "Reading…" : `Failed: ${r.error ?? ""}`}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </details>
      )}
    </div>
  );
}

type Shown = Ctx["history"]["dayReviews"][number];

/** A call moment: "#6 10:05 AM · 40:12" -- opens that call at that moment and plays it. */
function Moment({ v, n, at }: { v: DayReview; n: number; at?: string }) {
  const c = v.calls.find((x) => x.n === n);
  if (!c) return null;
  const t = secsOf(at);
  return (
    <Link href={`/admin/calls/${c.id}${t !== null ? `?t=${t}` : ""}`} className="dr-moment">
      &#9654; {v.to && c.date ? `${niceDay(c.date)} ` : ""}
      {c.time ? `${fmtTime(c.time)} call` : `Call #${n}`}
      {at ? `, ${at} in` : ""}
    </Link>
  );
}

/** The top of a day review: the day in numbers, then the two coaching needs, each ready to coach. */
function DayView({ v, shown, ctx }: { v: DayReview; shown: Shown; ctx: Ctx }) {
  const first = ctx.repName.split(" ")[0];
  const [regraded, setRegraded] = useState(0);
  useEffect(() => {
    if (!v.graded_through) return;
    void ctx.supabase
      .from("calls")
      .select("id, graded_at:grade->>graded_at")
      .in("id", v.calls.map((c) => c.id))
      .then(({ data }) => setRegraded(((data || []) as { graded_at: string | null }[]).filter((r) => r.graded_at && r.graded_at > v.graded_through!).length));
  }, [ctx.supabase, v]);
  const sc = v.score;
  const tile = (k: string, val: ReactNode) => (
    <div className="rx-tile">
      <div className="k">{k}</div>
      <div className="v">{val}</div>
    </div>
  );
  return (
    <div className="rx-review dr-print" style={{ marginTop: 14 }}>
      <div className="rx-verdict">
        <span className="badge mixed">{niceRange(v.day, v.to)}</span>
        <div>
          <div className="headline">{v.headline}</div>
          {shown.focus ? <p className="hint">Focus: {shown.focus}</p> : null}
        </div>
      </div>
      {v.funnel && v.funnel[0].n > 0 && <Glance v={v} />}
      {sc && !v.funnel && (
        <div className="rx-tiles">
          {tile("Contacts", sc.contacts)}
          {tile("Full calls", sc.full)}
          {tile("Voicemails / short", `${sc.voicemail} / ${sc.short}`)}
          {tile("Enrolled", sc.enrolled)}
          {tile("Callbacks set", sc.callbacks)}
          {tile("Furthest stage", sc.furthest || "--")}
        </div>
      )}
      {regraded > 0 && (
        <div className="note rx-noprint">
          {regraded} of these calls {regraded === 1 ? "was" : "were"} re-graded on newer grading rules since this review was written. Run the day again (above) to read the new grades.
        </div>
      )}

      {v.coach_now.length > 0 && (
        <section className="card" style={{ marginTop: 16 }}>
          <h3 className="rx-sec-title">Before the next shift</h3>
          {v.coach_now.map((f, i) => (
            <div key={i} className="rx-trend focus">
              <b>
                {i + 1}. {f.skill}
              </b>
              <p>
                <b style={{ display: "inline" }}>Drill: </b>
                {f.drill}
              </p>
              <button className="tr-sm rx-noprint" onClick={() => ctx.seedCard(`${f.skill}. Drill: ${f.drill}`, null)}>
                Make a training card from this
              </button>
            </div>
          ))}
        </section>
      )}

      {(v.needs?.length ?? 0) > 0 && (
        <>
          <h3 className="rx-sec-title" style={{ marginTop: 16 }}>
            Coach first {v.needs!.length > 1 ? "\u2014 pick one" : ""}
          </h3>
          <div className="rx-grid2">
            {v.needs!.map((nd, i) => (
              <NeedCard key={i} i={i} nd={nd} v={v} ctx={ctx} first={first} />
            ))}
          </div>
          {v.needs!.length === 1 && <p className="hint">Only one need had clear evidence today.</p>}
        </>
      )}

      {v.strength?.text && (
        <section className="card" style={{ borderColor: "var(--ok)" }}>
          <h3 className="rx-sec-title" style={{ color: "var(--ok)" }}>Protect this strength</h3>
          <p style={{ margin: 0 }}>
            {v.strength.text} {v.strength.n ? <Moment v={v} n={v.strength.n} at={v.strength.at} /> : null}
          </p>
        </section>
      )}

      {v.slipping.length > 0 && (
        <section className="card">
          <h3 className="rx-sec-title" style={{ color: "var(--bad)" }}>
            {v.needs ? "Other places deals slipped" : "Where the deals slipped"}
          </h3>
          {v.slipping.map((t, i) => (
            <div key={i} className="rx-trend bad">
              <b>{t.title}</b>
              <p className="ev">{t.evidence}</p>
              <p>
                <b style={{ display: "inline" }}>On their best call: </b>
                {t.vs_best}
              </p>
              <p>
                <b style={{ display: "inline" }}>Fix: </b>
                {t.fix}
              </p>
            </div>
          ))}
        </section>
      )}

      <section className="card">
        <h3 className="rx-sec-title">The day, call by call</h3>
        <table className="rx-table">
          <tbody>
            {v.calls.map((c) => {
              const line = v.per_call.find((p) => p.n === c.n)?.line;
              const kind = c.kind === "voicemail" ? `Voicemail \u00b7 ${c.what.replace(/^voicemail\s*/i, "message score ")}` : c.kind === "short" ? `Short call \u00b7 ${c.what}` : c.kind === "full" ? `${c.outcome ? OUTCOME_LABEL[c.outcome as Outcome] ?? c.outcome : "Call"} \u00b7 SLP ${c.slp ?? "--"}` : c.what;
              return (
                <tr key={c.n}>
                  <td style={{ whiteSpace: "nowrap" }}>
                    <Link href={`/admin/calls/${c.id}`}>
                      {v.to && c.date ? `${niceDay(c.date)} · ` : ""}
                      {c.time ? fmtTime(c.time) : `Call #${c.n}`}
                    </Link>
                  </td>
                  <td style={{ whiteSpace: "nowrap" }} className="muted">
                    {kind}
                  </td>
                  <td>{line ?? ""}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <p className="hint" style={{ marginBottom: 0 }}>
          Times are when each call started. A clip&rsquo;s &ldquo;12:30 in&rdquo; is how far into that call. Voicemail scores rate the message left, not a sales call -- they aren&rsquo;t on the same scale as SLP.
        </p>
      </section>

      <details className="fold">
        <summary>
          <span className="fold-title">More from the day</span>
          <span className="fold-preview">how the day went, mood, the opening and questions</span>
        </summary>
        <div className="fold-body">
          {v.story && (
            <section className="card">
              <h3 className="rx-sec-title">How the day went</h3>
              <p style={{ margin: 0, lineHeight: 1.55 }}>{v.story}</p>
            </section>
          )}
          <div className="rx-grid2">
            <section className="card">
              <h3 className="rx-sec-title">Mood through the day</h3>
              <p style={{ margin: 0, lineHeight: 1.55 }}>{v.mood}</p>
            </section>
            <section className="card">
              <h3 className="rx-sec-title">The opening</h3>
              <p style={{ margin: 0, lineHeight: 1.55 }}>{v.opening || "No short calls or hang-ups to read the opening from."}</p>
            </section>
          </div>
          <div className="rx-grid2">

            <section className="card">
              <h3 className="rx-sec-title">Questions to ask</h3>
              <ul className="plain-list">
                {v.questions_to_ask.map((x, i) => (
                  <li key={i}>{x}</li>
                ))}
              </ul>
            </section>
          </div>
        </div>
      </details>
      <div className="rx-noprint" style={{ marginTop: 10 }}>
        <button
          onClick={() => {
            // Paper gets this one review, opened up -- nothing else on the page.
            document.querySelectorAll<HTMLDetailsElement>(".dr-print details").forEach((d) => (d.open = true));
            printAs(`Day review - ${ctx.repName} - ${v.day}${v.to ? ` to ${v.to}` : ""}`);
          }}
        >
          Print this day review
        </button>
      </div>
      <style>{`
        .dr-moment, .dr-print .rx-table a { color: var(--live); font-weight: 600; text-decoration: none; }
        .dr-moment { display: inline-block; font-size: 13px; margin-right: 8px; white-space: nowrap; }
        .dr-moment:hover, .dr-print .rx-table a:hover { text-decoration: underline; }
        .dr-need .lbl { display: block; font-size: 12px; font-weight: 600; letter-spacing: .04em; text-transform: uppercase; color: var(--muted); margin-top: 10px; }
        .dr-need.first { border-color: var(--live); }
        @media print {
          /* No browser header/footer (date, URL, page count): margin 0 on the page, padding on the review. */
          @page { size: letter; margin: 0; }
          body * { visibility: hidden; }
          .dr-print, .dr-print * { visibility: visible; }
          .dr-print { position: absolute; left: 0; top: 0; width: 100%; box-sizing: border-box; padding: 11mm 12mm; margin: 0 !important; font-size: 9.5pt; line-height: 1.4; }
          * { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
          /* Let sections flow across pages; only keep small pieces whole, and never strand a heading. */
          .dr-print .card { padding: 9px 12px; margin: 0 0 8px; border-radius: 8px; box-shadow: none; break-inside: auto; }
          .dr-print .rx-trend, .dr-print .dr-need, .dr-print tr, .dr-print li, .dr-print .dr-funnel, .dr-print .dr-broke { break-inside: avoid; }
          .dr-print h3, .dr-print h4, .dr-print .rx-sec-title, .dr-print .dr-h4 { break-after: avoid; }
          .dr-print .rx-sec-title { font-size: 9.5pt; margin: 0 0 5px; }
          .dr-print .rx-verdict { margin: 0 0 8px; padding: 10px 12px; }
          .dr-print .headline { font-size: 14pt; line-height: 1.25; }
          .dr-print .fold > summary { display: none; }
          .dr-print .fold-body { display: block !important; }
          .dr-print .rx-grid2 { grid-template-columns: 1fr 1fr; gap: 8px; }
          .dr-print .rx-table td { padding: 4px 6px; font-size: 8.5pt; }
          .dr-print .dr-need { padding: 9px 11px; font-size: 8.8pt; }
          .dr-print .dr-need .lbl { margin-top: 6px; font-size: 7.5pt; }
          .dr-print .rx-trend { padding: 4px 0 4px 10px; margin: 0 0 6px; }
          .dr-print .rx-trend p { margin: 2px 0; }
          .dr-glance .dr-funnel { gap: 5px; }
          .dr-glance .dr-funnel .step { padding: 7px 4px 6px; }
          .dr-glance .dr-funnel .step .v { font-size: 17pt; }
          .dr-glance .dr-funnel .step .k { font-size: 7pt; }
          .dr-glance .dr-funnel .step::before { display: none; }
          .dr-glance .dr-ends .end { padding: 6px 8px; }
          .dr-glance .dr-ends .end .v { font-size: 16pt; }
          .dr-glance .dr-ends .end .k { font-size: 7pt; }
          .dr-glance .dr-ends .end .t { font-size: 7.5pt; }
          .dr-glance .dr-broke { padding: 7px 10px; margin: 6px 0 2px; }
          .dr-glance .dr-h4 { margin: 9px 0 4px; font-size: 7.5pt; }
          .dr-glance table th { font-size: 7pt; padding: 3px 6px; }
          .dr-glance .dr-tight { font-size: 8.5pt; }
          .dr-print a { color: #8a5a12 !important; }
          .dr-print .tr-sm, .dr-print button { display: none !important; }
        }
      `}</style>
    </div>
  );
}

/** "40:12" long, from seconds. */
const mmss = (secs?: number | null) => (secs == null ? "" : `${Math.floor(secs / 60)}:${String(Math.round(secs % 60)).padStart(2, "0")}`);

/**
 * The day at a glance, built for a no-deal day: the funnel (where conversations
 * dropped out), the one-line verdict, every lost deal with where and why it
 * ended, the close attempts and the callbacks to check tomorrow. Prints as
 * page one.
 */
function Glance({ v }: { v: DayReview }) {
  const f = v.funnel!;
  // The biggest drop between two steps is where the day broke.
  let worst = -1;
  let worstDrop = 0;
  for (let i = 1; i < f.length; i++) {
    const d = f[i - 1].n - f[i].n;
    if (d > worstDrop) (worst = i), (worstDrop = d);
  }
  // Every full call accounted for: where each sales conversation ended, the enrolled ones, and the calls that weren't sales.
  const ends = (() => {
    if (!v.lost) return null;
    const order = ["Opening", "Hardship", "Create the Villain", "SuperMoney (loan offer)", "SuperMoney (no loan)", "Three Options", "The Pitch", "Credit Review", "More About Bolton", "The Close", "Contract & Compliance", "The Button Up"];
    const by = new Map<string, number[]>();
    for (const l of v.lost) by.set(l.stage, [...(by.get(l.stage) ?? []), l.n]);
    const rows = [...by.entries()].sort((a, b) => (order.indexOf(a[0]) + 99) % 99 - ((order.indexOf(b[0]) + 99) % 99)).map(([label, calls]) => ({ label, calls, top: false }));
    const most = Math.max(0, ...rows.map((r) => r.calls.length));
    if (most > 1) rows.forEach((r) => (r.top = r.calls.length === most));
    const won = v.calls.filter((c) => c.kind === "full" && c.outcome === "enrolled").map((c) => c.n);
    if (won.length) rows.push({ label: "Enrolled", calls: won, top: false });
    if (v.not_sales?.length) rows.push({ label: "Not a sales call", calls: v.not_sales.map((x) => x.n), top: false });
    return rows.length ? rows : null;
  })();
  const sales = (v.lost?.length ?? 0) + v.calls.filter((c) => c.kind === "full" && c.outcome === "enrolled").length;
  const call = (n: number) => v.calls.find((c) => c.n === n);
  const when = (n: number) => {
    const c = call(n);
    return c ? `${v.to && c.date ? `${niceDay(c.date)} ` : ""}${c.time ? fmtTime(c.time) : `Call #${n}`}` : `Call #${n}`;
  };
  const asks = v.close_attempts ?? [];
  return (
    <section className="card dr-glance">
      <h3 className="rx-sec-title">The day at a glance</h3>
      {ends ? (
        <>
          <p className="dr-sub" style={{ marginBottom: 6 }}>
            Where each of the day&rsquo;s {sales} sales conversation{sales === 1 ? "" : "s"} ended{(v.not_sales?.length ?? 0) > 0 ? ` (plus ${v.not_sales!.length} call${v.not_sales!.length === 1 ? "" : "s"} that weren't sales -- listed at the end)` : ""}. Red is where the most were lost.
          </p>
          <div className="dr-ends">
            {ends.map((e) => (
              <div key={e.label} className={`end${e.top ? " drop" : ""}${e.label === "Enrolled" ? " win" : ""}${e.label === "Not a sales call" ? " other" : ""}`}>
                <div className="v">{e.calls.length}</div>
                <div className="k">{e.label === "Enrolled" || e.label === "Not a sales call" ? e.label : `Lost at ${e.label}`}</div>
                <div className="t">{e.calls.map((n) => when(n)).join(", ")}</div>
              </div>
            ))}
          </div>
        </>
      ) : (
      <>
      <p className="dr-sub" style={{ marginBottom: 6 }}>
        How far the day&rsquo;s conversations got, step by step.{worst > 0 ? ` Red is where most of them stopped: ${worstDrop} of ${f[worst - 1].n} never got to ${f[worst].label}.` : ""}
      </p>
      <div className="dr-funnel">
        {f.map((s, i) => (
          <div key={s.label} className={`step${i === worst ? " drop" : ""}${i === f.length - 1 ? " last" : ""}`}>
            <div className="v">{s.n}</div>
            <div className="k">{s.label}</div>
            {i > 0 && f[i - 1].n - s.n > 0 && (
              <div className="lost">
                {f[i - 1].n - s.n} didn&rsquo;t get here
              </div>
            )}
          </div>
        ))}
      </div>
      </>
      )}
      <p className="dr-sub">
        {v.score ? `${v.score.contacts} calls read: ${v.score.full} conversations, ${v.score.voicemail} voicemails, ${v.score.short} short calls. ` : ""}
        {(v.score?.callbacks ?? 0) > 0 ? `${v.score!.callbacks} callback${v.score!.callbacks === 1 ? "" : "s"} set.` : ""}
      </p>
      {v.broke && <p className="dr-broke">{v.broke}</p>}

      {(v.lost?.length ?? 0) > 0 && (
        <>
          <h4 className="dr-h4">Where each deal was lost</h4>
          <div style={{ overflowX: "auto" }}>
            <table className="rx-table dr-lost">
              <thead>
                <tr>
                  <th>Call</th>
                  <th>Client</th>
                  <th>Length</th>
                  <th>Lost at</th>
                  <th>What ended it</th>
                  <th>What happened</th>
                </tr>
              </thead>
              <tbody>
                {v.lost!.map((l) => {
                  const c = call(l.n);
                  const t = secsOf(l.at);
                  return (
                    <tr key={l.n}>
                      <td style={{ whiteSpace: "nowrap" }}>{c ? <Link href={`/admin/calls/${c.id}${t !== null ? `?t=${t}` : ""}`}>{when(l.n)}</Link> : when(l.n)}</td>
                      <td style={{ whiteSpace: "nowrap" }}>{c?.client ?? ""}</td>
                      <td style={{ whiteSpace: "nowrap" }}>{mmss(c?.secs)}</td>
                      <td style={{ whiteSpace: "nowrap" }}>
                        <b>{l.stage}</b>
                        {l.at ? <span className="muted">, {l.at} in</span> : null}
                      </td>
                      <td>{l.ended}</td>
                      <td>{l.note}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}

      <div className="rx-grid2" style={{ marginTop: 10 }}>
        <div>
          <h4 className="dr-h4">Asked for the sale</h4>
          {asks.length ? (
            <ul className="plain-list dr-tight">
              {asks.map((a) => (
                <li key={a.n}>
                  <b>{when(a.n)}</b>: {a.count === 0 ? <span style={{ color: "var(--bad)", fontWeight: 600 }}>never asked</span> : `asked ${a.count === 1 ? "once" : `${a.count} times`}`}
                  {a.note && !/^(never asked|asked (once|\d+ times))[.,]?$/i.test(a.note.trim()) ? <span className="muted"> · {a.note.replace(/^(never asked|asked (once|\d+ times))[,;]?\s*/i, "")}</span> : null}
                </li>
              ))}
            </ul>
          ) : (
            <p className="muted dr-tight">{(f.find((x) => x.label === "The Pitch")?.n ?? 0) > 0 ? "Not read for this review -- run the day again." : "No call reached the pitch."}</p>
          )}
        </div>
        <div>
          <h4 className="dr-h4">Callbacks to check tomorrow</h4>
          {(v.callbacks_set?.length ?? 0) > 0 ? (
            <ul className="plain-list dr-tight">
              {v.callbacks_set!.map((c) => (
                <li key={c.n}>
                  <b>{call(c.n)?.client ?? when(c.n)}</b> · {c.when === "no set time" ? <span style={{ color: "var(--bad)", fontWeight: 600 }}>no set time</span> : c.when}
                  {c.promised ? <span className="muted"> · {c.promised}</span> : null}
                </li>
              ))}
            </ul>
          ) : (
            <p className="muted dr-tight">{(v.score?.callbacks ?? 0) > 0 ? "Not read for this review -- run the day again." : "None set."}</p>
          )}
        </div>
      </div>
      {(v.not_sales?.length ?? 0) > 0 && (
        <p className="dr-sub" style={{ marginTop: 10 }}>
          <b>Not sales calls:</b> {v.not_sales!.map((x) => `${when(x.n)} (${x.what})`).join(" · ")}
        </p>
      )}
      <style>{`
        .dr-funnel { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 6px; margin: 4px 0 8px; }
        .dr-funnel .step { position: relative; border: 1px solid var(--line); border-radius: 10px; padding: 10px 8px 8px; text-align: center; background: var(--ink-2); }
        .dr-funnel .step:not(:first-child)::before { content: "›"; position: absolute; left: -7px; top: 50%; transform: translateY(-50%); color: var(--muted); font-weight: 700; }
        .dr-funnel .step .v { font-size: 26px; font-weight: 800; letter-spacing: -.02em; line-height: 1; }
        .dr-funnel .step .k { font-size: 11px; font-weight: 700; letter-spacing: .06em; text-transform: uppercase; color: var(--muted); margin-top: 4px; }
        .dr-funnel .step .lost { font-size: 11px; color: var(--muted); margin-top: 2px; }
        .dr-funnel .step.drop { border-color: var(--bad); background: rgba(224, 104, 95, .08); }
        .dr-funnel .step.drop .lost { color: var(--bad); font-weight: 700; }
        .dr-funnel .step.last .v { color: var(--live); }
        .dr-ends { display: grid; grid-template-columns: repeat(auto-fit, minmax(130px, 1fr)); gap: 6px; margin: 4px 0 8px; }
        .dr-ends .end { border: 1px solid var(--line); border-radius: 10px; padding: 9px 10px 8px; background: var(--ink-2); }
        .dr-ends .end .v { font-size: 24px; font-weight: 800; line-height: 1; }
        .dr-ends .end .k { font-size: 11px; font-weight: 700; letter-spacing: .05em; text-transform: uppercase; color: var(--muted); margin-top: 4px; }
        .dr-ends .end .t { font-size: 12px; color: var(--muted); margin-top: 3px; line-height: 1.35; }
        .dr-ends .end.drop { border-color: var(--bad); background: rgba(224, 104, 95, .08); }
        .dr-ends .end.drop .v, .dr-ends .end.drop .k { color: var(--bad); }
        .dr-ends .end.win .v { color: var(--ok); }
        .dr-ends .end.other { border-style: dashed; }
        .dr-sub { margin: 0; font-size: 13px; color: var(--muted); }
        .dr-broke { margin: 10px 0 2px; padding: 10px 12px; border-left: 4px solid var(--live); background: var(--ink-3); border-radius: 0 8px 8px 0; font-weight: 600; line-height: 1.45; }
        .dr-h4 { font-size: 12px; font-weight: 700; letter-spacing: .08em; text-transform: uppercase; color: var(--muted); margin: 14px 0 6px; }
        .dr-lost td { vertical-align: top; font-size: 13.5px; }
        .dr-tight { margin: 0; font-size: 13.5px; line-height: 1.5; }
        @media (max-width: 640px) { .dr-funnel { grid-template-columns: repeat(3, minmax(0, 1fr)); } .dr-funnel .step::before { display: none; } }
      `}</style>
    </section>
  );
}

/** One of the day's two coaching needs: the moments that prove it, the fix, the drill, the check, a question -- and Coach this. */
function NeedCard({ i, nd, v, ctx, first }: { i: number; nd: DayNeed; v: DayReview; ctx: Ctx; first: string }) {
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  async function coach() {
    setBusy(true);
    setMsg("");
    const callId = v.calls.find((c) => c.n === nd.moments[0]?.n)?.id ?? null;
    const { data: act } = await ctx.supabase.from("coaching_focus").select("id").eq("rep_id", ctx.repId).eq("status", "active");
    for (const a of (act || []) as { id: string }[]) await ctx.supabase.from("coaching_focus").update({ status: "replaced", finished_at: new Date().toISOString() }).eq("id", a.id);
    const d = new Date();
    const z = (n: number) => String(n).padStart(2, "0");
    const { error } = await ctx.supabase.from("coaching_focus").insert({
      org_id: ctx.orgId,
      rep_id: ctx.repId,
      call_id: callId,
      skill: nd.title,
      title: nd.title,
      next_call: nd.coach || null,
      drill: nd.drill || null,
      check_for: nd.check || null,
      shared: false,
      started_local: `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())} ${z(d.getHours())}:${z(d.getMinutes())}`,
    });
    setBusy(false);
    setMsg(error ? (/coaching_focus/.test(error.message) ? "Run supabase/coaching_focus.sql first." : error.message) : `Tracking it on the next ${FOCUS_CHECKS} calls ${first} makes. Send it to ${first}'s home page from the call page if you want.`);
  }
  return (
    <section className={`card dr-need${i === 0 ? " first" : ""}`} style={{ margin: 0 }}>
      <small className="muted">#{i + 1}</small>
      <div style={{ fontSize: 17, fontWeight: 700, margin: "2px 0 4px" }}>{nd.title}</div>
      {nd.why && <small className="muted">{nd.why}</small>}
      {nd.moments.length > 0 && (
        <>
          <span className="lbl">Hear it</span>
          {nd.moments.map((m, k) => (
            <div key={k} style={{ margin: "2px 0" }}>
              <Moment v={v} n={m.n} at={m.at} /> <span>{m.note}</span>
            </div>
          ))}
        </>
      )}
      <span className="lbl">Coach</span>
      <b>{nd.coach}</b>
      {nd.drill && (
        <>
          <span className="lbl">Practice</span>
          {nd.drill}
        </>
      )}
      {nd.check && (
        <>
          <span className="lbl">How you&rsquo;ll know it worked</span>
          {nd.check}
        </>
      )}
      {nd.ask && (
        <>
          <span className="lbl">Ask {first}</span>
          &ldquo;{nd.ask}&rdquo;
        </>
      )}
      <div className="rx-noprint" style={{ marginTop: 10 }}>
        <button className="primary" disabled={busy} onClick={() => void coach()}>
          Coach this
        </button>
        {msg && <small className="muted" style={{ display: "block", marginTop: 6 }}>{msg}</small>}
      </div>
    </section>
  );
}
