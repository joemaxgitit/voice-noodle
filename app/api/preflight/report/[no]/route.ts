import { readFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import { createServerSupabase } from "@/lib/supabase/server";

export const runtime = "nodejs";

/** A practice client's credit report (fictional), to sales reps and managers only. */
export async function GET(_req: Request, { params }: { params: Promise<{ no: string }> }) {
  const { no } = await params;
  if (!/^[1-5]$/.test(no)) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  const { data: p } = await supabase.from("profiles").select("role, team").eq("id", user.id).single();
  const prof = p as { role: string | null; team: string | null } | null;
  const manager = prof?.role === "admin" || prof?.role === "manager";
  if (!manager && (prof?.team === "ams" || prof?.team === "openers")) return NextResponse.json({ error: "Not available" }, { status: 403 });
  const page = await readFile(path.join(process.cwd(), "preflight", `${no}.html`), "utf8");
  return new NextResponse(page, { headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "private, max-age=300" } });
}
