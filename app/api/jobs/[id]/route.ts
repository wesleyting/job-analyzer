import { NextRequest, NextResponse } from "next/server";
import { requestHasValidSession, unauthorizedResponse } from "@/lib/session";
import { getSupabaseServerClient, hasSupabaseConfig } from "@/lib/supabase";

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!(await requestHasValidSession(request))) {
    return unauthorizedResponse();
  }

  if (!hasSupabaseConfig) {
    return NextResponse.json({ error: "Supabase is not configured." }, { status: 500 });
  }

  const { id } = await params;
  if (!id) {
    return NextResponse.json({ error: "Missing job id." }, { status: 400 });
  }

  const supabase = getSupabaseServerClient();
  const { error } = await supabase.from("analyzed_jobs").delete().eq("id", id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
