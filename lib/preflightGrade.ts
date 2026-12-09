import type { PreflightKey } from "./preflightKey";
import type { CrmRow } from "./preflight";

export type PreflightAnswers = {
  rows: CrmRow[];
  numbers: Record<string, string>;
  notes: string;
  story: string;
};
export type RowResult = { acct: string; name: string; ok: boolean; issue?: "push" | "balance" | "extra" };
export type PreflightResult = {
  rows: RowResult[];
  missing_found: boolean;
  numbers: Record<string, boolean>;
  right: number;
  total: number;
  score: number;
};

const num = (s: string | undefined) => {
  const v = Number(String(s ?? "").replace(/[$,\s]/g, "").replace(/^x/i, ""));
  return String(s ?? "").trim() === "" || Number.isNaN(v) ? null : v;
};
const near = (a: number, b: number, tol: number) => Math.abs(a - b) <= tol;

/** Checks a rep's Debt tab and numbers against the key. Pure math, no AI. */
export function gradePreflight(key: PreflightKey, a: PreflightAnswers): PreflightResult {
  const rows: RowResult[] = [];
  let missingFound = false;
  for (const r of a.rows) {
    const [name, , , acct, push, bal] = r;
    const k = key.rows[acct];
    if (!k || acct === key.missing.acct) {
      // A row the rep added: right if it's the debt the CRM missed (pushed Yes, right balance).
      const isMissing = push === "Yes" && near(Number(bal) || 0, key.missing.bal, 1);
      if (isMissing && !missingFound) {
        missingFound = true;
        rows.push({ acct: acct || "(added)", name: name || "(added debt)", ok: true });
      } else if (push === "Yes") rows.push({ acct: acct || "(added)", name: name || "(added debt)", ok: false, issue: "extra" });
      continue;
    }
    if (push !== k.push) rows.push({ acct, name, ok: false, issue: "push" });
    else if (k.push === "Yes" && !near(Number(bal) || 0, k.bal, 1)) rows.push({ acct, name, ok: false, issue: "balance" });
    else rows.push({ acct, name, ok: true });
  }
  const numbers: Record<string, boolean> = {};
  for (const [f, want] of Object.entries(key.numbers)) {
    const got = num(a.numbers[f]);
    numbers[f] = got !== null && (f === "accts" ? got === want : near(got, want, 1));
  }
  // Bolton-based numbers: from the real quote once it's in the key, else from the quote the rep read off the CRM's Bolton tab.
  const bp = key.bolton?.payment ?? num(a.numbers.bolton_payment);
  const bt = key.bolton?.term ?? num(a.numbers.bolton_term);
  if (key.bolton) {
    numbers.bolton_payment = near(num(a.numbers.bolton_payment) ?? NaN, key.bolton.payment, 0.5);
    numbers.bolton_term = num(a.numbers.bolton_term) === key.bolton.term;
  }
  if (bp !== null && bt !== null) {
    const cost = bp * bt;
    const monthly = key.numbers.minimum - bp;
    const want: Record<string, number> = { program_cost: cost, savings_monthly: monthly, savings_total: monthly * bt, program_savings: key.numbers.balance - cost };
    for (const [f, w] of Object.entries(want)) {
      const got = num(a.numbers[f]);
      numbers[f] = got !== null && near(got, w, 1);
    }
  } else for (const f of ["program_cost", "savings_monthly", "savings_total", "program_savings"]) numbers[f] = false;
  // One point per debt in the key (the missed one included) and per number.
  const right = rows.filter((r) => r.ok).length + Object.values(numbers).filter(Boolean).length;
  const total = Object.keys(key.rows).length + Object.keys(numbers).length;
  return { rows, missing_found: missingFound, numbers, right: Math.min(right, total), total, score: Math.round((100 * Math.min(right, total)) / total) };
}
