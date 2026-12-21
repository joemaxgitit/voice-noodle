import { askJsonCost, REVIEW_MODEL } from "@/lib/repReview";
import { upsertAgent } from "@/lib/roleplayServer";
import { agentHash, type AgentSpec, type RoleplayLang } from "@/lib/roleplay";
import {
  DRILL_FIRST_MESSAGE,
  DRILL_MAX_SECS,
  DRILL_SLUGS,
  drillPrompt,
  drillScore,
  intelScore,
  type DrillReport,
  type DrillStory,
} from "@/lib/drill";

const STORY_MODEL = process.env.LEARN_MODEL || "claude-haiku-5-5";

/** Service-key REST: the learned stories and the drill's voice rows are managers-only. */
async function svc<T>(path: string, init: RequestInit = {}): Promise<T> {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!key || !base) throw new Error("The server is missing its Supabase key.");
  const r = await fetch(`${base}/rest/v1/${path}`, {
    ...init,
    headers: { apikey: key, Authorization: `Bearer ${key}`, "content-type": "application/json", ...(init.headers || {}) },
    cache: "no-store",
    signal: AbortSignal.timeout(15_000),
  });
  if (!r.ok) throw new Error(`Database request failed (${r.status}). ${(await r.text().catch(() => "")).slice(0, 200)}`);
  const txt = await r.text();
  return (txt ? JSON.parse(txt) : null) as T;
}

type Insight = { id: string; lang: string; profile: Record<string, string | undefined> | null };

/** A real client's story from the uploaded sales calls, skipping the ones this rep had recently. */
export async function pickInsight(orgId: string, lang: RoleplayLang, recent: string[]): Promise<Insight> {
  const q = new URLSearchParams({ select: "id, lang, profile", org_id: `eq.${orgId}`, kind: "eq.full", order: "created_at.desc", limit: "500" });
  const rows = await svc<Insight[]>(`client_insights?${q}`);
  const rich = (rows || []).filter((r) => (r.profile?.hardship || "").length > 40);
  if (!rich.length) throw new Error("There are no learned sales calls with a hardship story yet.");
  const sameLang = rich.filter((r) => r.lang === lang);
  const pool = (sameLang.length >= 5 ? sameLang : rich).filter((r) => !recent.includes(r.id));
  const list = pool.length ? pool : rich;
  return list[Math.floor(Math.random() * list.length)];
}

const STORY_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["name", "gender", "age", "state", "opening", "manner", "facts", "source", "requested", "credit_score", "accounts"],
  properties: {
    name: { type: "string" },
    gender: { type: "string", enum: ["m", "f"] },
    age: { type: "integer" },
    state: { type: "string" },
    opening: { type: "string" },
    manner: { type: "string" },
    facts: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["id", "label", "detail", "layer", "unlocked_by"],
        properties: {
          id: { type: "string" },
          label: { type: "string" },
          detail: { type: "string" },
          layer: { type: "integer", enum: [1, 2, 3] },
          unlocked_by: { type: "string" },
        },
      },
    },
    source: { type: "string" },
    requested: { type: "integer" },
    credit_score: { type: "integer" },
    accounts: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["creditor", "type", "balance", "status"],
        properties: { creditor: { type: "string" }, type: { type: "string" }, balance: { type: "integer" }, status: { type: "string" } },
      },
    },
  },
};

