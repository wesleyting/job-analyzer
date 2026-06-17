import { NextRequest, NextResponse } from "next/server";
import { analyzeWithDeepSeek } from "@/lib/analysis";
import { getSupabaseServerClient, hasSupabaseConfig } from "@/lib/supabase";

export async function POST(request: NextRequest) {
  const { rawInput, description, sourceUrl } = (await request.json()) as {
    rawInput?: string;
    description?: string;
    sourceUrl?: string;
  };
  const jobDescription = (description || rawInput || "").trim();
  const jobUrl = sourceUrl?.trim();

  if (!jobDescription && !jobUrl) {
    return NextResponse.json({ error: "Paste a job URL or description first." }, { status: 400 });
  }

  if (!hasSupabaseConfig) {
    return NextResponse.json({ error: "Supabase is not configured." }, { status: 500 });
  }

  try {
    const analysis = await analyzeWithDeepSeek(jobDescription || jobUrl || "", jobUrl);
    const rawInputForStorage = [jobUrl ? `URL: ${jobUrl}` : "", jobDescription].filter(Boolean).join("\n\n");
    const supabase = getSupabaseServerClient();
    const { data, error } = await supabase
      .from("analyzed_jobs")
      .insert({ ...analysis, raw_input: rawInputForStorage })
      .select("*")
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ job: data });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Analysis failed." },
      { status: 500 }
    );
  }
}
