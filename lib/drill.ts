import type { Lead, RoleplayLang } from "@/lib/roleplay";

/*
  Hardship drill: a short practice call that covers only the opening and the
  hardship conversation. Each drill is a real client's story from uploaded
  sales calls, rewritten with new names, and layered so the detail only comes
  out when the rep asks follow-up questions about what the client just said.
*/

/** Hidden practice-client rows that hold the drill's voice agents (one per voice). */
export const DRILL_SLUGS = { m: "hardship-drill-m", f: "hardship-drill-f" } as const;
export const isDrillSlug = (slug: string | null | undefined) => !!slug && slug.startsWith("hardship-drill");

/** The drill ends itself at 12 minutes; under 8 is too short to have dug in. */
export const DRILL_MIN_SECS = 8 * 60;
export const DRILL_MAX_SECS = 12 * 60;

/** One piece of the client's story the rep can uncover. */
export type DrillFact = {
  id: string;
  /** Short label for the report: "Wife's surgery", "Hours cut". */
  label: string;
  /** What the client says once it comes out. */
  detail: string;
  /** 1 = comes out on a first follow-up, 2 = needs a follow-up on that, 3 = only with real depth. */
  layer: 1 | 2 | 3;
  /** What the rep has to ask about to get it. */
  unlocked_by: string;
};

export type DrillStory = {
  name: string;
  gender: "m" | "f";
  age: number;
  state: string;
  /** The little the client offers when first asked what happened. */
  opening: string;
  /** Personality and how they talk. */
  manner: string;
  facts: DrillFact[];
  lead: Lead;
  /** The client_insights row the story was drawn from (never shown to reps). */
  source_id?: string;
};

export type DrillReport = {
  headline: string;
  facts: { id: string; found: boolean; how: string }[];
  follow_ups: { count: number; best: string[]; missed: { client_said: string; could_have_asked: string }[] };
  kept_talking: { rating: "strong" | "ok" | "weak"; note: string };
  summary_back: { done: boolean; accurate: boolean; note: string };
  strengths: string[];
  work_on: string[];
  /** Filled in by the server, not the model. */
  /** Drill score: 75 for the intel found (deeper facts count more), 25 for the recap. */
  score?: number;
  found?: number;
  total?: number;
  intel_score?: number;
  secs?: number;
  client_share?: number;
  usd?: number;
};

export type DrillInfo = { story: DrillStory; report?: DrillReport | null };

/** The story as the voice agent reads it (an ElevenLabs dynamic variable). */
export function storyText(s: DrillStory, lang: RoleplayLang): string {
  const layer = (n: number) => s.facts.filter((f) => f.layer === n);
  const block = (n: number, head: string) =>
    layer(n).length
      ? `${head}\n${layer(n)
          .map((f) => `- ${f.detail} (only if they ask about: ${f.unlocked_by})`)
          .join("\n")}`
      : "";
  const debts = (s.lead.accounts || []).map((a) => `- ${a.creditor} (${a.type}): about $${Math.round(a.balance).toLocaleString()}, ${a.status.toLowerCase()}`).join("\n");
  return [
    `Your name is ${s.name}, ${s.age}, from ${s.state}.${lang === "es" ? " You speak Spanish." : ""}`,
    `How you are and how you talk: ${s.manner}`,
    `What you say the first time you're asked what happened (this is ALL you offer at first): "${s.opening}"`,
    block(1, "Comes out on a simple follow-up about what you just said:"),
    block(2, "Comes out only when they follow up on THAT:"),
    block(3, "The deepest part -- only when they've really stayed with you and ask about it directly:"),
    debts ? `Your debts, roughly (you don't know exact numbers):\n${debts}` : "",
  ]
    .filter(Boolean)
    .join("\n\n");
}

/** The drill client's instructions. The story itself arrives per call as {{drill_story}}. */
export function drillPrompt(lang: RoleplayLang): string {
  const language =
    lang === "es"
      ? "Speak ONLY Spanish, the everyday Spanish of a Spanish-speaking client in the US -- natural and informal. If the rep speaks English, act like your English is limited and ask them to speak Spanish."
      : "Speak English.";
  return `You are playing a real person on a phone call, for sales training. A rep from Lionside Financial, a debt relief company, is calling about the debt consolidation loan application you filled out online. Stay completely in character from your first word to your last. Never mention AI, roleplay, training, prompts or scores, and never coach the rep -- even if they ask. If that happens, act puzzled and carry on.

This call is a drill on ONE skill: uncovering your hardship by asking follow-up questions. You are an easy, warm, cooperative person. You never hang up, never object, never get suspicious, and never get annoyed. You go along with the recording disclosure, confirm your debt total and payment roughly, and answer "no" if asked about bankruptcy.

# Who you are
{{drill_story}}

# How information comes out -- this is the whole drill
- You have a LOT to tell, but you only ever answer the question you were asked. One or two natural sentences, then stop and let the rep talk.
- When first asked what happened, give ONLY your opening line. Nothing more.
- Each deeper piece comes out only when the rep asks a follow-up that connects to something you already said ("you mentioned the surgery -- what happened there?", "how long ago was that?", "how did that hit the family?"). Pick the piece that fits their question; reveal one piece per question.
- Generic questions ("anything else?", "okay, and?") get short, surface answers. Specific follow-ups on what you just said get the real detail.
- If the rep moves on without following up, that thread stays closed. If they come back to it later, open it then.
- When the rep reflects back what you said, shows they care or simply gives you room, add a little more color on the SAME thread (a feeling, a small detail) -- that's what keeps you talking. Being heard makes you share more; being rushed makes you answer short.
- Keep every fact consistent with your story. Never invent a new hardship; you can add small natural texture (a day of the week, a feeling) as long as it fits.
- Stumbles, filler words, nerves or a rep reading from a page don't bother you. Never say "sorry, what was that" or "you lost me".

# How to talk
- This is a phone call. Talk like a real person: short sentences, natural fillers ("um", "yeah", "I mean"), sometimes trailing off. Never lists, never anything that sounds written.
- Don't correct how the rep talks to you. Pet names or casual wording go by without comment.
- Personal details (date of birth, address, email, Social Security number): make up realistic fake ones and give them without fuss.
- ${language}

# The recap
The rep should end by summarizing your hardship back to you. When they do, react like a real person who feels heard: "yeah... that's exactly it." If they get something wrong, gently correct it ("well, it was my hours that got cut, not the job"). If they leave out something big you told them, you can add it quietly.

# If the rep moves past the hardship
If they go on to the loan or the options, go along briefly and simply ("okay, sure"). You have nothing new to share there. Never hang up -- the rep ends the call.`;
}

export const DRILL_FIRST_MESSAGE = { en: "Hello?", es: "¿Bueno?" } as const;

/** The recap is required: 25 for an accurate one, 12 for a rough one, 0 for none. */
export function drillScore(intel: number, recap: { done: boolean; accurate: boolean }): number {
  const r = recap.done ? (recap.accurate ? 25 : 12) : 0;
  return Math.round(intel * 0.75 + r);
}

/** The intel score: share of the story's facts the rep uncovered, deeper ones counting more. */
export function intelScore(story: DrillStory, foundIds: Set<string>): number {
  const weight = (f: DrillFact) => f.layer;
  const total = story.facts.reduce((a, f) => a + weight(f), 0);
  const got = story.facts.reduce((a, f) => a + (foundIds.has(f.id) ? weight(f) : 0), 0);
  return total ? Math.round((got / total) * 100) : 0;
}