/** Turns a learned call into a layered drill story with new names. */
export async function makeStory(ins: Insight, lang: RoleplayLang, key: string): Promise<{ story: DrillStory; usd: number }> {
  const p = ins.profile || {};
  const known = ["situation", "hardship", "debts", "personality", "speech", "wanted", "opened_up", "pain_awareness", "core_belief"]
    .map((k) => (p[k] ? `${k}: ${p[k]}` : ""))
    .filter(Boolean)
    .join("\n");
  const { data, usd } = await askJsonCost<Omit<DrillStory, "lead"> & { source: string; requested: number; credit_score: number; accounts: NonNullable<DrillStory["lead"]["accounts"]> }>(
    [
      {
        type: "text",
        text: `Build a practice client for a HARDSHIP DRILL from this real debt-relief sales call. A new rep will call them and has to uncover the hardship by asking follow-up questions.

<real_client>
${known}
</real_client>

Rules:
- Keep the real hardship and its feel, but change every identifying detail: new first and last name, a different city/state, different employer and creditor names where they were specific. Never reuse the real name.
- "opening": the vague surface line the client gives the first time they're asked what happened (one or two short sentences, e.g. "things just got tight after my wife's surgery"). It should hint at one or two threads without explaining them.
- "facts": 10 to 12 distinct pieces of the story, each with a short "label" for a report, the "detail" in the client's own spoken words, a "layer" and what the rep has to ask about to get it ("unlocked_by").
  - layer 1 (about 4): comes out on a simple follow-up about something in the opening line.
  - layer 2 (about 4): needs a follow-up on a layer-1 answer (how long, how much, who else, what they tried).
  - layer 3 (2 to 4): the personal core -- how it affects their family and health, what they're afraid of, what they want for their life. Comes out only when the rep has stayed with them.
  - Cover: what happened, when and how long, job and income, housing, who else is affected, what they've already tried, how they're keeping up with basics, their biggest fear, and what they want.
  - ids: f1, f2, ...
- "manner": personality and speech in one or two sentences (warm and cooperative -- this is an easy drill client).
- Debts for the lead card: 3 to 6 unsecured accounts that fit the story, total roughly $12,000 to $35,000; statuses like "Current", "30 days late". "source": how they came in (e.g. "Online application for a debt consolidation loan"). "requested": the loan amount they asked for.
- Write "opening", "detail" and "manner" in ${lang === "es" ? "Spanish (everyday US Spanish)" : "English"}; labels in English.`,
      },
    ],
    STORY_SCHEMA,
    key,
    "Building the drill client",
    6000,
    STORY_MODEL
  );
  const story: DrillStory = {
    name: data.name,
    gender: data.gender === "f" ? "f" : "m",
    age: data.age,
    state: data.state,
    opening: data.opening,
    manner: data.manner,
    facts: (data.facts || []).slice(0, 14).map((f, i) => ({ ...f, id: f.id || `f${i + 1}`, layer: ([1, 2, 3].includes(f.layer) ? f.layer : 1) as 1 | 2 | 3 })),
    lead: { age: data.age, state: data.state, source: data.source, requested: data.requested, credit_score: data.credit_score, accounts: data.accounts },
    source_id: ins.id,
  };
  return { story, usd };
}

type DrillRow = { id: string; slug: string; voice_id: string | null; agent_en: string | null; agent_es: string | null; agent_hash: string | null };

/** The drill voice (man or woman), with its agents built or refreshed if the drill rules changed. */
export async function drillAgent(orgId: string, gender: "m" | "f", lang: RoleplayLang, llm: string): Promise<{ agentId: string; row: DrillRow }> {
  const want = DRILL_SLUGS[gender];
  const rows = await svc<DrillRow[]>(
    `roleplay_personas?${new URLSearchParams({ select: "id, slug, voice_id, agent_en, agent_es, agent_hash", org_id: `eq.${orgId}`, slug: `in.(${DRILL_SLUGS.m},${DRILL_SLUGS.f})` })}`
  );
  const row = rows.find((r) => r.slug === want) || rows[0];
  if (!row) throw new Error("The hardship drill isn't set up yet. Ask a manager to run supabase/hardship-drill.sql.");

  const spec = (l: RoleplayLang): AgentSpec => ({
    name: `VN hardship drill -- ${row.slug.endsWith("-f") ? "woman" : "man"} (${l.toUpperCase()})`,
    prompt: drillPrompt(l),
    firstMessage: DRILL_FIRST_MESSAGE[l],
    language: l,
    voiceId: row.voice_id,
    llm,
    maxSeconds: DRILL_MAX_SECS,
  });
  const specs = [spec("en"), spec("es")];
  const hash = agentHash(specs);
  if (row.agent_hash === hash && row.agent_en && row.agent_es) {
    return { agentId: (lang === "es" ? row.agent_es : row.agent_en) as string, row };
  }
  const agentEn = await upsertAgent(row.agent_en, specs[0]);
  const agentEs = await upsertAgent(row.agent_es, specs[1]);
  await svc(`roleplay_personas?id=eq.${row.id}`, {
    method: "PATCH",
    body: JSON.stringify({ agent_en: agentEn, agent_es: agentEs, agent_hash: hash, updated_at: new Date().toISOString() }),
  });
  return { agentId: lang === "es" ? agentEs : agentEn, row };
}

