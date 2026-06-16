export type JobAnalysis = {
  title: string;
  company: string;
  location: string;
  salary: string;
  employment_type: string;
  seniority: string;
  source_url: string;
  short_summary: string[];
  actual_work: string[];
  required_skills: string[];
  preferred_skills: string[];
  tools_and_platforms: string[];
  frameworks: string[];
  databases: string[];
  cloud: string[];
  ai_llm_tools: string[];
  role_tags: string[];
};

export type JobRecord = JobAnalysis & {
  id: string;
  raw_input: string;
  created_at: string;
};

export const listFields = [
  "required_skills",
  "preferred_skills",
  "tools_and_platforms",
  "frameworks",
  "databases",
  "cloud",
  "ai_llm_tools",
  "role_tags"
] as const;

export type ListField = (typeof listFields)[number];
