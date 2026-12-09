"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { readViewAs } from "@/lib/viewAs";
import { PREFLIGHT_CLIENTS } from "@/lib/preflight";

/* Preflight practice: the five practice clients, easiest first, with the rep's best score on each. */
export default function PreflightHome() {
  const supabase = useMemo(() => createClient(), []);
  const [best, setBest] = useState<Record<number, number>>({});
  useEffect(() => {
    void (async () => {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session) return;
      const uid = readViewAs()?.id ?? session.user.id;
      const { data } = await supabase.from("preflight_attempts").select("client_no, score").eq("user_id", uid);
      const b: Record<number, number> = {};
      for (const a of (data || []) as { client_no: number; score: number }[]) b[a.client_no] = Math.max(b[a.client_no] ?? 0, a.score);
      setBest(b);
    })();
  }, [supabase]);
  const order = [1, 2, 3, 4, 5];
  return (
    <main className="shell" style={{ maxWidth: 760 }}>
      <div className="eyebrow">Training</div>
      <h1>Preflight practice</h1>
      <p className="muted">
        Five practice clients, easiest first. For each one: open the client in the CRM (Main, Budget, Documents), read the credit report, then work the Debt tab here and write your Special Notes and preflight
        numbers. The numbers and your Yes/No pushes are checked the moment you hand it in. Try as many times as you like.
      </p>
      <div style={{ display: "grid", gap: 10, marginTop: 14 }}>
        {order.map((n, i) => {
          const c = PREFLIGHT_CLIENTS.find((x) => x.no === n)!;
          return (
            <Link key={n} href={`/preflight/${n}`} className="card row" style={{ justifyContent: "space-between", alignItems: "center", textDecoration: "none", color: "inherit" }}>
              <div>
                <b>
                  {i + 1}. {c.name}
                </b>
                <div className="muted" style={{ fontSize: 13 }}>
                  {c.city} · age {c.age} · CRM ID {c.crm_id}
                </div>
              </div>
              {best[n] != null ? <span className={`pill ${best[n] >= 90 ? "good" : best[n] >= 70 ? "" : "poor"}`}>Best {best[n]}%</span> : <span className="muted">Not tried</span>}
            </Link>
          );
        })}
      </div>
    </main>
  );
}
