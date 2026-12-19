"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createClient } from "@/app/lib/supabase/client";
import { logout } from "@/app/actions/auth";
import {
  calculateSyllabusSummary,
  loadUserSyllabus,
  saveUserSyllabus,
  type Chapter,
  type Subject,
  type Topic,
} from "@/app/lib/syllabus-storage";

type NavItem = {
  label: string;
  href: string;
  icon: "overview" | "subjects" | "covered" | "statistics";
};

type ChapterStat = {
  id: string;
  subjectId: string;
  subjectName: string;
  title: string;
  coveredTopics: number;
  remainingTopics: number;
  totalTopics: number;
  percent: number;
};

type SubjectStat = {
  id: string;
  name: string;
  chaptersCount: number;
  coveredTopics: number;
  remainingTopics: number;
  totalTopics: number;
  percent: number;
  chapters: ChapterStat[];
};

const NAV_ITEMS: NavItem[] = [
  { label: "Overview", href: "/dashboard/overview", icon: "overview" },
  { label: "Subjects", href: "/dashboard/subjects", icon: "subjects" },
  { label: "Covered", href: "/dashboard/covered", icon: "covered" },
  { label: "Statistics", href: "/dashboard/statistics", icon: "statistics" },
];

function NavIcon({ name }: { name: NavItem["icon"] }) {
  switch (name) {
    case "overview":
      return (
        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5 shrink-0" aria-hidden="true">
          <circle cx="10" cy="10" r="7" />
          <path d="M10 6v4l2.5 2" />
        </svg>
      );
    case "subjects":
      return (
        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5 shrink-0" aria-hidden="true">
          <path d="M4.5 4A1.5 1.5 0 0 1 6 2.5h9.5v15H6A1.5 1.5 0 0 1 4.5 16V4Z" />
          <path d="M4.5 14.5H15.5" />
          <path d="M7.5 6.5h5" />
        </svg>
      );
    case "covered":
      return (
        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5 shrink-0" aria-hidden="true">
          <path d="M17 10a7 7 0 1 1-2.05-4.95" />
          <path d="m7.5 10 2 2 4.5-4.5" />
        </svg>
      );
    case "statistics":
      return (
        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5 shrink-0" aria-hidden="true">
          <path d="M4 16V10" />
          <path d="M10 16V4" />
          <path d="M16 16v-8" />
        </svg>
      );
  }
}

function SignOutIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5 shrink-0" aria-hidden="true">
      <path d="M12.5 3.5H6.5A1.5 1.5 0 0 0 5 5v10a1.5 1.5 0 0 0 1.5 1.5h6" />
      <path d="M10.5 10H17" />
      <path d="M14.5 7.5 17 10l-2.5 2.5" />
    </svg>
  );
}

function ProgressCircle({
  percent,
  size = 136,
  strokeWidth = 11,
  label,
  sublabel,
}: {
  percent: number;
  size?: number;
  strokeWidth?: number;
  label: string;
  sublabel?: string;
}) {
  const clamped = Math.max(0, Math.min(100, percent));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  return (
    <div
      className="relative inline-flex shrink-0 items-center justify-center"
      style={{ width: size, height: size }}
    >
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="-rotate-90"
        aria-hidden="true"
      >
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="#E6E3DB"
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="#486851"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className="transition-all duration-500 ease-out"
        />
      </svg>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="text-[26px] font-semibold tabular-nums leading-none text-[#111815]">
          {label}
        </span>
        {sublabel && (
          <span className="mt-1.5 text-[13px] font-medium text-[#6E6D68]">
            {sublabel}
          </span>
        )}
      </div>
    </div>
  );
}

