"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createClient } from "@/app/lib/supabase/client";
import { logout } from "@/app/actions/auth";
import {
  calculateSyllabusSummary,
  loadUserSyllabus,
  type Subject,
} from "@/app/lib/syllabus-storage";

const NAV_ITEMS = [
  { label: "Dashboard", href: "/dashboard" },
  { label: "Overview", href: "/dashboard/overview" },
  { label: "Subjects", href: "/dashboard/subjects" },
  { label: "Covered", href: "/dashboard/covered" },
  { label: "Statistics", href: "/dashboard/statistics" },
];

function MenuIcon({ open }: { open: boolean }) {
  return open ? (
    <svg
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      className="h-5 w-5"
      aria-hidden="true"
    >
      <path d="M5 5l10 10M15 5L5 15" />
    </svg>
  ) : (
    <svg
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      className="h-5 w-5"
      aria-hidden="true"
    >
      <path d="M3 5.5h14M3 10h14M3 14.5h14" />
    </svg>
  );
}

function SignOutIcon() {
  return (
    <svg
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-4 w-4 shrink-0"
      aria-hidden="true"
    >
      <path d="M12.5 3.5H6.5A1.5 1.5 0 0 0 5 5v10a1.5 1.5 0 0 0 1.5 1.5h6" />
      <path d="M10.5 10H17" />
      <path d="M14.5 7.5 17 10l-2.5 2.5" />
    </svg>
  );
}

