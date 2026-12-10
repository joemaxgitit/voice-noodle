"use client";

import { useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { PREFLIGHT_CLIENTS, NUMBER_FIELDS } from "@/lib/preflight";
import type { PreflightAnswers, PreflightResult } from "@/lib/preflightGrade";

type Attempt = { id: string; user_id: string; client_no: number; score: number; created_at: string; answers: PreflightAnswers; result: PreflightResult };

/** 7:20, or 1:05:09 past an hour. */
const clock = (secs?: number) => {
  if (secs == null) return null;
  const t = Math.round(secs);
  const h = Math.floor(t / 3600);
  const m = Math.floor((t % 3600) / 60);
  const ss = String(t % 60).padStart(2, "0");
  return h ? `${h}:${String(m).padStart(2, "0")}:${ss}` : `${m}:${ss}`;
};

/* Every preflight attempt by the reps this manager can see: score, what was missed, and their Special Notes and story to review. */
export default function PreflightReview() {
  const supabase = useMemo(() => createClient(), []);
  const [rows, setRows] = useState<Attempt[] | null>(null);
  const [names, setNames] = useState<Map<string, string>>(new Map());
  const [open, setOpen] = useState<string | null>(null);
  const [err, setErr] = useState("");
  useEffect(() => {
    void (async () => {
      const { data, error } = await supabase.from("preflight_attempts").select("*").order("created_at", { ascending: false }).limit(300);
      if (error) return setErr(error.message.includes("preflight_attempts") ? "Run supabase/preflight.sql first." : error.message);
      const list = (data || []) as Attempt[];
      setRows(list);
      const ids = [...new Set(list.map((a) => a.user_id))];
      if (ids.length) {
        const { data: p } = await supabase.from("profiles").select("id, full_name").in("id", ids);
        setNames(new Map(((p || []) as { id: string; full_name: string | null }[]).map((x) => [x.id, x.full_name || "Unnamed"])));
      }
    })();
  }, [supabase]);
  // Which try this was for that rep on that client (1 = first hand-in).
  const tryNo = useMemo(() => {
    const m = new Map<string, number>();
    const seen = new Map<string, number>();
    for (const a of [...(rows ?? [])].reverse()) {
      const k = `${a.user_id}|${a.client_no}`;
      seen.set(k, (seen.get(k) ?? 0) + 1);
      m.set(a.id, seen.get(k)!);
    }
    return m;
  }, [rows]);
  const clientName = (n: number) => PREFLIGHT_CLIENTS.find((c) => c.no === n)?.name ?? `Client ${n}`;
  return (
    <main className="shell" style={{ maxWidth: 1000 }}>
      <div className="eyebrow">Training</div>
      <h1>Preflight practice</h1>
      <p className="muted">
        Each attempt a rep hands in: their score (debts pushed and fixed right, the missing debt found, and the numbers), plus their Special Notes and the story for you to review. Reps see their own
        score and which items were off, never anyone else&rsquo;s.
      </p>
      {err && <div className="error">{err}</div>}
      {!rows && !err && <p className="muted">Loading…</p>}
      {rows?.length === 0 && <p className="muted">No attempts yet.</p>}
      {rows && rows.length > 0 && (
        <p className="muted" style={{ fontSize: 13 }}>
          Time is how long they worked the client up to that hand-in, counting reading the credit report in another tab and leaving out stretches of 10+ minutes with no activity. Hand-ins
          after the first keep adding to it, so the last one is their total time to get it right.
        </p>
      )}
      <div style={{ display: "grid", gap: 8, marginTop: 12 }}>
        {rows?.map((a) => {
          const miss = a.result.rows.filter((r) => !r.ok);
          const badNums = NUMBER_FIELDS.filter((f) => a.result.numbers[f.key] === false);
          return (
            <section key={a.id} className="card">
              <button type="button" onClick={() => setOpen(open === a.id ? null : a.id)} className="row" style={{ justifyContent: "space-between", width: "100%", background: "none", border: 0, padding: 0, cursor: "pointer", textAlign: "left", font: "inherit" }}>
                <span>
                  <b>{names.get(a.user_id) ?? "…"}</b> · {clientName(a.client_no)}
                  <span className="muted"> · {new Date(a.created_at).toLocaleString(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}</span>
                </span>
                <span className="row" style={{ gap: 8, alignItems: "center" }}>
                  {clock(a.answers.active_secs) && <span className="muted" title="Time spent working this client">{clock(a.answers.active_secs)}</span>}
                  <span className="muted" style={{ fontSize: 13 }}>try {tryNo.get(a.id)}</span>
                  <span className={`pill ${a.score >= 90 ? "good" : a.score >= 70 ? "" : "poor"}`}>{a.score}%</span>
                </span>
              </button>
              {open === a.id && (
                <div style={{ marginTop: 10, fontSize: 14 }}>
                  <p style={{ margin: 0 }}>
                    <b>Debts off:</b>{" "}
                    {miss.length ? miss.map((r) => `${r.name} (${r.issue === "push" ? "push" : r.issue === "balance" ? "balance" : "added in error"})`).join(", ") : "none"}
                    {!a.result.missing_found && " · didn't add the debt the CRM missed"}
                  </p>
                  <p style={{ margin: "4px 0 0" }}>
                    <b>Numbers off:</b> {badNums.length ? badNums.map((f) => `${f.label} (${a.answers.numbers[f.key] || "blank"})`).join(", ") : "none"}
                  </p>
                  <b style={{ display: "block", marginTop: 10 }}>Special Notes</b>
                  <pre style={{ whiteSpace: "pre-wrap", font: "inherit", margin: "4px 0 0", background: "var(--soft, #f6f6f6)", padding: 8, borderRadius: 6 }}>{a.answers.notes || "(blank)"}</pre>
                  <b style={{ display: "block", marginTop: 10 }}>The story</b>
                  <pre style={{ whiteSpace: "pre-wrap", font: "inherit", margin: "4px 0 0", background: "var(--soft, #f6f6f6)", padding: 8, borderRadius: 6 }}>{a.answers.story || "(blank)"}</pre>
                </div>
              )}
            </section>
          );
        })}
      </div>
    </main>
  );
}
