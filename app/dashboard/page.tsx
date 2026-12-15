"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/app/lib/supabase/client";
import { logout } from "@/app/actions/auth";

function SignOutIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-4 w-4"
      aria-hidden="true"
    >
      <path d="M12.5 3.5H6.5A1.5 1.5 0 0 0 5 5v10a1.5 1.5 0 0 0 1.5 1.5h6" />
      <path d="M10.5 10H17" />
      <path d="M14.5 7.5 17 10l-2.5 2.5" />
    </svg>
  );
}

function DashboardContent() {
  const router = useRouter();
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [showNotice, setShowNotice] = useState(true);

  useEffect(() => {
    const supabase = createClient();

    supabase.auth.getUser().then(({ data: { user } }) => {
      if (!user) {
        router.replace("/login");
        return;
      }

      setUserEmail(user.email ?? null);
      setIsLoading(false);
    });
  }, [router]);

  if (isLoading) {
    return (
      <div className="rounded-xl border border-[#E6E3DB] bg-[#F7F5EF] p-7 text-[15px] text-[#525754] sm:p-9">
        Loading your study space...
      </div>
    );
  }

  return (
    <>
      {showNotice && (
        <div
          role="status"
          className="mb-6 flex items-start justify-between gap-4 rounded-xl border border-[#C7D4CA] bg-[#EEF3EF] px-5 py-4 text-[15px] leading-relaxed text-[#233829]"
        >
          <p>
            <span className="font-semibold">Update:</span> You cannot add
            subjects, chapters, or study material right now because that feature
            is currently being added.
          </p>
          <button
            type="button"
            onClick={() => setShowNotice(false)}
            aria-label="Dismiss update notice"
            className="shrink-0 rounded-md px-2.5 py-1 text-[13px] font-medium text-[#233829] transition-colors hover:bg-[#DCE6DE]"
          >
            Dismiss
          </button>
        </div>
      )}

      <div className="rounded-xl border border-[#E6E3DB] bg-[#F7F5EF] p-7 sm:p-9">
        <p className="text-[12px] font-medium uppercase tracking-[0.14em] text-[#486851]">
          SyllabusOS · Dashboard
        </p>

        <h1 className="mt-2 text-[30px] font-semibold leading-tight tracking-[-0.025em] text-[#111815]">
          Your Study Space
        </h1>

        <p className="mt-3 text-[16px] text-[#525754]">
          Signed in as{" "}
          <span className="font-medium text-[#111815]">{userEmail}</span>
        </p>
      </div>
    </>
  );
}

export default function DashboardPage() {
  return (
    <div
      className="min-h-screen bg-[#FAF9F6] text-[17px] text-[#1A1A1A] antialiased selection:bg-[#486851]/15 selection:text-[#1A1A1A]"
      style={{
        fontFamily:
          '"Plus Jakarta Sans", "Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
      }}
    >
      <header className="border-b border-[#E6E3DB]">
        <div className="mx-auto flex h-16 max-w-4xl items-center justify-between px-6">
          <Link
            href="/dashboard"
            className="text-[17px] font-semibold tracking-tight text-[#111815]"
          >
            SyllabusOS
          </Link>

          <form action={logout}>
            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-md bg-[#C43E32] px-3.5 py-1.5 text-[14px] font-medium text-[#FAF9F6] transition-colors duration-200 hover:bg-[#A83227]"
            >
              <SignOutIcon />
              <span>Sign out</span>
            </button>
          </form>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-6 py-16">
        <Suspense
          fallback={
            <div className="rounded-xl border border-[#E6E3DB] bg-[#F7F5EF] p-7 text-[15px] text-[#525754] sm:p-9">
              Loading your study space...
            </div>
          }
        >
          <DashboardContent />
        </Suspense>
      </main>
    </div>
  );
}