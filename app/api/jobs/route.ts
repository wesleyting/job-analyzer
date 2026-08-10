import { NextRequest, NextResponse } from "next/server";
import { requestHasValidSession, unauthorizedResponse } from "@/lib/session";
import { getSupabaseServerClient, hasSupabaseConfig } from "@/lib/supabase";

export async function GET(request: NextRequest) {
  if (!(await requestHasValidSession(request))) {
    return unauthorizedResponse();
  }

  if (!hasSupabaseConfig) {
    return NextResponse.json({ jobs: [], warning: "Supabase is not configured." });
  }

  const supabase = getSupabaseServerClient();
  const { data, error } = await supabase
    .from("analyzed_jobs")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(
    { jobs: data },
    { headers: { "Cache-Control": "private, no-store" } }
  );
}
