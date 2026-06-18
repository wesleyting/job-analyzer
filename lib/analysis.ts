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

export function normalizeAnalysis(value: unknown, rawInput: string, explicitUrl?: string): JobAnalysis {
  const parsed = jobAnalysisSchema.parse(value);
  const fallbackUrl = cleanUrl(explicitUrl) || extractUrl(rawInput) || "Not specified";

  return {
    ...parsed,
    location: compactLocation(parsed.location),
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

export async function analyzeWithDeepSeek(rawInput: string, explicitUrl?: string): Promise<JobAnalysis> {
  const apiKey = process.env.DEEPSEEK_API_KEY;
  if (!apiKey) {
    throw new Error("DEEPSEEK_API_KEY is not configured.");
  }

  const sourceUrl = cleanUrl(explicitUrl) || extractUrl(rawInput);
  const content = sourceUrl ? await getAnalysisContent(sourceUrl, rawInput) : rawInput;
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
            "You extract job posting information into strict JSON for a fast at-a-glance job research tool. Do not invent details. If unclear or absent, use \"Not specified\" for scalar fields and [] for lists. Extract every detected skill, tool, framework, platform, database, cloud service, AI/LLM tool, and role tag. Prefer concrete facts over generic phrasing. For list fields, use short canonical labels, not copied phrases."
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

List field rules:
- Keep required_skills, preferred_skills, tools_and_platforms, frameworks, databases, cloud, ai_llm_tools, and role_tags as short labels.
- Do not copy long phrases like "WooCommerce or other e-commerce platforms" or "Hosting platforms like DigitalOcean, cPanel, or managed WordPress hosting".
- Split specific items when useful, but avoid generic phrase clutter.
- Prefer "WordPress", "WordPress Plugin", "WooCommerce", "Cloudflare", "CDN", "DNS", "DigitalOcean", "cPanel", or "Hosting" over long descriptions.
- If a phrase says "X or other Y", extract the concrete X and only add Y if it is genuinely useful as a filter.

Location rules:
- Keep location short for scanning.
- Use examples like "Remote", "Remote - Canada", "Hybrid - Vancouver", "Toronto, ON", or "Not specified".
- Do not list every eligible province/state. If a long eligibility list is shown, compress it to the useful region.
- If the job is remote, hybrid, or on-site, make that obvious in the location field.
- If a city is listed but the job is remote, prefer "Remote - City/Region" or "Remote" over just the city.

Summary rules:
- Make each bullet specific enough that a person can understand the job instantly.
- Mention the role focus, product/domain, standout requirements, unusual constraints, and compensation only when present.
- Avoid generic bullets like "work with cross-functional teams" unless the posting gives a specific team/workflow.

Actual work rules:
- Describe concrete day-to-day work from the posting, not vague responsibilities.
- Mention specific tasks, systems, audiences, deliverables, workflows, or tools when present.
- If the posting is vague, say what is actually stated instead of filling gaps.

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

  return normalizeAnalysis(JSON.parse(text), rawInput, sourceUrl);
}

function extractUrl(value: string) {
  return value.match(/https?:\/\/[^\s)]+/i)?.[0];
}

function cleanUrl(value?: string) {
  const trimmed = value?.trim();
  if (!trimmed) return undefined;
  return extractUrl(trimmed) || trimmed;
}

async function getAnalysisContent(url: string, rawInput: string) {
  const pastedText = rawInput.replace(/https?:\/\/[^\s)]+/gi, " ").replace(/\s+/g, " ").trim();

  if (pastedText.length > 500) {
    return rawInput;
  }

  return fetchReadableText(url, rawInput);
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

function compactLocation(location: string) {
  const value = location.trim();
  if (!value || value === "Not specified") return "Not specified";

  const lower = value.toLowerCase();
  const beforeParenthesis = value.split("(")[0].trim();
  const hasLongParenthetical = /\([^)]*,[^)]*,[^)]*\)/.test(value);
  const canadaSignals = [
    "alberta",
    "british columbia",
    "manitoba",
    "new brunswick",
    "newfoundland",
    "nova scotia",
    "ontario",
    "prince edward island",
    "quebec",
    "saskatchewan",
    "canada"
  ];

  if (lower.includes("remote") && canadaSignals.some((signal) => lower.includes(signal))) {
    return "Remote - Canada";
  }

  if (lower.includes("remote") && hasLongParenthetical) {
    return "Remote";
  }

  if (hasLongParenthetical && beforeParenthesis) {
    return beforeParenthesis;
  }

  if (value.length > 70 && beforeParenthesis) {
    return beforeParenthesis;
  }

  return value.length > 70 ? `${value.slice(0, 67).trim()}...` : value;
}
