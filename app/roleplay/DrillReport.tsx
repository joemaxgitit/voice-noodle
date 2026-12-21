"use client";

import { DRILL_MAX_SECS, DRILL_MIN_SECS, type DrillInfo } from "@/lib/drill";

const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
const band = (n: number | undefined) => (n == null ? "" : n >= 75 ? "good" : n >= 55 ? "fair" : "poor");

/** The hardship drill's report: what came out, the follow-ups, the recap, and the full story. */
export default function DrillReport({ drill, first, who = "You" }: { drill: DrillInfo; first: string; who?: string }) {
  const r = drill.report;
  const story = drill.story;
  if (!r) return null;
  const byId = new Map(story.facts.map((f) => [f.id, f]));
  const secs = r.secs ?? 0;
  const timeNote = secs < DRILL_MIN_SECS ? "short -- aim for 8 to 12 minutes" : secs >= DRILL_MAX_SECS - 5 ? "hit the 12-minute limit" : "right in the 8-12 minute window";
  const missed = r.facts.filter((f) => !f.found);
  const found = r.facts.filter((f) => f.found);

  return (
    <>
      <div className="row" style={{ gap: 22, marginTop: 6, flexWrap: "wrap" }}>
        <div>
          <div className="label">Drill score</div>
          <div className={`score-big ${band(r.score)}`}>{r.score ?? "--"}</div>
        </div>
        <div>
          <div className="label">Intel found</div>
          <div style={{ fontSize: 22, fontWeight: 700 }}>
            {r.found} <small className="muted">of {r.total}</small>
          </div>
        </div>
        <div>
          <div className="label">Recap</div>
          <span className={`pill ${r.summary_back.done ? (r.summary_back.accurate ? "good" : "fair") : "poor"}`}>
            {r.summary_back.done ? (r.summary_back.accurate ? "Done, accurate" : "Done, missed parts") : "No recap"}
          </span>
        </div>
        <div>
          <div className="label">Time</div>
          <div style={{ fontSize: 18, fontWeight: 700 }}>{clock(secs)}</div>
          <div className="hint" style={{ margin: 0 }}>{timeNote}</div>
        </div>
        <div>
          <div className="label">{first} talked</div>
          <div style={{ fontSize: 18, fontWeight: 700 }}>{r.client_share ?? "--"}%</div>
          <div className="hint" style={{ margin: 0 }}>of the words on the call</div>
        </div>
      </div>

      <div className="rp-section">
        <p style={{ lineHeight: 1.6, fontWeight: 600 }}>{r.headline}</p>
      </div>

      <div className="rp-section">
        <h2>The recap</h2>
        <p style={{ lineHeight: 1.6, marginTop: 0 }}>{r.summary_back.note}</p>
      </div>

      {r.work_on?.length > 0 && (
        <div className="rp-section">
          <h2>Work on next drill</h2>
          <ol className="rp-list">
            {r.work_on.map((c, i) => (
              <li key={i}>{c}</li>
            ))}
          </ol>
        </div>
      )}

      {r.follow_ups.missed?.length > 0 && (
        <div className="rp-section">
          <h2>Doors {first} opened</h2>
          <p className="hint" style={{ marginTop: 0 }}>
            {first} hinted at these and the call moved on. A follow-up here would have opened up more.
          </p>
          {r.follow_ups.missed.map((m, i) => (
            <div className="rp-stage" key={i} style={{ display: "block" }}>
              <div>
                <b>{first}:</b> &ldquo;{m.client_said}&rdquo;
              </div>
              <div className="obs">Try: &ldquo;{m.could_have_asked}&rdquo;</div>
            </div>
          ))}
        </div>
      )}

      <div className="rp-section">
        <h2>Follow-up questions</h2>
        <p style={{ marginTop: 0 }}>
          <b>{r.follow_ups.count}</b> real follow-ups. Keeping {first} talking:{" "}
          <span className={`pill ${r.kept_talking.rating === "strong" ? "good" : r.kept_talking.rating === "ok" ? "fair" : "poor"}`}>{r.kept_talking.rating}</span>{" "}
          <span className="muted">{r.kept_talking.note}</span>
        </p>
        {r.follow_ups.best?.length > 0 && (
          <ul className="rp-list">
            {r.follow_ups.best.map((q, i) => (
              <li key={i}>&ldquo;{q}&rdquo;</li>
            ))}
          </ul>
        )}
      </div>

      {r.strengths?.length > 0 && (
        <div className="rp-section">
          <h2>What went well</h2>
          <ul className="rp-list">
            {r.strengths.map((c, i) => (
              <li key={i}>{c}</li>
            ))}
          </ul>
        </div>
      )}

      <div className="rp-section">
        <h2>{first}&rsquo;s whole story</h2>
        <p className="hint" style={{ marginTop: 0 }}>
          Everything {first} had to share. {who === "You" ? "You" : who} found {found.length}; the rest only comes out with follow-up questions.
        </p>
        {[...found, ...missed].map((f) => {
          const fact = byId.get(f.id);
          if (!fact) return null;
          return (
            <div className="rp-stage" key={f.id}>
              <b>
                {f.found ? "✓" : "✗"} {fact.label}
              </b>
              <span className={`pill ${f.found ? "good" : ""}`}>{["", "Surface", "Follow-up", "Deep"][fact.layer]}</span>
              <span className="obs">
                &ldquo;{fact.detail}&rdquo; <span className="muted">-- {f.how}</span>
              </span>
            </div>
          );
        })}
      </div>
    </>
  );
}