export default function OverviewPage() {
  const router = useRouter();
  const pathname = usePathname();

  const [email, setEmail] = useState<string | null>(null);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileOpen]);

  useEffect(() => {
    const supabase = createClient();

    supabase.auth.getUser().then(({ data: { user } }) => {
      if (!user) {
        router.replace("/login");
        return;
      }

      const userEmail = user.email ?? null;
      const storageKey = user.id || userEmail || "guest";

      setEmail(userEmail);
      setSubjects(loadUserSyllabus(storageKey));
    });
  }, [router]);

  const summary = useMemo(() => calculateSyllabusSummary(subjects), [subjects]);

  const subjectRows = useMemo(() => {
    return subjects.map((subject) => {
      let topicsCount = 0;
      let completedCount = 0;

      for (const chapter of subject.chapters) {
        topicsCount += chapter.topics.length;
        for (const topic of chapter.topics) {
          if (topic.completed) completedCount += 1;
        }
      }

      const percent =
        topicsCount === 0 ? 0 : Math.round((completedCount / topicsCount) * 100);

      return {
        id: subject.id,
        name: subject.name,
        chaptersCount: subject.chapters.length,
        topicsCount,
        completedCount,
        percent,
      };
    });
  }, [subjects]);

  const sidebarContent = useMemo(
    () => (
      <div className="flex h-full flex-col justify-between bg-[#F7F5EF] px-4 py-5 sm:px-5 sm:py-6">
        <div className="min-w-0 space-y-6">
          <div className="flex items-center justify-between px-1">
            <Link
              href="/dashboard"
              className="truncate text-[18px] font-semibold tracking-[-0.02em] text-[#111815]"
            >
              SyllabusOS
            </Link>

            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label="Close navigation menu"
              className="rounded-md p-1.5 text-[#525754] transition-colors duration-150 hover:bg-[#EAE6DC] hover:text-[#111815] md:hidden"
            >
              <MenuIcon open={true} />
            </button>
          </div>

          <div className="min-w-0 rounded-lg border border-[#E6E3DB] bg-[#FAF9F6] px-3.5 py-2.5">
            <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-[#6E6D68]">
              Logged in as
            </p>
            <p
              title={email ?? undefined}
              className="mt-0.5 truncate text-[13px] font-medium text-[#111815]"
            >
              {email ?? "Active session"}
            </p>
          </div>

          <nav aria-label="Dashboard navigation" className="space-y-1">
            {NAV_ITEMS.map((item) => {
              const isActive = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center rounded-md px-3.5 py-2 text-[14px] font-medium transition-colors duration-150 ${
                    isActive
                      ? "bg-[#486851] text-[#FAF9F6]"
                      : "text-[#1A1A1A] hover:bg-[#ECE8DE]"
                  }`}
                >
                  <span className="truncate">{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="mt-8 border-t border-[#E6E3DB] pt-4">
          <form action={logout}>
            <button
              type="submit"
              className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-[#C43E32] px-3.5 py-2 text-[14px] font-medium text-[#FAF9F6] transition-colors duration-150 hover:bg-[#A83227]"
            >
              <SignOutIcon />
              <span>Sign out</span>
            </button>
          </form>
        </div>
      </div>
    ),
    [email, pathname]
  );

  return (
    <div
      className="min-h-screen w-full overflow-x-hidden bg-[#FAF9F6] text-[#1A1A1A] antialiased md:flex"
      style={{
        fontFamily:
          '"Plus Jakarta Sans", "Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
      }}
    >
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-[#E6E3DB] bg-[#FAF9F6]/95 px-4 backdrop-blur md:hidden">
        <Link
          href="/dashboard"
          className="text-[16px] font-semibold tracking-[-0.02em] text-[#111815]"
        >
          SyllabusOS
        </Link>

        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          aria-label="Open navigation menu"
          aria-expanded={mobileOpen}
          className="inline-flex items-center gap-2 rounded-md border border-[#E6E3DB] bg-[#F7F5EF] px-3 py-1.5 text-[13px] font-medium text-[#111815] transition-colors duration-150 hover:bg-[#ECE8DE]"
        >
          <MenuIcon open={false} />
          <span>Menu</span>
        </button>
      </header>

      <div
        className={`fixed inset-0 z-40 flex transition-opacity duration-300 ease-out md:hidden ${
          mobileOpen
            ? "pointer-events-auto opacity-100"
            : "pointer-events-none opacity-0"
        }`}
        role="dialog"
        aria-modal="true"
        aria-hidden={!mobileOpen}
      >
        <div
          className="fixed inset-0 bg-[#111815]/30 backdrop-blur-[1px] transition-opacity duration-300 ease-out"
          onClick={() => setMobileOpen(false)}
        />
        <aside
          className={`relative z-10 h-full w-[82vw] max-w-xs border-r border-[#E6E3DB] bg-[#F7F5EF] shadow-xl will-change-transform transition-transform duration-300 ease-out ${
            mobileOpen ? "translate-x-0" : "-translate-x-full"
          }`}
        >
          {sidebarContent}
        </aside>
      </div>

      <aside className="hidden w-64 shrink-0 border-r border-[#E6E3DB] bg-[#F7F5EF] md:sticky md:top-0 md:block md:h-screen lg:w-72">
        {sidebarContent}
      </aside>

      <main className="min-w-0 flex-1 px-4 py-6 sm:px-6 sm:py-8 lg:px-10 lg:py-10">
        <div className="mx-auto max-w-5xl space-y-6">
          <div className="flex flex-col justify-between gap-3 border-b border-[#E6E3DB] pb-5 sm:flex-row sm:items-center">
            <h1 className="text-[22px] font-semibold tracking-[-0.02em] text-[#111815] sm:text-[24px]">
              Overview
            </h1>
            <Link
              href="/dashboard/subjects"
              className="inline-flex items-center justify-center rounded-md bg-[#486851] px-3.5 py-2 text-[13px] font-medium text-[#FAF9F6] transition-colors duration-150 hover:bg-[#3B5642]"
            >
              Manage subjects
            </Link>
          </div>

          <dl className="grid grid-cols-2 gap-4 rounded-xl border border-[#E6E3DB] bg-[#F7F5EF] p-5 sm:grid-cols-4">
            <div>
              <dt className="text-[12px] text-[#6E6D68]">Subjects</dt>
              <dd className="mt-1 text-[20px] font-semibold tabular-nums text-[#111815]">
                {summary.subjectsCount}
              </dd>
            </div>
            <div>
              <dt className="text-[12px] text-[#6E6D68]">Chapters</dt>
              <dd className="mt-1 text-[20px] font-semibold tabular-nums text-[#111815]">
                {summary.chaptersCount}
              </dd>
            </div>
            <div>
              <dt className="text-[12px] text-[#6E6D68]">Covered</dt>
              <dd className="mt-1 text-[20px] font-semibold tabular-nums text-[#486851]">
                {summary.completedTopics}
              </dd>
            </div>
            <div>
              <dt className="text-[12px] text-[#6E6D68]">Remaining</dt>
              <dd className="mt-1 text-[20px] font-semibold tabular-nums text-[#111815]">
                {summary.remainingTopics}
              </dd>
            </div>
          </dl>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            <section className="rounded-xl border border-[#E6E3DB] bg-[#F7F5EF] p-5 lg:col-span-2">
              <div className="flex items-center justify-between">
                <h2 className="text-[14px] font-semibold text-[#111815]">
                  Subjects & Progress
                </h2>
                <span className="text-[12.5px] font-medium tabular-nums text-[#486851]">
                  {summary.completionPercent}% overall
                </span>
              </div>

              {subjectRows.length === 0 ? (
                <p className="mt-4 text-[13.5px] text-[#6E6D68]">
                  No subjects added yet.{" "}
                  <Link
                    href="/dashboard/subjects"
                    className="font-medium text-[#486851] underline underline-offset-4"
                  >
                    Add a subject
                  </Link>
                </p>
              ) : (
                <ul className="mt-4 divide-y divide-[#E6E3DB]">
                  {subjectRows.map((row) => (
                    <li
                      key={row.id}
                      className="flex flex-col justify-between gap-2 py-3 first:pt-1 last:pb-1 sm:flex-row sm:items-center"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-[14px] font-medium text-[#111815]">
                          {row.name}
                        </p>
                        <p className="text-[12.5px] text-[#6E6D68]">
                          {row.chaptersCount}{" "}
                          {row.chaptersCount === 1 ? "chapter" : "chapters"} ·{" "}
                          {row.completedCount}/{row.topicsCount} topics
                        </p>
                      </div>

                      <div className="flex items-center gap-3 sm:w-40">
                        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#E6E3DB]">
                          <div
                            className="h-full bg-[#486851] transition-all duration-300"
                            style={{ width: `${row.percent}%` }}
                          />
                        </div>
                        <span className="w-9 text-right text-[13px] font-medium tabular-nums text-[#486851]">
                          {row.percent}%
                        </span>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="rounded-xl border border-[#E6E3DB] bg-[#F7F5EF] p-5">
              <h2 className="text-[14px] font-semibold text-[#111815]">
                Completion Summary
              </h2>
              <p className="mt-2 text-[13px] text-[#525754]">
                {summary.completedTopics} of {summary.totalTopics} total topics
                completed.
              </p>
              <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-[#E6E3DB]">
                <div
                  className="h-full bg-[#486851] transition-all duration-300"
                  style={{ width: `${summary.completionPercent}%` }}
                />
              </div>
              <div className="mt-5 flex flex-col gap-2 border-t border-[#E6E3DB] pt-4 text-[13px]">
                <Link
                  href="/dashboard/covered"
                  className="font-medium text-[#486851] hover:underline"
                >
                  View covered topics →
                </Link>
                <Link
                  href="/dashboard/statistics"
                  className="font-medium text-[#1A1A1A] hover:underline"
                >
                  Open statistics →
                </Link>
              </div>
            </section>
          </div>
        </div>
      </main>
    </div>
  );
}