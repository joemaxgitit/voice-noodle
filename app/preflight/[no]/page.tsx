"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { readViewAs } from "@/lib/viewAs";
import { NUMBER_FIELDS, PREFLIGHT_CLIENTS, type CrmRow } from "@/lib/preflight";
import type { PreflightResult } from "@/lib/preflightGrade";

/*
  One preflight exercise: the practice CRM's Debt / Creditors tab (the real CRM
  can't hold a mock client's minimum payments), Special Notes, the story, and
  the preflight numbers. The CRM starts with mistakes planted on purpose. A
  draft is kept in this browser until it's handed in.
*/
const usd = (n: number) => `$${n.toLocaleString(undefined, { maximumFractionDigits: 2 })}`;
const TYPES = ["CreditCard", "InstallmentLoan", "Collection", "ChargeAccount", "AutoLoan", "Mortgage", "Educational"];
const WHOSE = ["Individual", "Joint", "Authorized User", "Co-Signer", "Co-Borrower"];

/** active_secs: time spent working this client (it keeps counting while they read the credit report in another tab, and stops after 10 minutes with no activity here). */
type Draft = { rows: CrmRow[]; numbers: Record<string, string>; notes: string; story: string; active_secs?: number; started_at?: string };
const IDLE_MS = 10 * 60_000;

