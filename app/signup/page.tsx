"use client";

import React, { useActionState, useState } from "react";
import Link from "next/link";
import { signup, type AuthActionState } from "@/app/actions/auth";

export default function SignupPage() {
  const [state, formAction, isPending] = useActionState<AuthActionState, FormData>(
    signup,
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
      setClientError("Please enter your email and choose a password.");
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
      setClientError("Please create a password.");
      return;
    }

    if (password.length < 8) {
      e.preventDefault();
      setClientError("Password cannot be less than 8 characters.");
    }
  }

  const displayedError = clientError ?? state?.error ?? null;

  return (
    <div
      className="min-h-screen bg-[#FAF9F6] text-[17px] text-[#1A1A1A] antialiased selection:bg-[#486851]/15 selection:text-[#1A1A1A]"
      style={{
        fontFamily:
          '"Plus Jakarta Sans", "Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
      }}
    >
      {/* Minimal Header with Back to Home Button */}
      <header className="border-b border-[#E6E3DB]">
        <div className="mx-auto flex h-16 max-w-4xl items-center justify-between px-6">
          <Link
            href="/"
            className="text-[17px] font-semibold tracking-tight text-[#111815]"
          >
            SyllabusOS
          </Link>

          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-md border border-[#DCD8CE] bg-[#FAF9F6] px-3.5 py-1.5 text-[14px] font-medium text-[#111815] transition-colors duration-200 hover:border-[#486851]/50 hover:bg-[#F2EFE8]"
          >
            <span>Back to home</span>
          </Link>
        </div>
      </header>

      <main className="mx-auto flex max-w-4xl items-center justify-center px-6 py-20 sm:py-28">
        <div className="w-full max-w-md rounded-xl border border-[#E6E3DB] bg-[#F7F5EF] p-7 sm:p-9">
          <p className="text-[12px] font-medium uppercase tracking-[0.14em] text-[#486851]">
            SyllabusOS · New Workspace
          </p>

          <h1 className="mt-2 text-[30px] font-semibold leading-tight tracking-[-0.025em] text-[#111815]">
            Create account
          </h1>

          <p className="mt-2 text-[16px] leading-relaxed text-[#525754]">
            Start with a clean slate and track every topic you finish against
            your full syllabus.
          </p>

          <form
            action={formAction}
            onSubmit={handleSubmit}
            noValidate
            className="mt-7 space-y-5"
          >
            <div>
              <label
                htmlFor="email"
                className="block text-[14px] font-medium text-[#111815]"
              >
                Email
              </label>
              <input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                onChange={() => setClientError(null)}
                className="mt-2 w-full rounded-md border border-[#DCD8CE] bg-[#FAF9F6] px-3.5 py-2.5 text-[16px] text-[#111815] placeholder:text-[#8A8983] focus:border-[#486851] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="password"
                className="block text-[14px] font-medium text-[#111815]"
              >
                Password
              </label>
              <input
                id="password"
                name="password"
                type="password"
                autoComplete="new-password"
                placeholder="At least 8 characters"
                onChange={() => setClientError(null)}
                className="mt-2 w-full rounded-md border border-[#DCD8CE] bg-[#FAF9F6] px-3.5 py-2.5 text-[16px] text-[#111815] placeholder:text-[#8A8983] focus:border-[#486851] focus:outline-none"
              />
              <p className="mt-1.5 text-[13px] text-[#6E6D68]">
                Password cannot be less than 8 characters.
              </p>
            </div>

            {displayedError && (
              <div
                role="alert"
                className="rounded-md border border-[#B84A39]/30 bg-[#B84A39]/10 px-3.5 py-2.5 text-[14px] leading-relaxed text-[#8F3527]"
              >
                {displayedError}
              </div>
            )}

            {state?.success && (
              <div
                role="status"
                className="rounded-md border border-[#486851]/35 bg-[#EEF3EF] px-3.5 py-3 text-[14px] leading-relaxed text-[#233829]"
              >
                {state.success}
              </div>
            )}

            <button
              type="submit"
              disabled={isPending}
              className="w-full rounded-md bg-[#486851] px-5 py-3 text-[15px] font-medium text-[#FAF9F6] transition-colors duration-200 hover:bg-[#3B5642] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isPending ? "Creating account..." : "Create account"}
            </button>
          </form>

          <div className="mt-7 border-t border-[#E6E3DB] pt-5 text-[15px] text-[#5C615E]">
            Already have an account?{" "}
            <Link
              href="/login"
              className="font-medium text-[#111815] underline decoration-[#486851]/50 underline-offset-4 transition-colors hover:text-[#486851]"
            >
              Log in
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}