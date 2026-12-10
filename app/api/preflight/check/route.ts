import { NextResponse } from "next/server";
import { createServerSupabase } from "@/lib/supabase/server";
import { PREFLIGHT_KEYS } from "@/lib/preflightKey";
import { gradePreflight, type PreflightAnswers } from "@/lib/preflightGrade";

export const runtime = "nodejs";

/**
 * A rep hands in a preflight: checked against the key here (the key never goes
 * to the browser), saved as their attempt, and the result sent back. Managers
 * see every attempt with the Special Notes and the story.
 */
export async function POST(req: Request) {
  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  const body = (await req.json().catch(() => null)) as ({ client?: number } & Partial<PreflightAnswers>) | null;
  const key = body?.client ? PREFLIGHT_KEYS[String(body.client)] : undefined;
  if (!body || !key || !Array.isArray(body.rows)) return NextResponse.json({ error: "Bad request" }, { status: 400 });
  const answers: PreflightAnswers = {
    rows: body.rows.slice(0, 80),
    numbers: body.numbers ?? {},
    notes: String(body.notes ?? "").slice(0, 8000),
    story: String(body.story ?? "").slice(0, 8000),
    active_secs: Math.max(0, Math.min(Number(body.active_secs) || 0, 24 * 3600)),
    started_at: typeof body.started_at === "string" ? body.started_at.slice(0, 40) : undefined,
  };
  const result = gradePreflight(key, answers);
  const { data: p } = await supabase.from("profiles").select("org_id").eq("id", user.id).single();
  const { error } = await supabase.from("preflight_attempts").insert({ org_id: (p as { org_id: string } | null)?.org_id, user_id: user.id, client_no: body.client, answers, result, score: result.score });
  return NextResponse.json({ result, saved: !error, saveError: error?.message });
}