function SubjectWorkloadGraph({ items }: { items: SubjectStat[] }) {
  if (items.length === 0) {
    return (
      <p className="py-8 text-center text-[15px] text-[#6E6D68]">
        No subject statistics available yet.
      </p>
    );
  }

  return (
    <div className="mt-4 rounded-2xl border border-[#E6E3DB] bg-[#FAF9F6] p-3.5 sm:p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-[13px] text-[#6E6D68]">
        <div className="flex items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 shrink-0 rounded-sm bg-[#486851]" />
            <span>Covered</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 shrink-0 rounded-sm bg-[#DCD8CE]" />
            <span>Remaining</span>
          </span>
        </div>
        <span className="tabular-nums">0% – 100%</span>
      </div>

      <div className="flex h-56 items-end gap-3 overflow-x-auto border-b border-[#E6E3DB] pb-3 pt-6 touch-pan-x sm:gap-5">
        {items.map((item) => {
          const hasTopics = item.totalTopics > 0;
          const coveredPct = hasTopics
            ? Math.round((item.coveredTopics / item.totalTopics) * 100)
            : 0;
          const remainingPct = hasTopics ? 100 - coveredPct : 0;

          return (
            <div
              key={item.id}
              title={`${item.name}: ${item.percent}% (${item.coveredTopics}/${item.totalTopics} topics)`}
              className="flex h-full min-w-[78px] flex-1 flex-col items-center justify-end gap-1.5"
            >
              <span className="text-[14px] font-semibold tabular-nums text-[#486851]">
                {item.percent}%
              </span>
              <span className="text-[12px] tabular-nums text-[#6E6D68]">
                {item.remainingTopics} left
              </span>

              <div className="flex h-32 w-full max-w-[48px] flex-col justify-end overflow-hidden rounded-t-lg bg-[#F2EFE8]">
                {hasTopics && remainingPct > 0 && (
                  <div
                    className="w-full bg-[#DCD8CE] transition-all duration-500 ease-out"
                    style={{ height: `${remainingPct}%` }}
                  />
                )}
                {hasTopics && coveredPct > 0 && (
                  <div
                    className="w-full bg-[#486851] transition-all duration-500 ease-out"
                    style={{ height: `${coveredPct}%` }}
                  />
                )}
              </div>

              <span className="w-full truncate text-center text-[13px] font-medium text-[#1A1A1A]">
                {item.name}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

async function fetchUserSyllabus(uid: string, fallbackKey: string): Promise<Subject[]> {
  const supabase = createClient();
  const localCache = loadUserSyllabus(fallbackKey);

  const { data: subjRows, error: subjErr } = await supabase
    .from("subjects")
    .select("id, name, created_at")
    .eq("user_id", uid)
    .order("created_at", { ascending: true });

  if (subjErr) throw new Error(subjErr.message);
  if (!subjRows || subjRows.length === 0) return localCache;

  const subjectIds = subjRows.map((s) => s.id);
  const { data: chapRows, error: chapErr } = await supabase
    .from("chapters")
    .select("id, subject_id, title, position, created_at")
    .eq("user_id", uid)
    .in("subject_id", subjectIds)
    .order("position", { ascending: true })
    .order("created_at", { ascending: true });

  if (chapErr) throw new Error(chapErr.message);

  const chapterIds = (chapRows ?? []).map((c) => c.id);
  let topicRows: {
    id: string;
    chapter_id: string;
    title: string;
    completed: boolean;
    updated_at: string;
  }[] = [];

  if (chapterIds.length > 0) {
    const { data: tRows, error: topErr } = await supabase
      .from("topics")
      .select("id, chapter_id, title, completed, updated_at")
      .eq("user_id", uid)
      .in("chapter_id", chapterIds)
      .order("updated_at", { ascending: true });

    if (topErr) throw new Error(topErr.message);
    topicRows = tRows ?? [];
  }

  const topicsByChapter = new Map<string, Topic[]>();
  for (const t of topicRows) {
    const list = topicsByChapter.get(t.chapter_id) ?? [];
    list.push({
      id: t.id,
      title: t.title,
      completed: Boolean(t.completed),
      updatedAt: t.updated_at,
    });
    topicsByChapter.set(t.chapter_id, list);
  }

  const chaptersBySubject = new Map<string, Chapter[]>();
  for (const c of chapRows ?? []) {
    const list = chaptersBySubject.get(c.subject_id) ?? [];
    list.push({
      id: c.id,
      title: c.title,
      topics: topicsByChapter.get(c.id) ?? [],
    });
    chaptersBySubject.set(c.subject_id, list);
  }

  return subjRows.map((s) => ({
    id: s.id,
    name: s.name,
    chapters: chaptersBySubject.get(s.id) ?? [],
  }));
}

export default function StatisticsPage() {
  const router = useRouter();
  const pathname = usePathname();

  const [email, setEmail] = useState<string | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const [storageKey, setStorageKey] = useState<string | null>(null);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [dbError, setDbError] = useState<string | null>(null);
  const [selectedSubjectFilter, setSelectedSubjectFilter] = useState<string>("all");

  const syncData = useCallback(
    async (uid: string | null, key: string, isCancelled?: () => boolean) => {
      const cached = loadUserSyllabus(key);
      if (!isCancelled?.()) {
        setSubjects(cached);
        setDbError(null);
      }
      if (!uid) return;

      try {
        const remote = await fetchUserSyllabus(uid, key);
        if (isCancelled?.()) return;
        setSubjects(remote);
        saveUserSyllabus(key, remote);
      } catch (err) {
        if (!isCancelled?.()) {
          setDbError(err instanceof Error ? err.message : "Failed to sync syllabus.");
        }
      }
    },
    []
  );

  useEffect(() => {
    let cancelled = false;
    const supabase = createClient();

    supabase.auth.getUser().then(({ data: { user } }) => {
      if (cancelled) return;
      if (!user) {
        router.replace("/login");
        return;
      }
      const key = user.id || user.email || "guest";
      setEmail(user.email ?? null);
      setUserId(user.id);
      setStorageKey(key);
      void syncData(user.id, key, () => cancelled);
    });

    return () => {
      cancelled = true;
    };
  }, [router, syncData]);

  useEffect(() => {
    if (!storageKey) return;
    let cancelled = false;

    const onVisible = () => {
      if (document.visibilityState === "visible") {
        void syncData(userId, storageKey, () => cancelled);
      }
    };

    window.addEventListener("focus", onVisible);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      cancelled = true;
      window.removeEventListener("focus", onVisible);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [userId, storageKey, syncData]);

  const summary = useMemo(() => calculateSyllabusSummary(subjects), [subjects]);

  const subjectStats = useMemo<SubjectStat[]>(() => {
    return subjects.map((subj) => {
      let totalTopics = 0;
      let coveredTopics = 0;

      const chapters: ChapterStat[] = subj.chapters.map((chap) => {
        const chTotal = chap.topics.length;
        const chCovered = chap.topics.filter((t) => t.completed).length;
        const chRemaining = Math.max(0, chTotal - chCovered);
        totalTopics += chTotal;
        coveredTopics += chCovered;

        return {
          id: chap.id,
          subjectId: subj.id,
          subjectName: subj.name,
          title: chap.title,
          coveredTopics: chCovered,
          remainingTopics: chRemaining,
          totalTopics: chTotal,
          percent: chTotal === 0 ? 0 : Math.round((chCovered / chTotal) * 100),
        };
      });

      const remainingTopics = Math.max(0, totalTopics - coveredTopics);
      const percent =
        totalTopics === 0 ? 0 : Math.round((coveredTopics / totalTopics) * 100);

      return {
        id: subj.id,
        name: subj.name,
        chaptersCount: subj.chapters.length,
        coveredTopics,
        remainingTopics,
        totalTopics,
        percent,
        chapters,
      };
    });
  }, [subjects]);

  const visibleChapters = useMemo<ChapterStat[]>(() => {
    if (selectedSubjectFilter === "all") {
      return subjectStats.flatMap((s) => s.chapters);
    }
    return subjectStats.find((s) => s.id === selectedSubjectFilter)?.chapters ?? [];
  }, [subjectStats, selectedSubjectFilter]);

  const sidebarContent = useMemo(
    () => (
      <div className="flex h-full flex-col justify-between overflow-y-auto overscroll-contain touch-pan-y bg-[#F7F5EF] px-4 py-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-[max(1.25rem,env(safe-area-inset-top))] sm:px-5 sm:py-6">
        <div className="min-w-0 space-y-5">
          <div className="flex items-center justify-between px-1">
            <Link
              href="/dashboard"
              className="truncate text-[20px] font-semibold tracking-[-0.02em] text-[#111815]"
            >
              SyllabusOS
            </Link>
          </div>

          <div className="min-w-0 rounded-2xl border border-[#E6E3DB] bg-[#FAF9F6] px-4 py-3">
            <p className="text-[12px] font-semibold uppercase tracking-[0.12em] text-[#6E6D68]">
              Logged in as
            </p>
            <p
              title={email ?? undefined}
              className="mt-0.5 truncate text-[15px] font-medium text-[#111815]"
            >
              {email ?? "Active session"}
            </p>
          </div>

          <nav aria-label="Dashboard navigation" className="space-y-1.5">
            {NAV_ITEMS.map((item) => {
              const isActive = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex min-h-12 items-center gap-3 rounded-xl px-4 py-2.5 text-[16px] font-medium transition-colors duration-150 ${
                    isActive
                      ? "bg-[#486851] text-[#FAF9F6]"
                      : "text-[#1A1A1A] hover:bg-[#ECE8DE]"
                  }`}
                >
                  <NavIcon name={item.icon} />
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
              className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-[#C43E32] px-4 py-2.5 text-[16px] font-semibold text-[#FAF9F6] transition-colors duration-150 hover:bg-[#A83227]"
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
      className="min-h-dvh w-full overflow-x-clip bg-[#FAF9F6] text-[17px] text-[#1A1A1A] antialiased md:flex"
      style={{
        fontFamily:
          '"Plus Jakarta Sans", "Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
      }}
    >
      {/* Mobile Safe-Area Header */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-[#E6E3DB] bg-[#FAF9F6]/95 px-4 pt-[max(0.5rem,env(safe-area-inset-top))] pb-2.5 backdrop-blur md:hidden">
        <Link
          href="/dashboard"
          className="truncate text-[19px] font-semibold tracking-[-0.02em] text-[#111815]"
        >
          SyllabusOS
        </Link>
        <form action={logout}>
          <button
            type="submit"
            aria-label="Sign out"
            className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-[#E6E3DB] bg-[#F7F5EF] px-3.5 py-1.5 text-[14px] font-semibold text-[#C43E32] transition-colors active:bg-[#ECE8DE]"
          >
            <SignOutIcon />
            <span>Sign out</span>
          </button>
        </form>
      </header>

      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-[#E6E3DB] bg-[#F7F5EF] md:sticky md:top-0 md:block md:h-dvh lg:w-72">
        {sidebarContent}
      </aside>

      {/* Main Content */}
      <main className="min-w-0 flex-1 px-3.5 py-5 pb-[max(5.5rem,calc(env(safe-area-inset-bottom)+4.5rem))] sm:px-6 sm:py-8 md:pb-[max(3rem,env(safe-area-inset-bottom))] lg:px-10 lg:py-10">
        <div className="mx-auto max-w-6xl space-y-5 sm:space-y-6">
          {/* Header */}
          <div className="flex flex-col justify-between gap-4 border-b border-[#E6E3DB] pb-5 sm:flex-row sm:items-end">
            <div className="flex min-w-0 items-start gap-3 sm:items-center sm:gap-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-[#E6E3DB] bg-[#F7F5EF] text-[#486851] sm:h-12 sm:w-12">
                <NavIcon name="statistics" />
              </div>
              <div className="min-w-0">
                <h1 className="text-[28px] font-semibold leading-tight tracking-[-0.025em] text-[#111815] sm:text-[34px]">
                  Statistics
                </h1>
                <p className="mt-1 text-[15px] leading-snug tabular-nums text-[#525754] sm:text-[16px]">
                  {summary.subjectsCount} subjects · {summary.chaptersCount} chapters ·{" "}
                  {summary.completedTopics}/{summary.totalTopics} topics
                </p>
              </div>
            </div>

            <Link
              href="/dashboard/subjects"
              className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-[#486851] px-5 py-2.5 text-[16px] font-semibold text-[#FAF9F6] transition-colors duration-150 active:scale-[0.99] hover:bg-[#3B5642] sm:w-auto"
            >
              <NavIcon name="subjects" />
              <span>Manage Subjects</span>
            </Link>
          </div>

          {dbError && (
            <div
              role="alert"
              className="rounded-2xl border border-[#E2B4AE] bg-[#FDF3F2] px-4 py-3.5 text-[15px] text-[#A83227]"
            >
              {dbError}
            </div>
          )}

          {/* Statistics Ring & Counters */}
          <section className="grid grid-cols-1 gap-4 rounded-2xl border border-[#E6E3DB] bg-[#F7F5EF] p-4 sm:gap-5 sm:p-6 lg:grid-cols-12 lg:items-center">
            <div className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-[#E6E3DB] bg-[#FAF9F6] p-5 lg:col-span-4">
              <ProgressCircle
                percent={summary.completionPercent}
                size={140}
                strokeWidth={11}
                label={`${summary.completionPercent}%`}
                sublabel="Covered"
              />
              <p className="mt-1 text-[17px] font-semibold text-[#111815]">
                Overall Statistics
              </p>
              <p className="text-[14px] tabular-nums text-[#6E6D68]">
                {summary.completedTopics} of {summary.totalTopics} topics
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:col-span-8">
              <div className="min-w-0 rounded-2xl border border-[#E6E3DB] bg-[#FAF9F6] p-4">
                <p className="text-[12px] font-semibold uppercase tracking-[0.08em] text-[#6E6D68] sm:text-[13px]">
                  Subjects
                </p>
                <p className="mt-1 text-[28px] font-semibold tabular-nums text-[#111815] sm:text-[32px]">
                  {summary.subjectsCount}
                </p>
              </div>

              <div className="min-w-0 rounded-2xl border border-[#E6E3DB] bg-[#FAF9F6] p-4">
                <p className="text-[12px] font-semibold uppercase tracking-[0.08em] text-[#6E6D68] sm:text-[13px]">
                  Chapters
                </p>
                <p className="mt-1 text-[28px] font-semibold tabular-nums text-[#111815] sm:text-[32px]">
                  {summary.chaptersCount}
                </p>
              </div>

              <div className="min-w-0 rounded-2xl border border-[#E6E3DB] bg-[#FAF9F6] p-4">
                <p className="text-[12px] font-semibold uppercase tracking-[0.08em] text-[#6E6D68] sm:text-[13px]">
                  Covered
                </p>
                <p className="mt-1 text-[28px] font-semibold tabular-nums text-[#486851] sm:text-[32px]">
                  {summary.completedTopics}
                </p>
              </div>

              <div className="min-w-0 rounded-2xl border border-[#E6E3DB] bg-[#FAF9F6] p-4">
                <p className="text-[12px] font-semibold uppercase tracking-[0.08em] text-[#6E6D68] sm:text-[13px]">
                  Remaining
                </p>
                <p className="mt-1 text-[28px] font-semibold tabular-nums text-[#111815] sm:text-[32px]">
                  {summary.remainingTopics}
                </p>
              </div>
            </div>
          </section>

          {/* Subject Workload Graph */}
          <section className="rounded-2xl border border-[#E6E3DB] bg-[#F7F5EF] p-4 sm:p-6">
            <div className="flex items-center justify-between gap-2 border-b border-[#E6E3DB] pb-3.5">
              <div className="flex items-center gap-2.5">
                <NavIcon name="statistics" />
                <h2 className="text-[18px] font-semibold text-[#111815] sm:text-[20px]">
                  Subject Statistics
                </h2>
              </div>
              <span className="rounded-full bg-[#EBF1EC] px-3 py-1 text-[14px] font-semibold tabular-nums text-[#486851]">
                {summary.completionPercent}% overall
              </span>
            </div>

            <SubjectWorkloadGraph items={subjectStats} />
          </section>

          {/* Chapters Progress */}
          <section className="rounded-2xl border border-[#E6E3DB] bg-[#F7F5EF] p-4 sm:p-6">
            <div className="flex flex-col gap-3 border-b border-[#E6E3DB] pb-3.5 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-2.5">
                <NavIcon name="subjects" />
                <h2 className="text-[18px] font-semibold text-[#111815] sm:text-[20px]">
                  Chapters Progress ({visibleChapters.length})
                </h2>
              </div>
              <span className="text-[14px] font-medium tabular-nums text-[#6E6D68]">
                {summary.chaptersCount} total
              </span>
            </div>

            {subjectStats.length > 0 && (
              <div className="-mx-4 mt-3.5 flex items-center gap-2 overflow-x-auto px-4 pb-1 touch-pan-x sm:mx-0 sm:flex-wrap sm:px-0">
                <button
                  type="button"
                  onClick={() => setSelectedSubjectFilter("all")}
                  className={`min-h-10 shrink-0 rounded-full px-3.5 py-1.5 text-[14px] font-semibold transition-colors ${
                    selectedSubjectFilter === "all"
                      ? "bg-[#486851] text-[#FAF9F6]"
                      : "border border-[#E6E3DB] bg-[#FAF9F6] text-[#1A1A1A] active:bg-[#ECE8DE]"
                  }`}
                >
                  All ({summary.chaptersCount})
                </button>
                {subjectStats.map((subj) => (
                  <button
                    key={subj.id}
                    type="button"
                    onClick={() => setSelectedSubjectFilter(subj.id)}
                    className={`min-h-10 shrink-0 rounded-full px-3.5 py-1.5 text-[14px] font-semibold transition-colors ${
                      selectedSubjectFilter === subj.id
                        ? "bg-[#486851] text-[#FAF9F6]"
                        : "border border-[#E6E3DB] bg-[#FAF9F6] text-[#1A1A1A] active:bg-[#ECE8DE]"
                    }`}
                  >
                    {subj.name}
                  </button>
                ))}
              </div>
            )}

            {visibleChapters.length === 0 ? (
              <div className="mt-4 rounded-2xl border border-dashed border-[#DCD8CE] bg-[#FAF9F6] px-5 py-10 text-center">
                <p className="text-[18px] font-semibold text-[#111815]">
                  No chapters added yet
                </p>
                <p className="mt-1.5 text-[15px] text-[#6E6D68]">
                  Add subjects and chapters in{" "}
                  <Link
                    href="/dashboard/subjects"
                    className="font-semibold text-[#486851] underline underline-offset-4"
                  >
                    Subjects
                  </Link>
                  .
                </p>
              </div>
            ) : (
              <ul className="mt-4 divide-y divide-[#E6E3DB] rounded-2xl border border-[#E6E3DB] bg-[#FAF9F6]">
                {visibleChapters.map((chap) => (
                  <li
                    key={chap.id}
                    className="flex flex-col justify-between gap-3 px-4 py-4 sm:flex-row sm:items-center sm:px-5"
                  >
                    <div className="min-w-0">
                      <p className="break-words text-[17px] font-semibold text-[#111815]">
                        {chap.title}
                      </p>
                      <p className="mt-0.5 text-[14px] tabular-nums text-[#6E6D68]">
                        {chap.subjectName} · {chap.coveredTopics}/{chap.totalTopics} covered ·{" "}
                        {chap.remainingTopics} left
                      </p>
                    </div>

                    <div className="flex items-center gap-3 sm:w-48">
                      <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-[#E6E3DB]">
                        <div
                          className="h-full rounded-full bg-[#486851] transition-all duration-300"
                          style={{ width: `${chap.percent}%` }}
                        />
                      </div>
                      <span className="w-12 text-right text-[15px] font-semibold tabular-nums text-[#486851]">
                        {chap.percent}%
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </main>

      {/* Mobile Bottom Navbar */}
      <nav
        aria-label="Mobile bottom navigation"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-[#E6E3DB] bg-[#FAF9F6]/95 pb-[max(0.35rem,env(safe-area-inset-bottom))] backdrop-blur md:hidden"
      >
        <div className="grid grid-cols-4">
          {NAV_ITEMS.map((item) => {
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex min-h-14 flex-col items-center justify-center gap-1 px-1 text-[11.5px] font-semibold transition-colors ${
                  isActive ? "text-[#486851]" : "text-[#6E6D68] active:text-[#111815]"
                }`}
              >
                <span
                  className={`flex h-7 w-11 items-center justify-center rounded-full ${
                    isActive ? "bg-[#EBF1EC] text-[#486851]" : ""
                  }`}
                >
                  <NavIcon name={item.icon} />
                </span>
                <span className="truncate">{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}