export default function PreflightExercise() {
  const { no } = useParams<{ no: string }>();
  const client = PREFLIGHT_CLIENTS.find((c) => String(c.no) === no);
  const draftKey = `vn-preflight-${no}`;
  const fresh = (): Draft => ({ rows: (client?.rows ?? []).map((r) => [...r] as CrmRow), numbers: {}, notes: "", story: "", active_secs: 0, started_at: new Date().toISOString() });
  const [d, setD] = useState<Draft>(fresh);
  const [filter, setFilter] = useState<"All" | "Yes" | "No">("All");
  const [result, setResult] = useState<PreflightResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const viewing = typeof window !== "undefined" && !!readViewAs();

  useEffect(() => {
    try {
      const saved = localStorage.getItem(draftKey);
      if (saved) setD(JSON.parse(saved) as Draft);
    } catch {
      /* no saved draft */
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draftKey]);
  // The clock: adds the time since the last tick while they've been active here in the last 10 minutes.
  useEffect(() => {
    let lastActive = Date.now();
    let lastTick = Date.now();
    const mark = () => (lastActive = Date.now());
    const evs = ["pointerdown", "keydown", "input", "scroll", "focus"] as const;
    evs.forEach((e) => window.addEventListener(e, mark, { passive: true, capture: true }));
    const t = window.setInterval(() => {
      const now = Date.now();
      const add = now - lastActive < IDLE_MS ? Math.min(now - lastTick, IDLE_MS) : 0;
      lastTick = now;
      if (add > 0) setD((x) => ({ ...x, active_secs: (x.active_secs ?? 0) + add / 1000, started_at: x.started_at ?? new Date().toISOString() }));
    }, 5000);
    return () => {
      window.clearInterval(t);
      evs.forEach((e) => window.removeEventListener(e, mark, { capture: true }));
    };
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(draftKey, JSON.stringify(d));
    } catch {
      /* private mode: no draft */
    }
  }, [d, draftKey]);

  const yes = useMemo(() => d.rows.filter((r) => r[4] === "Yes"), [d.rows]);
  const totals = { accts: yes.length, bal: yes.reduce((s, r) => s + (Number(r[5]) || 0), 0), pay: yes.reduce((s, r) => s + (Number(r[6]) || 0), 0) };
  const wrong = useMemo(() => {
    const m = new Map<string, string>();
    for (const r of result?.rows ?? []) if (!r.ok) m.set(r.acct, r.issue === "push" ? "Push is wrong" : r.issue === "balance" ? "Balance is wrong" : "Shouldn't be added");
    return m;
  }, [result]);

  if (!client) return <main className="shell">Not found.</main>;

  const setRow = (i: number, col: number, v: string | number) =>
    setD((x) => {
      const rows = x.rows.map((r) => [...r] as CrmRow);
      (rows[i] as (string | number)[])[col] = v;
      return { ...x, rows };
    });
  const addDebt = () => setD((x) => ({ ...x, rows: [...x.rows, ["NEW DEBT", "CreditCard", "Individual", "", "Yes", 0, 0, 0]] }));
  const reset = () => {
    if (!confirm("Start this client over? Your changes are cleared.")) return;
    setD(fresh());
    setResult(null);
  };

  async function handIn() {
    setBusy(true);
    setMsg("");
    const res = await fetch("/api/preflight/check", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ client: client!.no, ...d, active_secs: Math.round(d.active_secs ?? 0) }) });
    const j = (await res.json().catch(() => ({}))) as { result?: PreflightResult; saved?: boolean; error?: string };
    setBusy(false);
    if (!res.ok || !j.result) return setMsg(j.error || `Couldn't check it (${res.status}).`);
    setResult(j.result);
    setMsg(j.saved ? "" : "Checked, but it couldn't be saved for your manager.");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  const cell: React.CSSProperties = { padding: "4px 6px", borderBottom: "1px solid var(--line, #e5e5e5)", fontSize: 13, whiteSpace: "nowrap" };
  const inp: React.CSSProperties = { width: 90, font: "inherit", fontSize: 13, padding: "2px 4px" };

  return (
    <main className="shell" style={{ maxWidth: 1180 }}>
      <Link href="/preflight" className="muted" style={{ fontSize: 13 }}>
        ← All practice clients
      </Link>
      <h1 style={{ marginBottom: 4 }}>{client.name}</h1>
      <p className="muted" style={{ marginTop: 0 }}>
        {client.city} · age {client.age}
      </p>

      {result && (
        <section className="card" style={{ marginBottom: 14, borderColor: result.score >= 90 ? "var(--good, #2e7d32)" : undefined }}>
          <b style={{ fontSize: 18 }}>{result.score}%</b> <span className="muted">· {result.right} of {result.total} right</span>
          <p style={{ margin: "6px 0 0" }}>
            {wrong.size ? `${wrong.size} debt${wrong.size === 1 ? "" : "s"} to fix (marked in red below). ` : "Every debt is right. "}
            {result.missing_found ? "You found the debt the CRM missed. " : "There's a debt on the credit report the CRM is missing -- find it and add it. "}
            {Object.values(result.numbers).filter((v) => !v).length ? `${Object.values(result.numbers).filter((v) => !v).length} number${Object.values(result.numbers).filter((v) => !v).length === 1 ? "" : "s"} off (marked below).` : "All your numbers are right."}
          </p>
          <p className="muted" style={{ margin: "6px 0 0", fontSize: 13 }}>
            Saved for your manager, with your Special Notes and the story. Fix what&rsquo;s marked and hand it in again.
          </p>
        </section>
      )}
      {msg && <div className="error">{msg}</div>}

      <section className="card">
        <ol style={{ margin: 0, paddingLeft: 18, fontSize: 14 }}>
          <li>
            Build the profile from the Main and Budget tabs below, and compare everything to the{" "}
            <a href={`/api/preflight/report/${client.no}`} target="_blank" rel="noopener">
              credit report ↗
            </a>
            .
          </li>
          <li>Work the Debt / Creditors tab: push every unsecured debt over $100 to Yes, push No what can&rsquo;t be enrolled (joint accounts stay No until we have the other person&rsquo;s credit report), fix wrong balances and Whose, and add any debt the CRM missed.</li>
          <li>Write your Special Notes, the story, and your preflight numbers, then hand it in.</li>
        </ol>
      </section>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: 14, marginTop: 14 }}>
        <section className="card" style={{ fontSize: 14 }}>
          <b>Main</b>
          {(
            [
              ["Name", client.name],
              ["Address", client.profile.address],
              ["Date of birth", client.profile.dob],
              ["SSN", `***-**-${client.profile.ssn_last4}`],
              ["Phone", client.profile.phone],
              ["Email", client.profile.email],
              ["FICO", String(client.profile.fico)],
            ] as [string, string][]
          ).map(([k, v]) => (
            <div key={k} className="row" style={{ justifyContent: "space-between", gap: 10, borderBottom: "1px solid var(--line, #eee)", padding: "3px 0" }}>
              <span className="muted">{k}</span>
              <span style={{ textAlign: "right" }}>{v}</span>
            </div>
          ))}
        </section>
        <section className="card" style={{ fontSize: 14 }}>
          <b>Budget</b>
          {(
            [
              ["Employer", client.profile.employer],
              ["Job title", client.profile.title],
              ["Employment status", client.profile.status],
              ["Time on the job", client.profile.tenure],
              ["Gross monthly income", client.profile.income],
              ["Other income", client.profile.other_income],
              ["Rent or own", client.profile.housing],
              ["Monthly rent / mortgage", client.profile.housing_pay],
              ["Residency", client.profile.residency],
            ] as [string, string][]
          ).map(([k, v]) => (
            <div key={k} className="row" style={{ justifyContent: "space-between", gap: 10, borderBottom: "1px solid var(--line, #eee)", padding: "3px 0" }}>
              <span className="muted">{k}</span>
              <span style={{ textAlign: "right" }}>{v}</span>
            </div>
          ))}
        </section>
        <section className="card" style={{ fontSize: 14 }}>
          <b>Bolton</b>
          <div className="row" style={{ justifyContent: "space-between", padding: "3px 0", borderBottom: "1px solid var(--line, #eee)" }}>
            <span className="muted">Monthly payment</span>
            <span>{usd(client.bolton.payment)}</span>
          </div>
          <div className="row" style={{ justifyContent: "space-between", padding: "3px 0" }}>
            <span className="muted">Term</span>
            <span>{client.bolton.term} months</span>
          </div>
        </section>
      </div>

      <section className="card" style={{ marginTop: 14 }}>
        <div className="row" style={{ justifyContent: "space-between", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
          <b>Debt / Creditors</b>
          <span className="row" style={{ gap: 6 }}>
            <select value={filter} onChange={(e) => setFilter(e.target.value as "All")} aria-label="Push filter">
              <option>All</option>
              <option>Yes</option>
              <option>No</option>
            </select>
            <button className="btn" onClick={addDebt}>
              Add debt
            </button>
            <button className="btn" onClick={reset}>
              Start over
            </button>
          </span>
        </div>
        <div style={{ overflowX: "auto", marginTop: 8 }}>
          <table style={{ borderCollapse: "collapse", width: "100%" }}>
            <thead>
              <tr>
                {["Debt name", "Type", "Whose", "Account #", "Push", "Balance", "Payment", "Credit limit"].map((h) => (
                  <th key={h} style={{ ...cell, textAlign: "left", fontSize: 12 }}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {d.rows.map((r, i) => {
                if (filter !== "All" && r[4] !== filter) return null;
                const bad = wrong.get(r[3] || "(added)");
                const added = !client.rows.some((o) => o[3] === r[3] && r[3]);
                return (
                  <tr key={i} style={{ background: bad ? "rgba(200,40,40,.08)" : undefined }} title={bad}>
                    <td style={cell}>{added ? <input style={{ ...inp, width: 150 }} value={r[0]} onChange={(e) => setRow(i, 0, e.target.value)} /> : r[0]}</td>
                    <td style={cell}>
                      <select value={r[1]} onChange={(e) => setRow(i, 1, e.target.value)}>
                        {TYPES.map((t) => (
                          <option key={t}>{t}</option>
                        ))}
                      </select>
                    </td>
                    <td style={cell}>
                      <select value={r[2]} onChange={(e) => setRow(i, 2, e.target.value)}>
                        {WHOSE.map((t) => (
                          <option key={t}>{t}</option>
                        ))}
                      </select>
                    </td>
                    <td style={cell}>{added ? <input style={{ ...inp, width: 140 }} value={r[3]} onChange={(e) => setRow(i, 3, e.target.value)} /> : r[3]}</td>
                    <td style={cell}>
                      <button className={`btn ${r[4] === "Yes" ? "primary" : ""}`} style={{ minWidth: 48, padding: "2px 8px" }} onClick={() => setRow(i, 4, r[4] === "Yes" ? "No" : "Yes")}>
                        {r[4]}
                      </button>
                    </td>
                    <td style={cell}>
                      <input style={inp} inputMode="decimal" value={r[5]} onChange={(e) => setRow(i, 5, Number(e.target.value.replace(/[$,]/g, "")) || 0)} />
                    </td>
                    <td style={cell}>
                      <input style={{ ...inp, width: 70 }} inputMode="decimal" value={r[6]} onChange={(e) => setRow(i, 6, Number(e.target.value.replace(/[$,]/g, "")) || 0)} />
                    </td>
                    <td style={cell}>{r[7] ? usd(r[7]) : ""}</td>
                    {bad && (
                      <td style={{ ...cell, color: "#b42318", fontWeight: 600 }}>{bad}</td>
                    )}
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr>
                <td style={{ ...cell, fontWeight: 700 }} colSpan={4}>
                  Pushed Yes: {totals.accts} accounts
                </td>
                <td style={cell} />
                <td style={{ ...cell, fontWeight: 700 }}>{usd(totals.bal)}</td>
                <td style={{ ...cell, fontWeight: 700 }}>{usd(totals.pay)}</td>
                <td style={cell} />
              </tr>
            </tfoot>
          </table>
        </div>
      </section>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: 14, marginTop: 14 }}>
        <section className="card">
          <b>Special Notes</b>
          <p className="muted" style={{ margin: "4px 0 6px", fontSize: 13 }}>
            Every debt you pushed No (name, balance, payment, reason), then the true unsecured total and payment, then the preflight numbers.
          </p>
          <textarea rows={14} style={{ width: "100%", font: "inherit", fontSize: 13 }} value={d.notes} onChange={(e) => setD({ ...d, notes: e.target.value })} />
          <b style={{ display: "block", marginTop: 10 }}>The story</b>
          <p className="muted" style={{ margin: "4px 0 6px", fontSize: 13 }}>
            What happened to this person, and when? What will you ask about on the call? Your manager reviews this part.
          </p>
          <textarea rows={6} style={{ width: "100%", font: "inherit", fontSize: 13 }} value={d.story} onChange={(e) => setD({ ...d, story: e.target.value })} />
        </section>
        <section className="card">
          <b>Preflight numbers</b>
          <div style={{ display: "grid", gap: 6, marginTop: 8 }}>
            {NUMBER_FIELDS.map((f) => {
              const ok = result?.numbers[f.key];
              return (
                <label key={f.key} className="row" style={{ justifyContent: "space-between", gap: 8, fontSize: 14 }}>
                  <span>
                    {f.label}
                    {result && <span style={{ marginLeft: 6, color: ok ? "#2e7d32" : "#b42318", fontWeight: 700 }}>{ok ? "✓" : "✗"}</span>}
                  </span>
                  <input
                    style={{ width: 130, font: "inherit", padding: "3px 6px", textAlign: "right" }}
                    inputMode="decimal"
                    placeholder={f.money ? "$" : ""}
                    value={d.numbers[f.key] ?? ""}
                    onChange={(e) => setD({ ...d, numbers: { ...d.numbers, [f.key]: e.target.value } })}
                  />
                </label>
              );
            })}
          </div>
          <p className="muted" style={{ fontSize: 12, marginTop: 8 }}>
            YTP: 1 year per $1,000 · DN: 4 × balance · Monthly savings: minimum − Bolton payment · Program savings: balance − program cost · 2%: balance × .02
          </p>
          <button className="btn primary" style={{ marginTop: 6, width: "100%" }} disabled={busy || viewing} onClick={() => void handIn()}>
            {viewing ? "Viewing as a rep (read only)" : busy ? "Checking…" : "Hand it in"}
          </button>
        </section>
      </div>
    </main>
  );
}
