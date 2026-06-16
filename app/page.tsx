"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { canonicalizeTerm, normalizeKey } from "@/lib/taxonomy";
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
  const [jobs, setJobs] = useState<JobRecord[]>([]);
  const [includeFilter, setIncludeFilter] = useState("");
  const [excludeFilter, setExcludeFilter] = useState("");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [status, setStatus] = useState("Ready");
  const [isAnalyzing, setIsAnalyzing] = useState(false);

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
          listFields.flatMap((field) => job[field]).filter((value) => value !== "Not specified")
        )
      )
    ).sort((a, b) => a.localeCompare(b));
  }, [jobs]);

  const selectedJobs = jobs.filter((job) => selectedIds.includes(job.id));

  async function analyzeJob(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!rawInput.trim()) {
      setStatus("Paste a job URL or description first.");
      return;
    }

    setIsAnalyzing(true);
    setStatus("Analyzing job...");
    try {
      const response = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rawInput })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Analysis failed.");

      setJobs((current) => [data.job, ...current]);
      setRawInput("");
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
              Paste a job URL or raw posting, keep structured notes, filter the market, and copy a clean
              report into ChatGPT.
            </p>
          </div>
          <div className="rounded border border-line bg-white px-3 py-2 text-sm text-slate-700">{status}</div>
        </header>

        <section className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
          <div className="flex flex-col gap-6">
            <form onSubmit={analyzeJob} className="rounded border border-line bg-white p-4 shadow-sm">
              <label htmlFor="job-input" className="text-sm font-medium text-ink">
                Job URL or description
              </label>
              <textarea
                id="job-input"
                value={rawInput}
                onChange={(event) => setRawInput(event.target.value)}
                rows={9}
                className="mt-2 w-full resize-y rounded border border-line bg-white p-3 text-sm leading-6 outline-none focus:border-accent focus:ring-2 focus:ring-teal-100"
                placeholder="Paste a job link or the full job description here..."
              />
              <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs text-slate-500">Unclear fields are stored as Not specified.</p>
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
                          <span className="block text-sm text-slate-600">
                            {job.company} · {job.location}
                          </span>
                        </span>
                      </label>
                      <a
                        href={job.source_url === "Not specified" ? undefined : job.source_url}
                        target="_blank"
                        rel="noreferrer"
                        className="break-all text-sm font-medium text-accent hover:underline"
                      >
                        {job.source_url}
                      </a>
                    </div>

                    <div className="mt-4 grid gap-4 xl:grid-cols-2">
                      <BulletBlock title="Summary" items={job.short_summary} />
                      <BulletBlock title="Actual work" items={job.actual_work} />
                    </div>

                    <div className="mt-4 grid gap-3 md:grid-cols-2">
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

function ChipGroup({ title, values, tone }: { title: string; values: string[]; tone: "teal" | "slate" | "coral" }) {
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
        {(values.length ? values : ["Not specified"]).map((value) => (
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
    job[field].forEach((value) => {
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
