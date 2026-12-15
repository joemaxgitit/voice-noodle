import { NextResponse, after } from "next/server";
import { requireAdmin } from "@/lib/callsServer";
import { askJsonCost, REVIEW_MODEL } from "@/lib/repReview";
import { logSpend } from "@/lib/spendServer";
import { bestPool, pickBest } from "@/lib/bestCall";
import { correctionsFor, digest, type DigestRow } from "@/lib/callDigest";
import { clock } from "@/lib/calls";
import { SHORT_LABEL, type Quick } from "@/lib/quick";
import { daysBetween, fmtTime, niceDay, type DayReview } from "@/lib/dayReview";
import { ROADMAP } from "@/lib/calls";

export const runtime = "nodejs";
export const maxDuration = 300;

/*
  One day of one rep's calls, read together -- built for a bad day: every
  full call, voicemail and short call from that date in order, measured
  against the rep's own best call. Saved in rep_reviews (inputs.day_review)
  but kept apart from the overall coaching reviews and the Reps list.
*/

const SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["headline", "broke", "lost", "not_sales", "close_attempts", "callbacks_set", "story", "mood", "opening", "needs", "strength", "slipping", "per_call", "coach_now", "questions_to_ask"],
  properties: {
    broke: { type: "string" },
    lost: {
      type: "array",
      items: { type: "object", additionalProperties: false, required: ["n", "stage", "ended", "at", "note"], properties: { n: { type: "integer" }, stage: { type: "string" }, ended: { type: "string" }, at: { type: "string" }, note: { type: "string" } } },
    },
    not_sales: { type: "array", items: { type: "object", additionalProperties: false, required: ["n", "what"], properties: { n: { type: "integer" }, what: { type: "string" } } } },
    close_attempts: { type: "array", items: { type: "object", additionalProperties: false, required: ["n", "count", "note"], properties: { n: { type: "integer" }, count: { type: "integer" }, note: { type: "string" } } } },
    callbacks_set: { type: "array", items: { type: "object", additionalProperties: false, required: ["n", "when", "promised"], properties: { n: { type: "integer" }, when: { type: "string" }, promised: { type: "string" } } } },
    needs: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["title", "why", "moments", "coach", "drill", "check", "ask"],
        properties: {
          title: { type: "string" },
          why: { type: "string" },
          moments: {
            type: "array",
            items: { type: "object", additionalProperties: false, required: ["n", "at", "note"], properties: { n: { type: "integer" }, at: { type: "string" }, note: { type: "string" } } },
          },
          coach: { type: "string" },
          drill: { type: "string" },
          check: { type: "string" },
          ask: { type: "string" },
        },
      },
    },
    strength: { type: "object", additionalProperties: false, required: ["text", "n", "at"], properties: { text: { type: "string" }, n: { type: "integer" }, at: { type: "string" } } },
    headline: { type: "string" },
    story: { type: "string" },
    mood: { type: "string" },
    opening: { type: "string" },
    slipping: {
      type: "array",
      items: { type: "object", additionalProperties: false, required: ["title", "evidence", "vs_best", "fix"], properties: { title: { type: "string" }, evidence: { type: "string" }, vs_best: { type: "string" }, fix: { type: "string" } } },
    },
    per_call: { type: "array", items: { type: "object", additionalProperties: false, required: ["n", "line"], properties: { n: { type: "integer" }, line: { type: "string" } } } },
    coach_now: { type: "array", items: { type: "object", additionalProperties: false, required: ["skill", "drill"], properties: { skill: { type: "string" }, drill: { type: "string" } } } },
    questions_to_ask: { type: "array", items: { type: "string" } },
  },
};

type Row = DigestRow & { status: string; created_at: string; kind?: string | null; quick?: Quick | null; call_time?: string | null; script_id: string | null; handoff: string | null };

