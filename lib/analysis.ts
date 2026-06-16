import { z } from "zod";
import { canonicalizeList } from "./taxonomy";
import type { JobAnalysis } from "./types";

const arrayOfStrings = z.array(z.string()).default([]);

export const jobAnalysisSchema = z.object({
  title: z.string().default("Not specified"),
  company: z.string().default("Not specified"),
  location: z.string().default("Not specified"),
  salary: z.string().default("Not specified"),
  employment_type: z.string().default("Not specified"),
  seniority: z.string().default("Not specified"),
  source_url: z.string().default("Not specified"),
  short_summary: arrayOfStrings,
  actual_work: arrayOfStrings,
  required_skills: arrayOfStrings,
  preferred_skills: arrayOfStrings,
  tools_and_platforms: arrayOfStrings,
  frameworks: arrayOfStrings,
  databases: arrayOfStrings,
  cloud: arrayOfStrings,
  ai_llm_tools: arrayOfStrings,
  role_tags: arrayOfStrings
});

const roleTagGuide = [
  "Frontend",
  "Backend",
  "Full Stack",
  "UX/UI",
  "Product",
  "Data",
  "DevOps",
  "Internal Tools",
  "Customer-Facing",
  "Client-Facing",
  "Ecommerce",
  "Agency",
  "Startup"
].join(", ");

export function normalizeAnalysis(value: unknown, rawInput: string): JobAnalysis {
  const parsed = jobAnalysisSchema.parse(value);
  const fallbackUrl = extractUrl(rawInput) || "Not specified";

  return {
    ...parsed,
    source_url: parsed.source_url === "Not specified" ? fallbackUrl : parsed.source_url,
    short_summary: clampList(parsed.short_summary, 5),
    actual_work: clampList(parsed.actual_work, 5),
    required_skills: cleanList(parsed.required_skills),
    preferred_skills: cleanList(parsed.preferred_skills),
    tools_and_platforms: cleanList(parsed.tools_and_platforms),
    frameworks: cleanList(parsed.frameworks),
    databases: cleanList(parsed.databases),
    cloud: cleanList(parsed.cloud),
    ai_llm_tools: cleanList(parsed.ai_llm_tools),
    role_tags: cleanList(parsed.role_tags)
  };
}

export async function analyzeWithDeepSeek(rawInput: string): Promise<JobAnalysis> {
  const apiKey = process.env.DEEPSEEK_API_KEY;
  if (!apiKey) {
    throw new Error("DEEPSEEK_API_KEY is not configured.");
  }

  const sourceUrl = extractUrl(rawInput);
  const content = sourceUrl ? await fetchReadableText(sourceUrl, rawInput) : rawInput;
  const payload = await fetch("https://api.deepseek.com/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      model: "deepseek-chat",
      temperature: 0,
      response_format: { type: "json_object" },
      messages: [
        {
          role: "system",
          content:
            "You extract job posting information into strict JSON. Do not invent details. If unclear or absent, use \"Not specified\" for scalar fields and [] for lists. Extract every detected skill, tool, framework, platform, database, cloud service, AI/LLM tool, and role tag. Keep short_summary and actual_work to 3-5 concise bullets each."
        },
        {
          role: "user",
          content: `Return exactly this JSON shape:
{
  "title": "string",
  "company": "string",
  "location": "string",
  "salary": "string",
  "employment_type": "string",
  "seniority": "string",
  "source_url": "string",
  "short_summary": ["3-5 bullets max"],
  "actual_work": ["3-5 bullets max"],
  "required_skills": [],
  "preferred_skills": [],
  "tools_and_platforms": [],
  "frameworks": [],
  "databases": [],
  "cloud": [],
  "ai_llm_tools": [],
  "role_tags": []
}

Role tags should be simple labels, such as: ${roleTagGuide}.

Source URL if present: ${sourceUrl || "Not specified"}

Job content:
${content.slice(0, 24000)}`
        }
      ]
    })
  });

  if (!payload.ok) {
    const message = await payload.text();
    throw new Error(`DeepSeek analysis failed: ${message}`);
  }

  const json = await payload.json();
  const text = json.choices?.[0]?.message?.content;
  if (!text) {
    throw new Error("DeepSeek returned an empty response.");
  }

  return normalizeAnalysis(JSON.parse(text), rawInput);
}

function extractUrl(value: string) {
  return value.match(/https?:\/\/[^\s)]+/i)?.[0];
}

async function fetchReadableText(url: string, fallback: string) {
  try {
    const response = await fetch(url, {
      headers: {
        "User-Agent": "Mozilla/5.0 Job Market Analyzer"
      },
      next: { revalidate: 0 }
    });
    const html = await response.text();
    return html
      .replace(/<script[\s\S]*?<\/script>/gi, " ")
      .replace(/<style[\s\S]*?<\/style>/gi, " ")
      .replace(/<[^>]+>/g, " ")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 30000);
  } catch {
    return fallback;
  }
}

function clampList(items: string[], max: number) {
  return cleanList(items).slice(0, max);
}

function cleanList(items: string[]) {
  return canonicalizeList(items);
}