const REPORT_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["headline", "facts", "follow_ups", "kept_talking", "summary_back", "strengths", "work_on"],
  properties: {
    headline: { type: "string" },
    facts: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["id", "found", "how"],
        properties: { id: { type: "string" }, found: { type: "boolean" }, how: { type: "string" } },
      },
    },
    follow_ups: {
      type: "object",
      additionalProperties: false,
      required: ["count", "best", "missed"],
      properties: {
        count: { type: "integer" },
        best: { type: "array", items: { type: "string" } },
        missed: {
          type: "array",
          items: {
            type: "object",
            additionalProperties: false,
            required: ["client_said", "could_have_asked"],
            properties: { client_said: { type: "string" }, could_have_asked: { type: "string" } },
          },
        },
      },
    },
    kept_talking: {
      type: "object",
      additionalProperties: false,
      required: ["rating", "note"],
      properties: { rating: { type: "string", enum: ["strong", "ok", "weak"] }, note: { type: "string" } },
    },
    summary_back: {
      type: "object",
      additionalProperties: false,
      required: ["done", "accurate", "note"],
      properties: { done: { type: "boolean" }, accurate: { type: "boolean" }, note: { type: "string" } },
    },
    strengths: { type: "array", items: { type: "string" } },
    work_on: { type: "array", items: { type: "string" } },
  },
};

export type DrillLine = { who: "rep" | "client"; at: number; text: string };

/** Grades the drill: which facts came out, the follow-ups, whether the rep kept the client talking. */
export async function gradeDrill(story: DrillStory, lines: DrillLine[], secs: number, key: string): Promise<DrillReport> {
  const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
  const text = lines.map((l) => `[${clock(l.at)}] ${l.who === "rep" ? "REP" : "CLIENT"}: ${l.text}`).join("\n");
  const facts = story.facts.map((f) => `${f.id} (layer ${f.layer}) ${f.label}: ${f.detail}`).join("\n");
  const { data, usd } = await askJsonCost<DrillReport>(
    [
      {
        type: "text",
        text: `You coach new debt-relief sales reps on ONE skill: uncovering the client's hardship with follow-up questions (Straight Line: gather intelligence, keep the client talking, then summarize it back with empathy). Grade this practice drill. Be specific and plain-spoken; quote the call. The rep is new: be encouraging but honest.

The client's hidden story (the rep could not see this):
<facts>
${facts}
</facts>

Call length: ${clock(secs)} (target 8 to 12 minutes).

<transcript>
${text}
</transcript>

Return:
- "facts": one entry per fact id above. found = the client actually said it on the call (or clearly confirmed it). "how": the rep's question that got it, or for a missed one, what they could have asked.
- "follow_ups": count of real follow-up questions (questions that build on something the client just said -- not script lines and not "anything else?"). "best": up to 3 of the rep's best follow-ups, quoted. "missed": up to 4 moments where the client opened a door the rep walked past: what the client said, and a natural follow-up they could have asked.
- "kept_talking": did the rep keep the client sharing -- reflecting back, empathy, room to talk, not interrupting or jumping to the loan? strong / ok / weak with a one-sentence note.
- "summary_back": the rep MUST end by recapping the client's hardship back to them. done = they clearly summarized the hardship (not just "okay, thanks for sharing"). accurate = the recap got the main facts right and covered the big ones the client shared. In the note, say what the recap covered and what it left out or got wrong. If there was no recap, that goes first in "work_on".
- "strengths": 2 or 3. "work_on": 2 or 3, each something concrete to try on the next drill.
- "headline": one sentence a rep reads first.
Write everything in English.`,
      },
    ],
    REPORT_SCHEMA,
    key,
    "Grading the hardship drill",
    8000,
    REVIEW_MODEL
  );
  const ids = new Set(story.facts.map((f) => f.id));
  const factsOut = (data.facts || []).filter((f) => ids.has(f.id));
  const found = new Set(factsOut.filter((f) => f.found).map((f) => f.id));
  const words = (who: "rep" | "client") => lines.filter((l) => l.who === who).reduce((a, l) => a + l.text.split(/\s+/).filter(Boolean).length, 0);
  const all = words("rep") + words("client");
  return {
    ...data,
    facts: factsOut,
    found: found.size,
    total: story.facts.length,
    intel_score: intelScore(story, found),
    score: drillScore(intelScore(story, found), data.summary_back || { done: false, accurate: false }),
    secs,
    client_share: all ? Math.round((words("client") / all) * 100) : 0,
    usd,
  };
}