export async function POST(request: Request) {
  const ctx = await requireAdmin(request);
  if (ctx instanceof NextResponse) return ctx;
  const { supabase, userId, orgId } = ctx;
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) return NextResponse.json({ error: "ANTHROPIC_API_KEY is not set on the server." }, { status: 500 });

  const body = (await request.json().catch(() => ({}))) as { repId?: string; day?: string; to?: string; focus?: string };
  const repId = String(body.repId || "");
  const day = String(body.day || "");
  const to = /^\d{4}-\d{2}-\d{2}$/.test(String(body.to || "")) && String(body.to) > day ? String(body.to) : day;
  const multi = to !== day;
  if (!repId || !/^\d{4}-\d{2}-\d{2}$/.test(day)) return NextResponse.json({ error: "Pick a rep and a day." }, { status: 400 });
  if (daysBetween(day, to) > 31) return NextResponse.json({ error: "Pick a month or less." }, { status: 400 });
  const focus = (body.focus || "").trim().slice(0, 600) || null;

  const base = "id, client_label, call_date, created_at, duration_secs, slp_score, score, grade, retention, outcome, status, script_id, handoff";
  const get = (cols: string) => supabase.from("calls").select(cols).eq("rep_id", repId).gte("call_date", day).lte("call_date", to).neq("source", "roleplay");
  let q = await get(`${base}, kind, quick, call_time`);
  if (q.error) q = await get(base);
  if (q.error) return NextResponse.json({ error: q.error.message }, { status: 500 });
  const all = (q.data || []) as unknown as Row[];
  const busy = all.filter((c) => !["graded", "read", "failed"].includes(c.status)).length;
  const calls = all
    .filter((c) => (c.status === "graded" && c.grade) || (c.status === "read" && c.quick))
    .sort(
      (a, b) =>
        String(a.call_date ?? "").localeCompare(String(b.call_date ?? "")) ||
        (a.call_time ?? a.created_at.slice(11, 16)).localeCompare(b.call_time ?? b.created_at.slice(11, 16)) ||
        a.created_at.localeCompare(b.created_at),
    );
  if (!calls.length) return NextResponse.json({ error: busy ? `${busy} call${busy === 1 ? " is" : "s are"} still being transcribed or graded for ${multi ? "those days" : "that day"} -- try again in a few minutes.` : `No graded calls for that rep on ${multi ? "those days" : "that day"}.` }, { status: 400 });
  // Fulls carry a lot of detail; past this many the read gets too long to do well in one go.
  if (calls.length > 120) return NextResponse.json({ error: `That's ${calls.length} calls -- too many to read together. Pick fewer days.` }, { status: 400 });

  const { data: rep } = await supabase.from("profiles").select("full_name").eq("id", repId).maybeSingle();
  const pool = await bestPool(supabase, repId);
  const best = pickBest(pool.rows.filter((c) => !c.call_date || c.call_date < day || c.call_date > to), pool.renewScripts).find((p) => p.kind === "regular") ?? null;
  let bestText = "(no enrolled call on file yet to compare with)";
  if (best) {
    const { data: b } = await supabase.from("calls").select("id, client_label, call_date, duration_secs, slp_score, score, grade, retention, outcome").eq("id", best.call.id).maybeSingle();
    if (b) bestText = `${b.call_date ?? ""}\n${digest(b as unknown as DigestRow)}`;
  }

  // How far each full call got on the roadmap (index into ROADMAP; -1 = not even the opening).
  const furthestOf = (c: Row) => {
    const idx = ((c.grade as { emotional_arc?: { stage: string; landed: string }[] } | null)?.emotional_arc ?? [])
      .filter((a) => a.landed !== "not_reached")
      .map((a) => ROADMAP.findIndex((r) => r.stage.toLowerCase() === a.stage.toLowerCase()))
      .filter((x) => x >= 0);
    return idx.length ? Math.max(...idx) : -1;
  };
  const list: DayReview["calls"] = calls.map((c, i) => {
    const qk = c.quick;
    const what = qk ? (qk.kind === "voicemail" ? `voicemail ${qk.score}` : SHORT_LABEL[qk.what]) : `${c.outcome ?? "call"} · SLP ${c.slp_score ?? "--"}`;
    const f = qk ? -1 : furthestOf(c);
    return { n: i + 1, id: c.id, date: c.call_date ?? null, time: c.call_time ?? null, what, kind: qk ? qk.kind : "full", outcome: qk ? null : c.outcome, slp: qk ? null : c.slp_score, client: c.client_label ?? null, secs: c.duration_secs ?? null, furthest: f >= 0 ? ROADMAP[f].label : null };
  });
  // The day in numbers, from the calls themselves (no AI).
  const fulls = calls.filter((c) => !c.quick);
  const reachedIdx = fulls.flatMap((c) => ((c.grade as { emotional_arc?: { stage: string; landed: string }[] } | null)?.emotional_arc ?? []).filter((a) => a.landed !== "not_reached").map((a) => ROADMAP.findIndex((r) => r.stage.toLowerCase() === a.stage.toLowerCase())));
  const furthestIdx = reachedIdx.length ? Math.max(...reachedIdx) : -1;
  const score: DayReview["score"] = {
    contacts: calls.length,
    full: fulls.length,
    voicemail: calls.filter((c) => c.quick?.kind === "voicemail").length,
    short: calls.filter((c) => c.quick?.kind === "short").length,
    enrolled: fulls.filter((c) => c.outcome === "enrolled").length,
    callbacks: fulls.filter((c) => c.outcome === "callback" || c.outcome === "callback_vague").length,
    furthest: furthestIdx >= 0 ? ROADMAP[furthestIdx].label : "",
  };
  // The day as a funnel: how many full calls got at least to each step.
  const reach = fulls.map(furthestOf);
  const at = (stage: string) => ROADMAP.findIndex((r) => r.stage === stage);
  const funnel: NonNullable<DayReview["funnel"]> = [
    { label: "Conversations", n: fulls.length },
    { label: "Hardship", n: reach.filter((x) => x >= at("Intelligence gathering (hardship)")).length },
    { label: "Three Options", n: reach.filter((x) => x >= at("Light at the end of the tunnel")).length },
    { label: "The Pitch", n: reach.filter((x) => x >= at("The pitch")).length },
    { label: "The Close", n: reach.filter((x) => x >= at("The close")).length },
    { label: "Enrolled", n: score.enrolled },
  ];
  const graded_through = calls.map((c) => (c.grade as { graded_at?: string } | null)?.graded_at ?? "").filter(Boolean).sort().pop() ?? null;
  const fixes = await correctionsFor(supabase, [
    ...calls.filter((c) => c.grade).map((c) => ({ id: c.id, graded_at: (c.grade as { graded_at?: string } | null)?.graded_at ?? null })),
    ...(best ? [{ id: best.call.id }] : []),
  ]);
  if (best && fixes.get(best.call.id)) bestText += `\n${fixes.get(best.call.id)}`;
  const lines = calls.map((c, i) => {
    const when = c.call_time ? `the ${multi && c.call_date ? `${niceDay(c.call_date)} ` : ""}${fmtTime(c.call_time)} call` : multi && c.call_date ? `a ${niceDay(c.call_date)} call, time unknown` : "time unknown";
    const head = `#${i + 1} · ${when} · ${clock(c.duration_secs)} long`;
    const qk = c.quick;
    if (qk?.kind === "voicemail") return `${head} · VOICEMAIL (score ${qk.score}/100; mood ${qk.mood}/10 ${qk.mood_word}): ${qk.said} -- ${qk.read}${qk.flag ? ` FLAG: ${qk.flag}` : ""}`;
    if (qk?.kind === "short") return `${head} · SHORT CALL, ${SHORT_LABEL[qk.what]} (mood ${qk.mood}/10 ${qk.mood_word}): opening ${qk.opening}; ended ${qk.ended_at != null ? `at ${clock(qk.ended_at)}` : ""} by ${qk.ended_by} -- ${qk.read}`;
    return `${head} · FULL CALL\n${digest(c)}${fixes.get(c.id) ? `\n${fixes.get(c.id)}` : ""}`;
  });

  const prompt = `A sales manager at a debt-relief company wants to understand one day for one sales rep -- usually a bad day, where the rep isn't closing. Below is every call the rep made that day that has been read, in order: full calls graded against the script and Jordan Belfort's Straight Line method, plus voicemails and short calls (under a minute and a half) that only got a quick read of what happened and the rep's mood. Then the rep's own best call, for comparison -- what they do on their best day.

REP: ${rep?.full_name ?? "the rep"}
${multi ? `DAYS: ${niceDay(day)} to ${niceDay(to)} (${new Set(calls.map((c) => c.call_date)).size} days with calls)` : `DAY: ${day}`}${busy ? ` (${busy} more call${busy === 1 ? " is" : "s are"} still processing and not included)` : ""}
${focus ? `THE MANAGER ASKED YOU TO LOOK ESPECIALLY AT: ${focus}\n` : ""}
THE DAY AS A FUNNEL (full calls that got at least this far): ${funnel.map((f) => `${f.label} ${f.n}`).join(" -> ")}${score.callbacks ? `; ${score.callbacks} callback${score.callbacks === 1 ? "" : "s"} set` : ""}

THE DAY'S CALLS, IN ORDER:
${lines.join("\n\n")}

THE REP'S BEST CALL (their own model):
${bestText}

${multi ? `THIS REVIEW COVERS SEVERAL DAYS. Wherever the instructions below say "today", "the day" or "tomorrow", read "these days" and "the next shift". Look for what repeats across the days -- a need that shows up on several days ranks above one bad call. The story is how the stretch went from the first day to the last (getting better, worse, or the same); the mood is how the rep's energy moved across the days. Name a call by its day and start time -- "Tuesday's 3:58 PM call".

