"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { readViewAs } from "@/lib/viewAs";
import { useShell } from "../RepShell";
import { useLang } from "@/lib/lang";
import { fmtDuration, type Material, type Progress } from "@/lib/training";

/*
  Training videos: every published training video for the rep's team, from the
  Training hub library (admin > Training hub > Library). Each opens in the
  usual player, which resumes where they left off and tracks what they watched.
*/
export default function TrainingVideos() {
  const supabase = useMemo(() => createClient(), []);
  const es = useLang() === "es";
  const va = readViewAs();
  const shell = useShell(va?.id);
  const [vids, setVids] = useState<Material[] | null>(null);
  const [prog, setProg] = useState<Map<string, Progress>>(new Map());

  useEffect(() => {
    if (!shell) return;
    void (async () => {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session) return setVids([]);
      const team = shell.team;
      const [{ data }, { data: p }] = await Promise.all([
        supabase.from("training_materials").select("*").eq("kind", "video").eq("published", true).order("title"),
        supabase.from("training_progress").select("*").eq("user_id", va?.id ?? session.user.id),
      ]);
      const audienceOk = (m: Material) => m.audience === "all" || m.audience === (team === "ams" ? "ams" : team === "openers" ? "openers" : "closers");
      setVids(((data || []) as Material[]).filter(audienceOk));
      setProg(new Map(((p || []) as Progress[]).map((x) => [x.material_id, x])));
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [supabase, shell?.team]);

  return (
    <main className="shell" style={{ maxWidth: 760 }}>
      <div className="eyebrow">{es ? "Capacitación" : "Training"}</div>
      <h1>{es ? "Videos de capacitación" : "Training videos"}</h1>
      <p className="muted">{es ? "Mira cualquier video cuando quieras. Retoma donde lo dejaste." : "Watch any of these whenever you need to. Each one picks up where you left off."}</p>
      {vids === null && <p className="muted">{es ? "Cargando…" : "Loading…"}</p>}
      {vids?.length === 0 && <p className="muted">{es ? "Todavía no hay videos aquí." : "No videos here yet."}</p>}
      <div style={{ display: "grid", gap: 10, marginTop: 14 }}>
        {vids?.map((m) => {
          const p = prog.get(m.id);
          const cur = p && p.version === m.version ? p : null;
          return (
            <Link key={m.id} href={`/training/${m.id}`} className="card row" style={{ justifyContent: "space-between", alignItems: "center", gap: 12, textDecoration: "none", color: "inherit" }}>
              <div>
                <b>▶ {m.title}</b>
                {(m.duration_secs || m.description) && (
                  <div className="muted" style={{ fontSize: 13 }}>
                    {[fmtDuration(m.duration_secs), m.description].filter(Boolean).join(" · ")}
                  </div>
                )}
              </div>
              {cur?.completed_at ? (
                <span className="pill good">{es ? "Visto" : "Watched"}</span>
              ) : cur?.pct ? (
                <span className="pill">{cur.pct}%</span>
              ) : null}
            </Link>
          );
        })}
      </div>
    </main>
  );
}
