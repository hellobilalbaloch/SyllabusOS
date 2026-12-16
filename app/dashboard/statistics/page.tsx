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
import {
  calcAverageAccuracy,
  createEmptyAchievementsStore,
  loadAchievementsStore,
  type AchievementsStore,
} from "@/app/dashboard/achievements/page";

type NavItem = {
  label: string;
  href: string;
  icon: "overview" | "subjects" | "covered" | "statistics" | "achievements";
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
  { label: "Achievements", href: "/dashboard/achievements", icon: "achievements" },
];

function NavIcon({ name }: { name: NavItem["icon"] }) {
  switch (name) {
    case "overview":
      return (
        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4 shrink-0" aria-hidden="true">
          <circle cx="10" cy="10" r="7" />
          <path d="M10 6v4l2.5 2" />
        </svg>
      );
    case "subjects":
      return (
        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4 shrink-0" aria-hidden="true">
          <path d="M4.5 4A1.5 1.5 0 0 1 6 2.5h9.5v15H6A1.5 1.5 0 0 1 4.5 16V4Z" />
          <path d="M4.5 14.5H15.5" />
          <path d="M7.5 6.5h5" />
        </svg>
      );
    case "covered":
      return (
        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4 shrink-0" aria-hidden="true">
          <path d="M17 10a7 7 0 1 1-2.05-4.95" />
          <path d="m7.5 10 2 2 4.5-4.5" />
        </svg>
      );
    case "statistics":
      return (
        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4 shrink-0" aria-hidden="true">
          <path d="M4 16V10" />
          <path d="M10 16V4" />
          <path d="M16 16v-8" />
        </svg>
      );
    case "achievements":
      return (
        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4 shrink-0" aria-hidden="true">
          <path d="M12.5 3.5H7.5v4.8a2.5 2.5 0 0 0 5 0V3.5Z" />
          <path d="M7.5 5H5.5a1.5 1.5 0 0 0 0 3h2M12.5 5h2a1.5 1.5 0 0 1 0 3h-2" />
          <path d="M10 10.8v3.7M7.2 16.5h5.6" />
        </svg>
      );
  }
}

function MenuIcon({ open }: { open: boolean }) {
  return open ? (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" className="h-5 w-5 shrink-0" aria-hidden="true">
      <path d="M5 5l10 10M15 5L5 15" />
    </svg>
  ) : (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" className="h-5 w-5 shrink-0" aria-hidden="true">
      <path d="M3 5.5h14M3 10h14M3 14.5h14" />
    </svg>
  );
}

function SignOutIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4 shrink-0" aria-hidden="true">
      <path d="M12.5 3.5H6.5A1.5 1.5 0 0 0 5 5v10a1.5 1.5 0 0 0 1.5 1.5h6" />
      <path d="M10.5 10H17" />
      <path d="M14.5 7.5 17 10l-2.5 2.5" />
    </svg>
  );
}

