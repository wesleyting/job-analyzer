"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { canonicalizeList, canonicalizeTerm, normalizeKey } from "@/lib/taxonomy";
import type { JobRecord, ListField } from "@/lib/types";
import { listFields } from "@/lib/types";

const patternGroups: Array<{ key: ListField; label: string }> = [
  { key: "required_skills", label: "Required skills" },
  { key: "preferred_skills", label: "Preferred skills" },
  { key: "tools_and_platforms", label: "Tools/platforms" },
  { key: "frameworks", label: "Frameworks" },
  { key: "role_tags", label: "Role tags" }
];

const includeExamples = ["React", "TypeScript", "Frontend", "Full Stack"];
const excludeExamples = ["WordPress", "DevOps", "Agency", "Customer-Facing"];

export default function Home() {
  const [rawInput, setRawInput] = useState("");
  const [sourceUrl, setSourceUrl] = useState("");
  const [jobs, setJobs] = useState<JobRecord[]>([]);
  const [includeFilter, setIncludeFilter] = useState("");
  const [excludeFilter, setExcludeFilter] = useState("");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [status, setStatus] = useState("Ready");
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/jobs")
      .then((response) => response.json())
      .then((data) => {
        setJobs(data.jobs || []);
        if (data.warning) setStatus(data.warning);
      })
      .catch(() => setStatus("Could not load saved jobs."));
  }, []);

  const includeTerms = parseTerms(includeFilter);
  const excludeTerms = parseTerms(excludeFilter);

  const filteredJobs = useMemo(() => {
    return jobs.filter((job) => {
      const searchable = searchableTerms(job);
      const hasInclude =
        includeTerms.length === 0 ||
        includeTerms.every((term) => searchable.some((value) => value.includes(term)));
      const hasExclude = excludeTerms.some((term) => searchable.some((value) => value.includes(term)));
      return hasInclude && !hasExclude;
    });
  }, [jobs, includeTerms, excludeTerms]);

  const allFilterOptions = useMemo(() => {
    return Array.from(
      new Set(
        jobs.flatMap((job) =>
          canonicalizeList(listFields.flatMap((field) => job[field])).filter((value) => value !== "Not specified")
        )
      )
    ).sort((a, b) => a.localeCompare(b));
  }, [jobs]);

  const selectedJobs = jobs.filter((job) => selectedIds.includes(job.id));

  async function analyzeJob(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!rawInput.trim()) {
      setStatus("Paste a job description first.");
      return;
    }

    setIsAnalyzing(true);
    setStatus("Analyzing job...");
    try {
      const response = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ description: rawInput, sourceUrl })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Analysis failed.");

      setJobs((current) => [data.job, ...current]);
      setRawInput("");
      setSourceUrl("");
      setSelectedIds((current) => [...current, data.job.id]);
      setStatus("Job analyzed and saved.");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Analysis failed.");
    } finally {
      setIsAnalyzing(false);
    }
  }

  async function copyReport() {
    if (selectedJobs.length === 0) {
      setStatus("Select one or more jobs to export.");
      return;
    }

    await navigator.clipboard.writeText(buildExport(selectedJobs));
    setStatus(`Copied ${selectedJobs.length} job${selectedJobs.length === 1 ? "" : "s"} to clipboard.`);
  }

  async function deleteJob(job: JobRecord) {
    const confirmed = window.confirm(`Delete "${job.title}" from saved jobs?`);
    if (!confirmed) return;

    setDeletingId(job.id);
    setStatus("Deleting job...");
    try {
      const response = await fetch(`/api/jobs/${job.id}`, { method: "DELETE" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Delete failed.");

      setJobs((current) => current.filter((currentJob) => currentJob.id !== job.id));
      setSelectedIds((current) => current.filter((selectedId) => selectedId !== job.id));
      setStatus("Job deleted.");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Delete failed.");
    } finally {
      setDeletingId(null);
    }
  }

  function toggleSelected(id: string) {
    setSelectedIds((current) =>
      current.includes(id) ? current.filter((selectedId) => selectedId !== id) : [...current, id]
    );
  }

  return (
    <main className="min-h-screen bg-mist">
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 py-6 sm:px-6 lg:px-8">
        <header className="flex flex-col gap-2 border-b border-line pb-5 md:flex-row md:items-end md:justify-between">
          <div>
            <h1 className="text-3xl font-semibold tracking-normal text-ink">Job Market Analyzer</h1>
            <p className="mt-1 max-w-2xl text-sm text-slate-600">
              Paste a job description, keep its source link when useful, and quickly scan what matters.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="rounded border border-line bg-white px-3 py-2 text-sm text-slate-700">{status}</div>
            <form action="/api/auth/logout" method="post">
              <button
                type="submit"
                className="rounded border border-line bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Sign out
              </button>
            </form>
          </div>
        </header>

        <section className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
          <div className="flex flex-col gap-6">
            <form onSubmit={analyzeJob} className="rounded border border-line bg-white p-4 shadow-sm">
              <label htmlFor="job-input" className="text-sm font-medium text-ink">
                Job description
              </label>
              <textarea
                id="job-input"
                value={rawInput}
                onChange={(event) => setRawInput(event.target.value)}
                rows={9}
                maxLength={24000}
                className="mt-2 w-full resize-y rounded border border-line bg-white p-3 text-sm leading-6 outline-none focus:border-accent focus:ring-2 focus:ring-teal-100"
                placeholder="Paste the copied job description here..."
              />
              <label htmlFor="source-url" className="mt-3 block text-sm font-medium text-ink">
                Source URL <span className="font-normal text-slate-500">(optional)</span>
              </label>
              <input
                id="source-url"
                value={sourceUrl}
                onChange={(event) => setSourceUrl(event.target.value)}
                maxLength={2048}
                className="mt-2 w-full rounded border border-line bg-white px-3 py-2 text-sm outline-none focus:border-accent focus:ring-2 focus:ring-teal-100"
                placeholder="https://example.com/job-posting"
              />
              <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs text-slate-500">
                  Paste the listing text for analysis. The URL is saved only as a reference link.
                </p>
                <button
                  type="submit"
                  disabled={isAnalyzing}
                  className="rounded bg-accent px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isAnalyzing ? "Analyzing..." : "Analyze Job"}
                </button>
              </div>
            </form>

            <section className="rounded border border-line bg-white p-4 shadow-sm">
              <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
                <div>
                  <h2 className="text-lg font-semibold text-ink">Filters</h2>
                  <p className="text-sm text-slate-600">Temporary view filters. Saved data stays untouched.</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setIncludeFilter("");
                    setExcludeFilter("");
                  }}
                  className="rounded border border-line px-3 py-2 text-sm font-medium hover:bg-slate-50"
                >
                  Clear filters
                </button>
              </div>
              <div className="mt-4 grid gap-3 md:grid-cols-2">
                <FilterInput
                  label="Include skills/tags"
                  value={includeFilter}
                  onChange={setIncludeFilter}
                  placeholder="React, TypeScript"
                  options={allFilterOptions}
                  examples={includeExamples}
                />
                <FilterInput
                  label="Exclude skills/tags"
                  value={excludeFilter}
                  onChange={setExcludeFilter}
                  placeholder="WordPress, DevOps"
                  options={allFilterOptions}
                  examples={excludeExamples}
                />
              </div>
            </section>

            <section className="flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-semibold text-ink">Analyzed jobs</h2>
                  <p className="text-sm text-slate-600">
                    Showing {filteredJobs.length} of {jobs.length}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={copyReport}
                  className="rounded bg-ink px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
                >
                  Copy selected report
                </button>
              </div>

              {filteredJobs.length === 0 ? (
                <div className="rounded border border-dashed border-line bg-white p-8 text-center text-sm text-slate-600">
                  No jobs match the current view.
                </div>
              ) : (
                filteredJobs.map((job) => (
                  <article key={job.id} className="rounded border border-line bg-white p-4 shadow-sm">
                    <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                      <label className="flex min-w-0 items-start gap-3">
                        <input
                          type="checkbox"
                          checked={selectedIds.includes(job.id)}
                          onChange={() => toggleSelected(job.id)}
                          className="mt-1 h-4 w-4 accent-teal-700"
                        />
                        <span className="min-w-0">
                          <span className="block text-lg font-semibold text-ink">{job.title}</span>
                          <span className="block text-sm text-slate-600">{job.company}</span>
                        </span>
                      </label>
                      <div className="flex min-w-0 flex-col items-start gap-3 md:items-end">
                        <LocationBadge location={job.location} />
                        <div className="flex flex-wrap items-center gap-2 md:justify-end">
                          {job.source_url === "Not specified" ? (
                            <span className="text-sm text-slate-500">No URL</span>
                          ) : (
                            <a
                              href={job.source_url}
                              target="_blank"
                              rel="noreferrer"
                              className="max-w-full truncate text-sm font-medium text-accent hover:underline md:max-w-72"
                              title={job.source_url}
                            >
                              Open listing
                            </a>
                          )}
                          <button
                            type="button"
                            onClick={() => deleteJob(job)}
                            disabled={deletingId === job.id}
                            className="rounded border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-60"
                          >
                            {deletingId === job.id ? "Deleting..." : "Delete"}
                          </button>
                        </div>
                      </div>
                    </div>

                    <div className="mt-4 grid gap-4 xl:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
                      <BulletBlock title="Summary" items={job.short_summary} />
                      <BulletBlock title="Actual work" items={job.actual_work} />
                    </div>

                    <div className="mt-4 grid gap-3 md:grid-cols-3">
                      <MetaLine label="Salary" value={job.salary} />
                      <MetaLine label="Employment" value={job.employment_type} />
                      <MetaLine label="Seniority" value={job.seniority} />
                    </div>

                    <div className="mt-4 flex flex-col gap-3">
                      <ChipGroup title="Required skills" values={job.required_skills} tone="teal" />
                      <ChipGroup title="Preferred skills" values={job.preferred_skills} tone="slate" />
                      <ChipGroup title="Tools/platforms" values={job.tools_and_platforms} tone="slate" />
                      <ChipGroup title="Frameworks" values={job.frameworks} tone="slate" />
                      <ChipGroup title="Role tags" values={job.role_tags} tone="coral" />
                    </div>
                  </article>
                ))
              )}
            </section>
          </div>

          <aside className="h-fit rounded border border-line bg-white p-4 shadow-sm lg:sticky lg:top-6">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold text-ink">Market patterns</h2>
                <p className="text-sm text-slate-600">Counts across all saved jobs.</p>
              </div>
              <span className="rounded border border-line px-2 py-1 text-xs text-slate-600">{jobs.length} jobs</span>
            </div>
            <div className="mt-4 flex flex-col gap-5">
              {patternGroups.map((group) => (
                <PatternList key={group.key} title={group.label} entries={countField(jobs, group.key).slice(0, 10)} />
              ))}
            </div>
          </aside>
        </section>
      </div>
    </main>
  );
}

