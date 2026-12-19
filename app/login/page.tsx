"use client";

import React, { useActionState, useState } from "react";
import Link from "next/link";
import { login, type AuthActionState } from "@/app/actions/auth";

function ArrowLeftIcon({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.85}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="M19 12H5" />
      <path d="m12 19-7-7 7-7" />
    </svg>
  );
}

function ArrowRightIcon({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.85}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="M5 12h14" />
      <path d="m12 5 7 7-7 7" />
    </svg>
  );
}

function SpinnerIcon({ className = "h-5 w-5 animate-spin" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <circle
        cx="12"
        cy="12"
        r="9"
        stroke="currentColor"
        strokeOpacity={0.25}
        strokeWidth={2.25}
      />
      <path
        d="M21 12a9 9 0 0 0-9-9"
        stroke="currentColor"
        strokeWidth={2.25}
        strokeLinecap="round"
      />
    </svg>
  );
}

export default function LoginPage() {
  const [state, formAction, isPending] = useActionState<AuthActionState, FormData>(
    login,
    null
  );
  const [clientError, setClientError] = useState<string | null>(null);

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    const formData = new FormData(e.currentTarget);
    const email = formData.get("email")?.toString().trim() ?? "";
    const password = formData.get("password")?.toString() ?? "";

    setClientError(null);

    if (!email && !password) {
      e.preventDefault();
      setClientError("Please enter both your email and password.");
      return;
    }

    if (!email) {
      e.preventDefault();
      setClientError("Please enter your email address.");
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      e.preventDefault();
      setClientError("Please enter a valid email address.");
      return;
    }

    if (!password) {
      e.preventDefault();
      setClientError("Please enter your password.");
    }
  }

  const displayedError = clientError ?? state?.error ?? null;

  return (
    <div
      className="min-h-dvh w-full bg-[#FAF9F6] text-[#1A1A1A] antialiased flex flex-col justify-between selection:bg-[#486851]/15 selection:text-[#1A1A1A]"
      style={{
        fontFamily:
          '"Plus Jakarta Sans", "Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
      }}
    >
      {/* Safe-area top bar */}
      <header className="w-full px-5 pt-[max(1.25rem,env(safe-area-inset-top))] pb-3">
        <div className="mx-auto flex w-full max-w-md items-center justify-between">
          <Link
            href="/welcome"
            className="inline-flex h-11 items-center gap-2 rounded-full px-2.5 text-[16px] font-medium text-[#525754] transition-colors active:bg-[#E6E3DB]/60 hover:text-[#111815]"
          >
            <ArrowLeftIcon className="h-5 w-5 shrink-0" />
            <span>Welcome</span>
          </Link>

          <span className="text-[14px] font-semibold uppercase tracking-[0.14em] text-[#486851]">
            SyllabusOS
          </span>

          <div className="w-16" aria-hidden="true" />
        </div>
      </header>

      {/* Full-bleed mobile form */}
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-5 py-6">
        <div>
          <p className="text-[14px] font-semibold uppercase tracking-[0.14em] text-[#486851]">
            Account
          </p>

          <h1 className="mt-1.5 text-[40px] font-semibold leading-[1.1] tracking-[-0.025em] text-[#111815]">
            Log in
          </h1>

          <p className="mt-3 text-[18px] leading-relaxed text-[#525754]">
            Sign in to check your syllabus progress and update completed topics.
          </p>

          <form
            action={formAction}
            onSubmit={handleSubmit}
            noValidate
            className="mt-8 space-y-5"
          >
            <div>
              <label
                htmlFor="email"
                className="block text-[16px] font-semibold text-[#111815]"
              >
                Email
              </label>
              <input
                id="email"
                name="email"
                type="email"
                inputMode="email"
                autoComplete="email"
                placeholder="you@example.com"
                onChange={() => setClientError(null)}
                className="mt-2 h-14 w-full rounded-2xl border border-[#DCD8CE] bg-white px-4 text-[18px] text-[#111815] placeholder:text-[#8A8983] focus:border-[#486851] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="password"
                className="block text-[16px] font-semibold text-[#111815]"
              >
                Password
              </label>
              <input
                id="password"
                name="password"
                type="password"
                autoComplete="current-password"
                placeholder="••••••••"
                onChange={() => setClientError(null)}
                className="mt-2 h-14 w-full rounded-2xl border border-[#DCD8CE] bg-white px-4 text-[18px] text-[#111815] placeholder:text-[#8A8983] focus:border-[#486851] focus:outline-none"
              />
            </div>

            {displayedError && (
              <div
                role="alert"
                className="rounded-2xl border border-[#B84A39]/30 bg-[#B84A39]/10 px-4 py-3.5 text-[16px] leading-relaxed text-[#8F3527]"
              >
                {displayedError}
              </div>
            )}

            <button
              type="submit"
              disabled={isPending}
              className="mt-2 inline-flex h-14 w-full items-center justify-center gap-2.5 rounded-full bg-[#486851] px-6 text-[18px] font-semibold text-[#FAF9F6] transition-colors active:scale-[0.99] hover:bg-[#3B5642] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isPending ? (
                <>
                  <SpinnerIcon />
                  <span>Signing in...</span>
                </>
              ) : (
                <>
                  <span>Log in</span>
                  <ArrowRightIcon className="h-5 w-5 shrink-0" />
                </>
              )}
            </button>
          </form>
        </div>
      </main>

      {/* Safe-area bottom signup prompt */}
      <footer className="w-full px-5 pt-3 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
        <div className="mx-auto max-w-md border-t border-[#E6E3DB] pt-4 text-center text-[16px] text-[#5C615E]">
          Don&apos;t have an account yet?{" "}
          <Link
            href="/signup"
            className="inline-flex items-center gap-1 font-semibold text-[#111815] underline decoration-[#486851]/50 underline-offset-4 hover:text-[#486851]"
          >
            <span>Create one</span>
            <ArrowRightIcon className="h-4 w-4 shrink-0" />
          </Link>
        </div>
      </footer>
    </div>
  );
}