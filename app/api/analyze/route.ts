import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { analyzeWithDeepSeek, normalizeSourceUrl } from "@/lib/analysis";
import { requestHasValidSession, unauthorizedResponse } from "@/lib/session";
import { getSupabaseServerClient, hasSupabaseConfig } from "@/lib/supabase";

const analyzeRequestSchema = z
  .object({
    rawInput: z.string().max(24_000).optional(),
    description: z.string().max(24_000).optional(),
    sourceUrl: z.string().max(2_048).optional()
  })
  .strict();

export async function POST(request: NextRequest) {
  if (!(await requestHasValidSession(request))) {
    return unauthorizedResponse();
  }

  const contentLength = Number(request.headers.get("content-length") || 0);
  if (contentLength > 30_000) {
    return NextResponse.json({ error: "The job description is too long." }, { status: 413 });
  }

  let input: unknown;
  try {
    input = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const result = analyzeRequestSchema.safeParse(input);
  if (!result.success) {
    const isTooLarge = result.error.issues.some((issue) => issue.code === "too_big");
    return NextResponse.json(
      { error: isTooLarge ? "The submitted job information is too long." : "Invalid request body." },
      { status: isTooLarge ? 413 : 400 }
    );
  }

  const { rawInput, description, sourceUrl } = result.data;
  const jobDescription = (description || rawInput || "").trim();
  const providedUrl = sourceUrl?.trim();

  if (!jobDescription) {
    return NextResponse.json({ error: "Paste a job description first." }, { status: 400 });
  }

  if (jobDescription.length > 24_000) {
    return NextResponse.json({ error: "Job descriptions must be 24,000 characters or fewer." }, { status: 413 });
  }

  if (providedUrl && providedUrl.length > 2_048) {
    return NextResponse.json({ error: "The source URL is too long." }, { status: 400 });
  }

  const jobUrl = normalizeSourceUrl(providedUrl);
  if (providedUrl && !jobUrl) {
    return NextResponse.json({ error: "Enter a valid http or https source URL." }, { status: 400 });
  }

  /*
   * The source URL is stored as reference metadata only. The server never
   * fetches user-provided URLs, which keeps this personal tool from becoming
   * an SSRF proxy.
   */
  if (!hasSupabaseConfig) {
    return NextResponse.json({ error: "Supabase is not configured." }, { status: 500 });
  }

  try {
    const analysis = await analyzeWithDeepSeek(jobDescription, jobUrl);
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

    return NextResponse.json({ job: data }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Analysis failed." },
      { status: 500 }
    );
  }
}