function FilterInput({
  label,
  value,
  onChange,
  placeholder,
  options,
  examples
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  options: string[];
  examples: string[];
}) {
  function addExample(example: string) {
    const current = parseTermsForDisplay(value);
    if (current.some((term) => term.toLowerCase() === example.toLowerCase())) return;
    onChange([...current, example].join(", "));
  }

  return (
    <div>
      <label className="text-sm font-medium text-ink">
        {label}
        <input
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          list={`${label}-options`}
          className="mt-2 w-full rounded border border-line px-3 py-2 text-sm outline-none focus:border-accent focus:ring-2 focus:ring-teal-100"
        />
      </label>
      <datalist id={`${label}-options`}>
        {options.map((option) => (
          <option key={option} value={option} />
        ))}
      </datalist>
      <div className="mt-2 flex flex-wrap gap-2">
        {examples.map((example) => (
          <button
            key={example}
            type="button"
            onClick={() => addExample(example)}
            className="rounded border border-line bg-slate-50 px-2 py-1 text-xs font-medium text-slate-700 hover:border-accent hover:bg-teal-50 hover:text-teal-800"
          >
            {example}
          </button>
        ))}
      </div>
    </div>
  );
}

function BulletBlock({ title, items }: { title: string; items: string[] }) {
  const content = items.length ? items : ["Not specified"];
  return (
    <div>
      <h3 className="text-sm font-semibold text-ink">{title}</h3>
      <ul className="mt-2 list-disc space-y-1 pl-5 text-sm leading-6 text-slate-700">
        {content.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </div>
  );
}

function MetaLine({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded border border-line px-3 py-2">
      <span className="block text-xs font-semibold uppercase text-slate-500">{label}</span>
      <span className="mt-1 block text-sm text-ink">{value}</span>
    </div>
  );
}

function LocationBadge({ location }: { location: string }) {
  const label = formatLocation(location);
  const mode = getWorkplaceMode(location);
  const modeTone =
    mode === "Remote"
      ? "border-emerald-200 bg-emerald-50 text-emerald-800"
      : mode === "Hybrid"
        ? "border-sky-200 bg-sky-50 text-sky-800"
        : mode === "On-site"
          ? "border-amber-200 bg-amber-50 text-amber-800"
          : "border-slate-200 bg-slate-50 text-slate-700";

  return (
    <div className="flex max-w-full flex-wrap items-center gap-2 md:justify-end">
      <span className={`rounded border px-2.5 py-1 text-xs font-semibold ${modeTone}`}>{mode}</span>
      <span
        className="max-w-full truncate rounded border border-line bg-white px-2.5 py-1 text-xs font-semibold text-ink md:max-w-80"
        title={location}
      >
        {label}
      </span>
    </div>
  );
}

function ChipGroup({ title, values, tone }: { title: string; values: string[]; tone: "teal" | "slate" | "coral" }) {
  const displayValues = canonicalizeList(values);
  const chipTone =
    tone === "teal"
      ? "border-teal-200 bg-teal-50 text-teal-800"
      : tone === "coral"
        ? "border-orange-200 bg-orange-50 text-orange-800"
        : "border-slate-200 bg-slate-50 text-slate-700";

  return (
    <div>
      <h3 className="text-sm font-semibold text-ink">{title}</h3>
      <div className="mt-2 flex flex-wrap gap-2">
        {(displayValues.length ? displayValues : ["Not specified"]).map((value) => (
          <span key={value} className={`rounded border px-2 py-1 text-xs font-medium ${chipTone}`}>
            {value}
          </span>
        ))}
      </div>
    </div>
  );
}

function PatternList({ title, entries }: { title: string; entries: Array<[string, number]> }) {
  return (
    <section>
      <h3 className="text-sm font-semibold text-ink">{title}</h3>
      {entries.length === 0 ? (
        <p className="mt-2 text-sm text-slate-500">No data yet.</p>
      ) : (
        <ol className="mt-2 space-y-2">
          {entries.map(([label, count]) => (
            <li key={label} className="flex items-center justify-between gap-3 text-sm">
              <span className="min-w-0 truncate text-slate-700">{label}</span>
              <span className="rounded bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-700">{count}</span>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

function parseTerms(value: string) {
  return value
    .split(",")
    .map((term) => normalizeKey(canonicalizeTerm(term)))
    .filter(Boolean);
}

function parseTermsForDisplay(value: string) {
  return value
    .split(",")
    .map((term) => term.trim())
    .filter(Boolean);
}

function searchableTerms(job: JobRecord) {
  return listFields.flatMap((field) => job[field].map((value) => normalizeKey(canonicalizeTerm(value))));
}

function countField(jobs: JobRecord[], field: ListField): Array<[string, number]> {
  const counts = new Map<string, number>();
  jobs.forEach((job) => {
    canonicalizeList(job[field]).forEach((value) => {
      if (value === "Not specified") return;
      counts.set(value, (counts.get(value) || 0) + 1);
    });
  });

  return Array.from(counts.entries()).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
}

function buildExport(jobs: JobRecord[]) {
  return `Job market analysis set
Total jobs: ${jobs.length}

${jobs
  .map(
    (job, index) => `## Job ${index + 1}: ${job.title}
Company: ${job.company}
Location: ${job.location}
URL: ${job.source_url}

Summary:
${formatBullets(job.short_summary)}

Actual work:
${formatBullets(job.actual_work)}

Required skills:
${formatList(job.required_skills)}

Preferred skills:
${formatList(job.preferred_skills)}

Tools/platforms:
${formatList(job.tools_and_platforms)}

Role tags:
${formatList(job.role_tags)}`
  )
  .join("\n\n")}`;
}

function formatBullets(items: string[]) {
  return (items.length ? items : ["Not specified"]).map((item) => `- ${item}`).join("\n");
}

function formatList(items: string[]) {
  return items.length ? items.join(", ") : "Not specified";
}

function formatLocation(location: string) {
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

  return value.length > 70 ? `${value.slice(0, 67).trim()}...` : value;
}

function getWorkplaceMode(location: string) {
  const lower = location.toLowerCase();
  if (lower.includes("remote")) return "Remote";
  if (lower.includes("hybrid")) return "Hybrid";
  if (lower.includes("on-site") || lower.includes("onsite") || lower.includes("in office")) return "On-site";
  return "Location";
}
