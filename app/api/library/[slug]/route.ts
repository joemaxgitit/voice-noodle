import { readFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import { createServerSupabase } from "@/lib/supabase/server";
import { LIBRARY, deptOfTeam } from "@/lib/library";

export const runtime = "nodejs";

/** One library PDF, untouched, to someone signed in on its department (managers and admins too). */
export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const doc = LIBRARY.find((d) => d.slug === slug);
  if (!doc) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  const { data: p } = await supabase.from("profiles").select("role, team").eq("id", user.id).single();
  const prof = p as { role: string | null; team: string | null } | null;
  const manager = prof?.role === "admin" || prof?.role === "manager";
  if (!manager && deptOfTeam(prof?.team) !== doc.dept) return NextResponse.json({ error: "Not available" }, { status: 403 });
  const bytes = await readFile(path.join(process.cwd(), "library", doc.file));
  return new NextResponse(new Uint8Array(bytes), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="${doc.title.replace(/[^\w ().'-]/g, "")}.pdf"`,
      "Cache-Control": "private, max-age=300",
    },
  });
}
