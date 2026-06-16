const canonicalTerms: Record<string, string> = {
  "a/b testing": "A/B Testing",
  "ab testing": "A/B Testing",
  "adobe creative cloud": "Adobe Creative Cloud",
  "ai": "AI",
  "amazon web services": "AWS",
  "aws": "AWS",
  "azure": "Azure",
  "c sharp": "C#",
  "c#": "C#",
  "ci cd": "CI/CD",
  "cicd": "CI/CD",
  "css": "CSS",
  "css3": "CSS",
  "customer facing": "Customer-Facing",
  "customer-facing": "Customer-Facing",
  "dev ops": "DevOps",
  "devops": "DevOps",
  "e commerce": "Ecommerce",
  "e-commerce": "Ecommerce",
  "ecommerce": "Ecommerce",
  "figma": "Figma",
  "front end": "Frontend",
  "front-end": "Frontend",
  "frontend": "Frontend",
  "full stack": "Full Stack",
  "full-stack": "Full Stack",
  "gcp": "Google Cloud",
  "google cloud platform": "Google Cloud",
  "graphql": "GraphQL",
  "html": "HTML",
  "html5": "HTML",
  "java script": "JavaScript",
  "javascript": "JavaScript",
  "javscript": "JavaScript",
  "js": "JavaScript",
  "llm": "LLM",
  "llms": "LLM",
  "ms sql": "SQL Server",
  "mssql": "SQL Server",
  "next": "Next.js",
  "next js": "Next.js",
  "next.js": "Next.js",
  "node": "Node.js",
  "node js": "Node.js",
  "node.js": "Node.js",
  "postgres": "PostgreSQL",
  "postgresql": "PostgreSQL",
  "react": "React",
  "react js": "React",
  "react.js": "React",
  "rest api": "REST API",
  "rest apis": "REST API",
  "restful api": "REST API",
  "saas": "SaaS",
  "seo": "SEO",
  "sql": "SQL",
  "tailwind": "Tailwind CSS",
  "tailwind css": "Tailwind CSS",
  "tailwindcss": "Tailwind CSS",
  "ts": "TypeScript",
  "typescript": "TypeScript",
  "ui": "UI",
  "ui/ux": "UX/UI",
  "user experience": "UX",
  "user interface": "UI",
  "ux": "UX",
  "ux ui": "UX/UI",
  "ux/ui": "UX/UI",
  "vue": "Vue",
  "vue js": "Vue",
  "vue.js": "Vue",
  "wordpress": "WordPress",
  "wp": "WordPress"
};

export function canonicalizeTerm(term: string) {
  const cleaned = term.trim().replace(/\s+/g, " ");
  if (!cleaned) return "";

  const key = normalizeKey(cleaned);
  return canonicalTerms[key] || cleaned;
}

export function canonicalizeList(items: string[]) {
  const seen = new Set<string>();
  const normalized: string[] = [];

  items.forEach((item) => {
    const term = canonicalizeTerm(item);
    if (!term) return;

    const key = normalizeKey(term);
    if (seen.has(key)) return;

    seen.add(key);
    normalized.push(term);
  });

  return normalized;
}

export function normalizeKey(term: string) {
  return term
    .trim()
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[._-]/g, " ")
    .replace(/[^a-z0-9+#/ ]+/g, "")
    .replace(/\s+/g, " ");
}
