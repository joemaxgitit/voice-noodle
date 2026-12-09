"use client";

import { useRef } from "react";
import { useShell } from "../RepShell";
import { readViewAs } from "@/lib/viewAs";
import { LIBRARY, deptOfTeam } from "@/lib/library";
import { useLang } from "@/lib/lang";

/*
  Script library: every official script as the original PDF. Open shows it in a
  new tab; Print sends the same PDF straight to the printer -- the file is
  never reformatted.
*/
export default function Library() {
  const es = useLang() === "es";
  const data = useShell(readViewAs()?.id);
  const frame = useRef<HTMLIFrameElement>(null);
  const dept = deptOfTeam(data?.team);
  // The language being read comes first; the other one follows.
  const all = LIBRARY.filter((d) => d.dept === dept);
  const mine = (d: (typeof all)[number]) => (d.lang ?? "en") === (es ? "es" : "en");
  const docs = [...all.filter(mine), ...all.filter((d) => !mine(d))];

  const print = (slug: string) => {
    const f = frame.current;
    if (!f) return;
    // Load the PDF in a hidden frame and print it as is; if the browser won't print a PDF that way, open it instead.
    f.onload = () => {
      try {
        f.contentWindow?.focus();
        f.contentWindow?.print();
      } catch {
        window.open(`/api/library/${slug}`, "_blank");
      }
    };
    f.src = `/api/library/${slug}`;
  };

  return (
    <main className="shell" style={{ maxWidth: 760 }}>
      <div className="eyebrow">{es ? "Guiones" : "Scripts"}</div>
      <h1>{es ? "Biblioteca de guiones" : "Script library"}</h1>
      <p className="muted">{es ? "Todos los guiones oficiales, tal como están. Ábrelos o imprímelos." : "Every official script, exactly as written. Open one or print it."}</p>
      {!data && <p className="muted">{es ? "Cargando…" : "Loading…"}</p>}
      {data && !docs.length && <p className="muted">{es ? "Todavía no hay nada aquí." : "Nothing here yet."}</p>}
      <div style={{ display: "grid", gap: 10, marginTop: 14 }}>
        {docs.map((d, i) => (
          <div key={d.slug} style={{ display: "contents" }}>
          {i > 0 && mine(docs[i - 1]) && !mine(d) && (
            <h2 style={{ fontSize: 16, margin: "12px 0 0" }}>{(d.lang ?? "en") === "es" ? "Español" : "English"}</h2>
          )}
          <section key={d.slug} className="card row" style={{ justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
            <div>
              <b>{d.title}</b>
              <div className="muted" style={{ fontSize: 13 }}>
                {d.note} · {d.pages} {d.pages === 1 ? (es ? "página" : "page") : es ? "páginas" : "pages"}
              </div>
            </div>
            <span className="row" style={{ gap: 8 }}>
              <a className="btn" href={`/api/library/${d.slug}`} target="_blank" rel="noopener" style={{ textDecoration: "none" }}>
                {es ? "Abrir" : "Open"}
              </a>
              <button className="btn primary" onClick={() => print(d.slug)}>
                {es ? "Imprimir" : "Print"}
              </button>
            </span>
          </section>
          </div>
        ))}
      </div>
      <iframe ref={frame} title="print" style={{ position: "fixed", width: 0, height: 0, border: 0, right: 0, bottom: 0 }} />
    </main>
  );
}