function ProgressCircle({
  percent,
  size = 116,
  strokeWidth = 9,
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
        <span className="text-[18px] font-semibold tabular-nums leading-none text-[#111815]">
          {label}
        </span>
        {sublabel && (
          <span className="mt-1 text-[10.5px] font-medium text-[#6E6D68]">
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
      <p className="py-6 text-center text-[13px] text-[#6E6D68]">
        No subject statistics available yet.
      </p>
    );
  }

  return (
    <div className="mt-4 rounded-xl border border-[#E6E3DB] bg-[#FAF9F6] p-4 sm:p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-[12px] text-[#6E6D68]">
        <div className="flex items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 shrink-0 rounded-sm bg-[#486851]" />
            <span>Covered</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 shrink-0 rounded-sm bg-[#DCD8CE]" />
            <span>Remaining</span>
          </span>
        </div>
        <span className="tabular-nums">0% – 100%</span>
      </div>

      <div className="flex h-52 items-end gap-3 overflow-x-auto border-b border-[#E6E3DB] pb-3 pt-6 sm:gap-5">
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
              className="flex h-full min-w-[70px] flex-1 flex-col items-center justify-end gap-1.5"
            >
              <span className="text-[12px] font-semibold tabular-nums text-[#486851]">
                {item.percent}%
              </span>
              <span className="text-[11px] tabular-nums text-[#6E6D68]">
                {item.remainingTopics} left
              </span>

              <div className="flex h-32 w-full max-w-[44px] flex-col justify-end overflow-hidden rounded-t-md bg-[#F2EFE8]">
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

              <span className="w-full truncate text-center text-[12px] font-medium text-[#1A1A1A]">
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

export default function DashboardPage() {
  const router = useRouter();
  const pathname = usePathname();

  const [email, setEmail] = useState<string | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const [storageKey, setStorageKey] = useState<string | null>(null);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [achievementsStore, setAchievementsStore] = useState<AchievementsStore>(
    createEmptyAchievementsStore
  );
  const [mobileOpen, setMobileOpen] = useState(false);
  const [dbError, setDbError] = useState<string | null>(null);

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

  const syncData = useCallback(
    async (uid: string | null, key: string, isCancelled?: () => boolean) => {
      const cached = loadUserSyllabus(key);
      const loadedTests = loadAchievementsStore(key);
      if (!isCancelled?.()) {
        setSubjects(cached);
        setAchievementsStore(loadedTests);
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

  const chapterTestAvg = useMemo(
    () => calcAverageAccuracy(achievementsStore.chapterTests),
    [achievementsStore.chapterTests]
  );

  const generalTestAvg = useMemo(
    () => calcAverageAccuracy(achievementsStore.generalTests),
    [achievementsStore.generalTests]
  );

  const chapterTestAccuracyMap = useMemo(() => {
    const map = new Map<string, { avg: number; count: number }>();
    const grouped = new Map<string, { earned: number; total: number; count: number }>();

    for (const test of achievementsStore.chapterTests) {
      const key =
        test.chapterId ||
        `${test.subjectName.toLowerCase()}::${(test.chapterTitle ?? "").toLowerCase()}`;
      if (!key) continue;
      const prev = grouped.get(key) ?? { earned: 0, total: 0, count: 0 };
      grouped.set(key, {
        earned: prev.earned + Math.max(0, test.score),
        total: prev.total + Math.max(1, test.total),
        count: prev.count + 1,
      });
    }

    for (const [key, val] of grouped.entries()) {
      map.set(key, {
        avg: Math.min(100, Math.round((val.earned / val.total) * 100)),
        count: val.count,
      });
    }
    return map;
  }, [achievementsStore.chapterTests]);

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

  const allChapters = useMemo<ChapterStat[]>(
    () => subjectStats.flatMap((s) => s.chapters),
    [subjectStats]
  );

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
                  className={`flex items-center gap-2.5 rounded-md px-3.5 py-2 text-[14px] font-medium transition-colors duration-150 ${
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
        <Link href="/dashboard" className="text-[16px] font-semibold tracking-[-0.02em] text-[#111815]">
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
          mobileOpen ? "pointer-events-auto opacity-100" : "pointer-events-none opacity-0"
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
        <div className="mx-auto max-w-6xl space-y-6">
          <div className="flex flex-col justify-between gap-4 border-b border-[#E6E3DB] pb-5 sm:flex-row sm:items-end">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#E6E3DB] bg-[#F7F5EF] text-[#486851]">
                <NavIcon name="statistics" />
              </div>
              <div>
                <h1 className="text-[22px] font-semibold tracking-[-0.02em] text-[#111815] sm:text-[24px]">
                  Statistics
                </h1>
                <p className="text-[13px] tabular-nums text-[#525754]">
                  {summary.subjectsCount} subjects · {summary.chaptersCount} chapters ·{" "}
                  {summary.completedTopics}/{summary.totalTopics} topics
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Link
                href="/dashboard/achievements"
                className="inline-flex items-center justify-center gap-2 rounded-md border border-[#E6E3DB] bg-[#F7F5EF] px-4 py-2 text-[13.5px] font-medium text-[#111815] transition-colors duration-150 hover:bg-[#ECE8DE]"
              >
                <NavIcon name="achievements" />
                <span>Achievements & Tests</span>
              </Link>
              <Link
                href="/dashboard/subjects"
                className="inline-flex items-center justify-center gap-2 rounded-md bg-[#486851] px-4 py-2 text-[13.5px] font-medium text-[#FAF9F6] transition-colors duration-150 hover:bg-[#3B5642]"
              >
                <NavIcon name="subjects" />
                <span>Manage Subjects</span>
              </Link>
            </div>
          </div>

          {dbError && (
            <div
              role="alert"
              className="rounded-xl border border-[#E2B4AE] bg-[#FDF3F2] px-4 py-3 text-[13px] text-[#A83227]"
            >
              {dbError}
            </div>
          )}

          {/* Always-Shown Statistics Ring & Counters */}
          <section className="grid grid-cols-1 gap-5 rounded-xl border border-[#E6E3DB] bg-[#F7F5EF] p-5 sm:p-6 lg:grid-cols-12 lg:items-center">
            <div className="flex flex-col items-center justify-center gap-2 rounded-lg border border-[#E6E3DB] bg-[#FAF9F6] p-5 lg:col-span-4">
              <ProgressCircle
                percent={summary.completionPercent}
                size={120}
                strokeWidth={9.5}
                label={`${summary.completionPercent}%`}
                sublabel="Covered"
              />
              <p className="mt-1 text-[13px] font-medium text-[#111815]">
                Overall Statistics
              </p>
              <p className="text-[12px] tabular-nums text-[#6E6D68]">
                {summary.completedTopics} of {summary.totalTopics} topics
              </p>
            </div>

            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:col-span-8">
              <div className="rounded-lg border border-[#E6E3DB] bg-[#FAF9F6] p-4">
                <p className="text-[11.5px] text-[#6E6D68]">Subjects</p>
                <p className="mt-1 text-[22px] font-semibold tabular-nums text-[#111815]">
                  {summary.subjectsCount}
                </p>
              </div>

              <div className="rounded-lg border border-[#E6E3DB] bg-[#FAF9F6] p-4">
                <p className="text-[11.5px] text-[#6E6D68]">Chapters</p>
                <p className="mt-1 text-[22px] font-semibold tabular-nums text-[#111815]">
                  {summary.chaptersCount}
                </p>
              </div>

              <div className="rounded-lg border border-[#E6E3DB] bg-[#FAF9F6] p-4">
                <p className="text-[11.5px] text-[#6E6D68]">Covered Topics</p>
                <p className="mt-1 text-[22px] font-semibold tabular-nums text-[#486851]">
                  {summary.completedTopics}
                </p>
              </div>

              <div className="rounded-lg border border-[#E6E3DB] bg-[#FAF9F6] p-4">
                <p className="text-[11.5px] text-[#6E6D68]">Remaining Topics</p>
                <p className="mt-1 text-[22px] font-semibold tabular-nums text-[#111815]">
                  {summary.remainingTopics}
                </p>
              </div>

              <div className="rounded-lg border border-[#E6E3DB] bg-[#FAF9F6] p-4">
                <p className="text-[11.5px] text-[#6E6D68]">Chapter Tests Avg</p>
                <p className="mt-1 text-[22px] font-semibold tabular-nums text-[#486851]">
                  {chapterTestAvg}%
                </p>
                <p className="mt-0.5 text-[11px] tabular-nums text-[#6E6D68]">
                  {achievementsStore.chapterTests.length} logged
                </p>
              </div>

              <div className="rounded-lg border border-[#E6E3DB] bg-[#FAF9F6] p-4">
                <p className="text-[11.5px] text-[#6E6D68]">General Tests Avg</p>
                <p className="mt-1 text-[22px] font-semibold tabular-nums text-[#486851]">
                  {generalTestAvg}%
                </p>
                <p className="mt-0.5 text-[11px] tabular-nums text-[#6E6D68]">
                  {achievementsStore.generalTests.length} logged
                </p>
              </div>
            </div>
          </section>

          {/* Always-Shown Subject Workload Graph */}
          <section className="rounded-xl border border-[#E6E3DB] bg-[#F7F5EF] p-5 sm:p-6">
            <div className="flex items-center justify-between border-b border-[#E6E3DB] pb-3.5">
              <div className="flex items-center gap-2">
                <NavIcon name="statistics" />
                <h2 className="text-[15px] font-semibold text-[#111815]">
                  Subject Statistics
                </h2>
              </div>
              <span className="text-[12.5px] font-medium tabular-nums text-[#486851]">
                {summary.completionPercent}% overall
              </span>
            </div>

            <SubjectWorkloadGraph items={subjectStats} />
          </section>

          {/* Always-Shown Chapters Progress */}
          <section className="rounded-xl border border-[#E6E3DB] bg-[#F7F5EF] p-5 sm:p-6">
            <div className="flex items-center justify-between border-b border-[#E6E3DB] pb-3.5">
              <div className="flex items-center gap-2">
                <NavIcon name="subjects" />
                <h2 className="text-[15px] font-semibold text-[#111815]">
                  Chapters Progress ({allChapters.length})
                </h2>
              </div>
              <span className="text-[12px] tabular-nums text-[#6E6D68]">
                {summary.chaptersCount} total
              </span>
            </div>

            {allChapters.length === 0 ? (
              <div className="mt-4 rounded-lg border border-dashed border-[#DCD8CE] bg-[#FAF9F6] px-5 py-8 text-center">
                <p className="text-[13.5px] font-medium text-[#111815]">
                  No chapters added yet
                </p>
                <p className="mt-1 text-[12.5px] text-[#6E6D68]">
                  Add subjects and chapters in{" "}
                  <Link href="/dashboard/subjects" className="font-medium text-[#486851] underline underline-offset-4">
                    Subjects
                  </Link>
                  .
                </p>
              </div>
            ) : (
              <ul className="mt-4 divide-y divide-[#E6E3DB] rounded-lg border border-[#E6E3DB] bg-[#FAF9F6]">
                {allChapters.map((chap) => {
                  const byId = chapterTestAccuracyMap.get(chap.id);
                  const byName = chapterTestAccuracyMap.get(
                    `${chap.subjectName.toLowerCase()}::${chap.title.toLowerCase()}`
                  );
                  const testStat = byId ?? byName;

                  return (
                    <li
                      key={chap.id}
                      className="flex flex-col justify-between gap-2.5 px-4 py-3.5 sm:flex-row sm:items-center"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="truncate text-[14px] font-medium text-[#111815]">
                            {chap.title}
                          </p>
                          {testStat && (
                            <span className="rounded-md bg-[#EBF1EC] px-2 py-0.5 text-[11px] font-medium tabular-nums text-[#486851]">
                              Test: {testStat.avg}% ({testStat.count})
                            </span>
                          )}
                        </div>
                        <p className="text-[12px] tabular-nums text-[#6E6D68]">
                          {chap.subjectName} · {chap.coveredTopics}/{chap.totalTopics} topics covered ·{" "}
                          {chap.remainingTopics} left
                        </p>
                      </div>

                      <div className="flex items-center gap-3 sm:w-44">
                        <div className="h-2 flex-1 overflow-hidden rounded-full bg-[#E6E3DB]">
                          <div
                            className="h-full rounded-full bg-[#486851] transition-all duration-300"
                            style={{ width: `${chap.percent}%` }}
                          />
                        </div>
                        <span className="w-10 text-right text-[13px] font-semibold tabular-nums text-[#486851]">
                          {chap.percent}%
                        </span>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}