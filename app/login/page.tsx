import type { Metadata } from "next";
import { isAuthConfigured } from "@/lib/session";

export const metadata: Metadata = {
  title: "Sign in | Job Market Analyzer",
  robots: { index: false, follow: false }
};

export default async function LoginPage({
  searchParams
}: {
  searchParams: Promise<{ error?: string; next?: string }>;
}) {
  const params = await searchParams;
  const configured = isAuthConfigured();
  const nextPath = safePath(params.next);
  const message =
    params.error === "invalid"
      ? "That access password was not accepted."
      : params.error === "config" || !configured
        ? "Access protection is not configured on the server."
        : null;

  return (
    <main className="flex min-h-screen items-center justify-center bg-mist px-4 py-10">
      <section className="w-full max-w-md rounded border border-line bg-white p-6 shadow-sm">
        <p className="text-sm font-semibold uppercase tracking-wide text-accent">Private tool</p>
        <h1 className="mt-2 text-3xl font-semibold text-ink">Job Market Analyzer</h1>
        <p className="mt-3 text-sm leading-6 text-slate-600">
          Enter your personal access password to open the dashboard.
        </p>

        {message ? (
          <p role="alert" className="mt-4 rounded border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
            {message}
          </p>
        ) : null}

        <form action="/api/auth/login" method="post" className="mt-5">
          <input type="hidden" name="next" value={nextPath} />
          <label htmlFor="access-password" className="text-sm font-medium text-ink">
            Access password
          </label>
          <input
            id="access-password"
            name="password"
            type="password"
            autoComplete="current-password"
            minLength={16}
            required
            disabled={!configured}
            autoFocus
            className="mt-2 w-full rounded border border-line bg-white px-3 py-2 text-sm outline-none focus:border-accent focus:ring-2 focus:ring-teal-100 disabled:bg-slate-100"
          />
          <button
            type="submit"
            disabled={!configured}
            className="mt-4 w-full rounded bg-accent px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Open dashboard
          </button>
        </form>
      </section>
    </main>
  );
}

function safePath(value?: string) {
  return value?.startsWith("/") && !value.startsWith("//") && !value.includes("\\") ? value : "/";
}