` : ""}Write the day review. The manager opens it to decide what to coach tomorrow, in ten seconds:
- headline: one plain sentence on what went wrong (or right) today.
- broke: one plain sentence on where the day broke down -- the step in the funnel where the most conversations were lost, and why (e.g. "Six conversations, but four died at the money objection after the pitch because she rebutted instead of looping"). Never blame the leads: every lost deal is something the rep can do better.
- not_sales: every FULL call that wasn't a sales conversation -- servicing a client who's already enrolled, a third party or wrong person, a call about something else. n and what (a few words, e.g. "servicing an enrolled client"). These are left out of lost.
- lost: one row per FULL sales call that didn't enroll, in call order -- every full call must be in exactly one of: lost, not_sales, or enrolled. n = the call's #number; stage = where it was lost, using one of these step names exactly: ${ROADMAP.map((r) => r.label).join(", ")}; ended = what ended it, 2-5 words ("money objection", "wants to talk to spouse", "hung up during hardship", "callback booked"); at = how far into the call it was lost, as m:ss from the times shown for that call; note = one line on what the rep did, or didn't do, at that moment. Skip voicemails and short calls.
- close_attempts: one row per full call that reached The Pitch or later: n, count = how many times the rep clearly asked for the sale (0 if never), note = a few words (e.g. "asked once, took the first no", "never asked").
- callbacks_set: one row per callback the rep set: n, when = the day and time agreed, or "no set time" if none was pinned down, promised = what the rep said would happen on that call, in a few words. Empty if none.
- needs: the TWO most urgent coaching needs of the day, most urgent first -- the manager picks whichever fits the rep. Rank by how much it cost deals today, how many calls it showed up on, and how clearly the calls show it. Both must be clearly supported by today's calls: if only one is, return one. Never a need about a call that didn't reach that moment. Each: title (the behavior to change, as an instruction, a few words), why (one line: why it ranks here -- e.g. "showed up on 3 calls and cost the 46-minute deal"), moments (1-3 moments that show it, CLEAREST FIRST: n = the call's #number, at = the time inside that call as m:ss, taken from the times shown for that call above, note = what happened there in a few words; each call at most once), coach (what to coach: the replacement behavior, one or two sentences), drill (one practice exercise), check (what to listen for on the next calls to know it improved), ask (one question for the manager to ask the rep about it, in plain words). A voicemail need is about the message itself -- never coach putting the client's debts or pain on a voicemail.
- strength: one thing the rep did well today worth protecting: text, n (the call's #number, or 0), at (m:ss inside that call, or "").
- story: 2-4 sentences on how the day went from first call to last -- did it start well and fade, never get going, fall apart after a bad call?
- mood: the rep's energy and certainty through the day, from the voicemails, short calls and voice notes, with times. Say plainly if it dropped and when.
- opening: what the short calls and hang-ups say about the opening (how far it gets, when clients drop). "" if there were none.
- slipping: 0-3 OTHER places deals slipped today, beyond the two needs (don't repeat them), most important first. title; evidence (which calls, named by start time); vs_best (what the rep did on their best call at that same point); fix (the one change for tomorrow).
- per_call: one plain line per call worth a comment, by its #number (skip voicemails with nothing notable). n is the #number; the line itself doesn't need to name the call.
- coach_now: 1-3 things to work on before the next shift, each with a quick drill (a script section to practice, a mock client, or listening back to a moment of their best call).
- questions_to_ask: 2-4 questions for the manager to ask the rep about today.
How to refer to calls and moments, everywhere you write: name a call ONLY by the time it started, with AM/PM -- "the 3:58 PM call"${multi ? ' (with its day: "Tuesday\'s 3:58 PM call")' : ""} -- never by its #number (the #number is only for the n fields). A moment inside a call is written as how far into the call it was -- "43 minutes in" or "43:34 into the call" -- never as a bare time like "43:34", which reads like a time of day.
Say it once, one way: the headline, story and mood must agree with each other and with the needs. The story is about how the CALLS went (results); the mood is about the REP's energy and certainty. If those point different ways, say so plainly in one sentence ("she stayed warm and steady all day, but it didn't turn into enrollments") -- never call the day bad in one place and good in another without that link.
Rules: plain English, no jargon, no shorthand like "n=", no client names. Never mention sales numbers, KPIs, closing ratio, rank or rotation. Be specific and kind -- a bad day happens; name the fix.`;

  const { data: row, error: ie } = await supabase
    .from("rep_reviews")
    .insert({ org_id: orgId, rep_id: repId, created_by: userId, status: "working", period_from: day, period_to: to, focus, model: REVIEW_MODEL, inputs: { day_review: 1, calls: calls.filter((c) => !c.quick).length, quick: calls.filter((c) => c.quick).length } })
    .select("id")
    .single();
  if (ie || !row) return NextResponse.json({ error: ie?.message || "Couldn't start the review." }, { status: 500 });

  after(async () => {
    try {
      const got = await askJsonCost<Record<string, unknown>>([{ type: "text", text: prompt }], SCHEMA, key, "The day review", 12000);
      const usd = got.usd;
      // If the answer came back wrapped ({"review": {...}}), unwrap it; an answer with no headline and no needs is a failed read, not a blank review.
      let raw = got.data;
      if (typeof raw.headline !== "string") {
        const inner = Object.values(raw).find((x) => x && typeof x === "object" && !Array.isArray(x) && typeof (x as Record<string, unknown>).headline === "string");
        if (inner) raw = inner as Record<string, unknown>;
      }
      if (typeof raw.headline !== "string" || !raw.headline.trim()) throw new Error(`The day review came back empty (got: ${Object.keys(raw).slice(0, 8).join(", ") || "nothing"}). Run it again.`);
      const data = raw as unknown as Omit<DayReview, "day" | "calls">;
      const arr = <T,>(x: T[] | undefined) => (Array.isArray(x) ? x : []);
      const str = (x: unknown) => (typeof x === "string" ? x : "");
      const review: DayReview = {
        headline: str(data.headline),
        broke: str(data.broke),
        lost: arr(data.lost).filter((x) => x && x.n >= 1 && x.n <= list.length),
        not_sales: arr(data.not_sales).filter((x) => x && x.n >= 1 && x.n <= list.length),
        close_attempts: arr(data.close_attempts).filter((x) => x && x.n >= 1 && x.n <= list.length),
        callbacks_set: arr(data.callbacks_set).filter((x) => x && x.n >= 1 && x.n <= list.length),
        funnel,
        story: str(data.story),
        mood: str(data.mood),
        opening: str(data.opening),
        slipping: arr(data.slipping),
        per_call: arr(data.per_call),
        coach_now: arr(data.coach_now),
        questions_to_ask: arr(data.questions_to_ask),
        needs: arr(data.needs).filter((x) => x && x.title).slice(0, 2).map((x) => ({ ...x, moments: arr(x.moments).filter((m) => m && m.n >= 1 && m.n <= list.length).slice(0, 3) })),
        strength: data.strength && data.strength.text ? data.strength : undefined,
        score,
        graded_through,
        day,
        ...(multi ? { to } : {}),
        calls: list,
      };
      await supabase.from("rep_reviews").update({ status: "done", review, finished_at: new Date().toISOString() }).eq("id", row.id);
      await logSpend(supabase, { org_id: orgId, kind: "review", usd, user_id: userId, ref_id: repId });
    } catch (e) {
      await supabase
        .from("rep_reviews")
        .update({ status: "failed", error: (e instanceof Error ? e.message : String(e)).slice(0, 1000), finished_at: new Date().toISOString() })
        .eq("id", row.id);
    }
  });
  return NextResponse.json({ ok: true, id: row.id }, { status: 202 });
}
