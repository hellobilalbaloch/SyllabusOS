"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createClient } from "@/app/lib/supabase/client";
import { logout } from "@/app/actions/auth";
import { loadUserSyllabus, type Subject } from "@/app/lib/syllabus-storage";

type NavItem = {
  label: string;
  href: string;
  icon: "overview" | "subjects" | "covered" | "statistics" | "achievements";
};

export type AchievementItem = {
  id: string;
  title: string;
  category: string;
  dateLabel: string;
  notes?: string;
};

export type TestScoreItem = {
  id: string;
  title: string;
  subjectId?: string;
  subjectName: string;
  chapterId?: string;
  chapterTitle?: string;
  score: number;
  total: number;
  dateLabel: string;
};

export type AchievementsStore = {
  achievements: AchievementItem[];
  chapterTests: TestScoreItem[];
  generalTests: TestScoreItem[];
};

type ActiveTab = "all" | "achievements" | "chapter_tests" | "general_tests";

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

function TrashIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4 shrink-0" aria-hidden="true">
      <path d="M4.5 6h11M8 6V4.5h4V6m-5.5 0 .6 10.5h5.8L13.5 6" />
    </svg>
  );
}

export function createEmptyAchievementsStore(): AchievementsStore {
  return {
    achievements: [],
    chapterTests: [],
    generalTests: [],
  };
}

export function achievementsStorageKeyFor(key: string): string {
  return `syllabusos_achievements_v1_${key}`;
}

export function loadAchievementsStore(key: string): AchievementsStore {
  if (typeof window === "undefined") return createEmptyAchievementsStore();
  try {
    const raw = window.localStorage.getItem(achievementsStorageKeyFor(key));
    if (!raw) return createEmptyAchievementsStore();
    const parsed = JSON.parse(raw) as Partial<AchievementsStore>;
    return {
      achievements: Array.isArray(parsed.achievements) ? parsed.achievements : [],
      chapterTests: Array.isArray(parsed.chapterTests) ? parsed.chapterTests : [],
      generalTests: Array.isArray(parsed.generalTests) ? parsed.generalTests : [],
    };
  } catch {
    return createEmptyAchievementsStore();
  }
}

export function saveAchievementsStore(key: string, data: AchievementsStore): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(achievementsStorageKeyFor(key), JSON.stringify(data));
  } catch {
    // Ignore storage quota errors
  }
}

export function calcAverageAccuracy(items: TestScoreItem[]): number {
  if (items.length === 0) return 0;
  let earned = 0;
  let possible = 0;
  for (const item of items) {
    if (item.total > 0) {
      earned += Math.max(0, item.score);
      possible += item.total;
    }
  }
  return possible === 0 ? 0 : Math.min(100, Math.round((earned / possible) * 100));
}

function todayShortDate(): string {
  return new Date().toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  });
}

function makeId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export default function AchievementsPage() {
  const router = useRouter();
  const pathname = usePathname();

  const [email, setEmail] = useState<string | null>(null);
  const [storageKey, setStorageKey] = useState<string | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<ActiveTab>("all");

  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [store, setStore] = useState<AchievementsStore>(createEmptyAchievementsStore);

  // Achievement form state
  const [achTitle, setAchTitle] = useState("");
  const [achCategory, setAchCategory] = useState("Milestone");
  const [achNotes, setAchNotes] = useState("");

  // Chapter practice test form state (linked to Subject -> Chapter)
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>("");
  const [selectedChapterId, setSelectedChapterId] = useState<string>("");
  const [customChapterTitle, setCustomChapterTitle] = useState<string>("");
  const [chapTestTitle, setChapTestTitle] = useState("");
  const [chapTestScore, setChapTestScore] = useState("");
  const [chapTestTotal, setChapTestTotal] = useState("40");

  // General test form state
  const [genTestTitle, setGenTestTitle] = useState("");
  const [genTestScope, setGenTestScope] = useState("Full Syllabus");
  const [genTestScore, setGenTestScore] = useState("");
  const [genTestTotal, setGenTestTotal] = useState("100");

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
    let cancelled = false;
    const supabase = createClient();

    supabase.auth.getUser().then(({ data: { user } }) => {
      if (cancelled) return;
      if (!user) {
        router.replace("/login");
        return;
      }
      const key = user.id || user.email || "guest";
      const loadedSubjects = loadUserSyllabus(key);
      setEmail(user.email ?? null);
      setStorageKey(key);
      setSubjects(loadedSubjects);
      setStore(loadAchievementsStore(key));

      if (loadedSubjects.length > 0) {
        const firstSubj = loadedSubjects[0];
        setSelectedSubjectId(firstSubj.id);
        setSelectedChapterId(firstSubj.chapters[0]?.id ?? "");
      }
    });

    return () => {
      cancelled = true;
    };
  }, [router]);

  const activeSubject = useMemo(
    () => subjects.find((s) => s.id === selectedSubjectId) ?? null,
    [subjects, selectedSubjectId]
  );

  const availableChapters = useMemo(
    () => activeSubject?.chapters ?? [],
    [activeSubject]
  );

  const handleSubjectSelect = (nextSubjectId: string) => {
    setSelectedSubjectId(nextSubjectId);
    const subj = subjects.find((s) => s.id === nextSubjectId);
    setSelectedChapterId(subj?.chapters[0]?.id ?? "");
    setCustomChapterTitle("");
  };

  const updateStore = useCallback(
    (updater: (prev: AchievementsStore) => AchievementsStore) => {
      setStore((prev) => {
        const next = updater(prev);
        if (storageKey) {
          saveAchievementsStore(storageKey, next);
        }
        return next;
      });
    },
    [storageKey]
  );

  const handleAddAchievement = (e: React.FormEvent) => {
    e.preventDefault();
    const title = achTitle.trim();
    if (!title) return;

    const item: AchievementItem = {
      id: makeId(),
      title,
      category: achCategory.trim() || "Milestone",
      dateLabel: todayShortDate(),
      notes: achNotes.trim() || undefined,
    };

    updateStore((prev) => ({
      ...prev,
      achievements: [item, ...prev.achievements],
    }));

    setAchTitle("");
    setAchNotes("");
  };

  const handleAddChapterTest = (e: React.FormEvent) => {
    e.preventDefault();
    const score = Number(chapTestScore);
    const total = Number(chapTestTotal);
    if (!Number.isFinite(score) || !Number.isFinite(total) || total <= 0) return;

    const matchedChapter = availableChapters.find((c) => c.id === selectedChapterId);
    const resolvedChapterTitle =
      matchedChapter?.title ?? customChapterTitle.trim() ?? "";
    const resolvedSubjectName = activeSubject?.name ?? "General Subject";
    const resolvedTitle =
      chapTestTitle.trim() ||
      (resolvedChapterTitle ? `${resolvedChapterTitle} Test` : `${resolvedSubjectName} Practice Test`);

    const item: TestScoreItem = {
      id: makeId(),
      title: resolvedTitle,
      subjectId: activeSubject?.id,
      subjectName: resolvedSubjectName,
      chapterId: matchedChapter?.id,
      chapterTitle: resolvedChapterTitle || undefined,
      score: Math.max(0, score),
      total,
      dateLabel: todayShortDate(),
    };

    updateStore((prev) => ({
      ...prev,
      chapterTests: [item, ...prev.chapterTests],
    }));

    setChapTestTitle("");
    setChapTestScore("");
  };

  const handleAddGeneralTest = (e: React.FormEvent) => {
    e.preventDefault();
    const title = genTestTitle.trim();
    const score = Number(genTestScore);
    const total = Number(genTestTotal);
    if (!title || !Number.isFinite(score) || !Number.isFinite(total) || total <= 0) return;

    const item: TestScoreItem = {
      id: makeId(),
      title,
      subjectName: genTestScope.trim() || "General Test",
      score: Math.max(0, score),
      total,
      dateLabel: todayShortDate(),
    };

    updateStore((prev) => ({
      ...prev,
      generalTests: [item, ...prev.generalTests],
    }));

    setGenTestTitle("");
    setGenTestScore("");
  };

  const chapterTestAvg = useMemo(
    () => calcAverageAccuracy(store.chapterTests),
    [store.chapterTests]
  );

  const generalTestAvg = useMemo(
    () => calcAverageAccuracy(store.generalTests),
    [store.generalTests]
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
          {/* Header */}
          <div className="flex flex-col justify-between gap-4 border-b border-[#E6E3DB] pb-5 sm:flex-row sm:items-end">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#E6E3DB] bg-[#F7F5EF] text-[#486851]">
                <NavIcon name="achievements" />
              </div>
              <div>
                <h1 className="text-[22px] font-semibold tracking-[-0.02em] text-[#111815] sm:text-[24px]">
                  Achievements
                </h1>
                <p className="text-[13px] tabular-nums text-[#525754]">
                  {store.achievements.length} achievements · {store.chapterTests.length} chapter
                  tests · {store.generalTests.length} general tests
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 rounded-lg border border-[#E6E3DB] bg-[#F7F5EF] p-1">
              {(
                [
                  ["all", "All"],
                  ["achievements", "Achievements"],
                  ["chapter_tests", "Chapter Tests"],
                  ["general_tests", "General Tests"],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setActiveTab(key)}
                  className={`rounded-md px-3 py-1.5 text-[12.5px] font-medium transition-colors ${
                    activeTab === key
                      ? "bg-[#486851] text-[#FAF9F6]"
                      : "text-[#1A1A1A] hover:bg-[#ECE8DE]"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* Summary KPIs */}
          <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border border-[#E6E3DB] bg-[#F7F5EF] p-4">
              <p className="text-[11.5px] text-[#6E6D68]">Achievements Logged</p>
              <p className="mt-1 text-[22px] font-semibold tabular-nums text-[#111815]">
                {store.achievements.length}
              </p>
            </div>
            <div className="rounded-xl border border-[#E6E3DB] bg-[#F7F5EF] p-4">
              <p className="text-[11.5px] text-[#6E6D68]">Chapter Practice Avg</p>
              <p className="mt-1 text-[22px] font-semibold tabular-nums text-[#486851]">
                {chapterTestAvg}%
              </p>
              <p className="mt-0.5 text-[11.5px] tabular-nums text-[#6E6D68]">
                {store.chapterTests.length} tests
              </p>
            </div>
            <div className="rounded-xl border border-[#E6E3DB] bg-[#F7F5EF] p-4">
              <p className="text-[11.5px] text-[#6E6D68]">General Tests Avg</p>
              <p className="mt-1 text-[22px] font-semibold tabular-nums text-[#486851]">
                {generalTestAvg}%
              </p>
              <p className="mt-0.5 text-[11.5px] tabular-nums text-[#6E6D68]">
                {store.generalTests.length} tests
              </p>
            </div>
            <div className="rounded-xl border border-[#E6E3DB] bg-[#F7F5EF] p-4">
              <p className="text-[11.5px] text-[#6E6D68]">Total Tests Recorded</p>
              <p className="mt-1 text-[22px] font-semibold tabular-nums text-[#111815]">
                {store.chapterTests.length + store.generalTests.length}
              </p>
            </div>
          </section>

          {/* Add Forms Grid */}
          <section className="grid grid-cols-1 gap-5 lg:grid-cols-3">
            {/* Add Achievement */}
            <form
              onSubmit={handleAddAchievement}
              className="space-y-3 rounded-xl border border-[#E6E3DB] bg-[#F7F5EF] p-5"
            >
              <h2 className="text-[15px] font-semibold text-[#111815]">Add Achievement</h2>
              <input
                type="text"
                value={achTitle}
                onChange={(e) => setAchTitle(e.target.value)}
                placeholder="e.g. Completed full syllabus revision"
                className="w-full rounded-lg border border-[#E6E3DB] bg-[#FAF9F6] px-3 py-2 text-[13px] text-[#111815] focus:border-[#486851] focus:outline-none"
              />
              <input
                type="text"
                value={achCategory}
                onChange={(e) => setAchCategory(e.target.value)}
                placeholder="Category (e.g. Milestone, Exam)"
                className="w-full rounded-lg border border-[#E6E3DB] bg-[#FAF9F6] px-3 py-2 text-[13px] text-[#111815] focus:border-[#486851] focus:outline-none"
              />
              <input
                type="text"
                value={achNotes}
                onChange={(e) => setAchNotes(e.target.value)}
                placeholder="Optional note"
                className="w-full rounded-lg border border-[#E6E3DB] bg-[#FAF9F6] px-3 py-2 text-[13px] text-[#111815] focus:border-[#486851] focus:outline-none"
              />
              <button
                type="submit"
                className="w-full rounded-lg bg-[#486851] px-3.5 py-2 text-[13px] font-medium text-[#FAF9F6] transition-colors hover:bg-[#3B5642]"
              >
                Save Achievement
              </button>
            </form>

            {/* Chapter Practice Test linked to Subject & Chapter */}
            <form
              onSubmit={handleAddChapterTest}
              className="space-y-3 rounded-xl border border-[#E6E3DB] bg-[#F7F5EF] p-5"
            >
              <h2 className="text-[15px] font-semibold text-[#111815]">Chapter Practice Test</h2>

              {subjects.length > 0 ? (
                <>
                  <select
                    value={selectedSubjectId}
                    onChange={(e) => handleSubjectSelect(e.target.value)}
                    aria-label="Select subject"
                    className="w-full rounded-lg border border-[#E6E3DB] bg-[#FAF9F6] px-3 py-2 text-[13px] text-[#111815] focus:border-[#486851] focus:outline-none"
                  >
                    {subjects.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>

                  {availableChapters.length > 0 ? (
                    <select
                      value={selectedChapterId}
                      onChange={(e) => setSelectedChapterId(e.target.value)}
                      aria-label="Select chapter"
                      className="w-full rounded-lg border border-[#E6E3DB] bg-[#FAF9F6] px-3 py-2 text-[13px] text-[#111815] focus:border-[#486851] focus:outline-none"
                    >
                      {availableChapters.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.title}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      type="text"
                      value={customChapterTitle}
                      onChange={(e) => setCustomChapterTitle(e.target.value)}
                      placeholder="Chapter name (optional)"
                      className="w-full rounded-lg border border-[#E6E3DB] bg-[#FAF9F6] px-3 py-2 text-[13px] text-[#111815] focus:border-[#486851] focus:outline-none"
                    />
                  )}
                </>
              ) : (
                <input
                  type="text"
                  value={customChapterTitle}
                  onChange={(e) => setCustomChapterTitle(e.target.value)}
                  placeholder="Chapter name (or add subjects first)"
                  className="w-full rounded-lg border border-[#E6E3DB] bg-[#FAF9F6] px-3 py-2 text-[13px] text-[#111815] focus:border-[#486851] focus:outline-none"
                />
              )}

              <input
                type="text"
                value={chapTestTitle}
                onChange={(e) => setChapTestTitle(e.target.value)}
                placeholder="Test label (optional, e.g. MCQ Set #1)"
                className="w-full rounded-lg border border-[#E6E3DB] bg-[#FAF9F6] px-3 py-2 text-[13px] text-[#111815] focus:border-[#486851] focus:outline-none"
              />

              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  min={0}
                  step="any"
                  required
                  value={chapTestScore}
                  onChange={(e) => setChapTestScore(e.target.value)}
                  placeholder="Score (e.g. 36)"
                  className="w-full rounded-lg border border-[#E6E3DB] bg-[#FAF9F6] px-3 py-2 text-[13px] tabular-nums text-[#111815] focus:border-[#486851] focus:outline-none"
                />
                <input
                  type="number"
                  min={1}
                  step="any"
                  required
                  value={chapTestTotal}
                  onChange={(e) => setChapTestTotal(e.target.value)}
                  placeholder="Total (e.g. 40)"
                  className="w-full rounded-lg border border-[#E6E3DB] bg-[#FAF9F6] px-3 py-2 text-[13px] tabular-nums text-[#111815] focus:border-[#486851] focus:outline-none"
                />
              </div>

              <button
                type="submit"
                className="w-full rounded-lg bg-[#486851] px-3.5 py-2 text-[13px] font-medium text-[#FAF9F6] transition-colors hover:bg-[#3B5642]"
              >
                Log Chapter Test
              </button>
            </form>

            {/* General Test */}
            <form
              onSubmit={handleAddGeneralTest}
              className="space-y-3 rounded-xl border border-[#E6E3DB] bg-[#F7F5EF] p-5"
            >
              <h2 className="text-[15px] font-semibold text-[#111815]">General Test</h2>
              <input
                type="text"
                value={genTestTitle}
                onChange={(e) => setGenTestTitle(e.target.value)}
                placeholder="Test name (e.g. Mock Paper #1)"
                className="w-full rounded-lg border border-[#E6E3DB] bg-[#FAF9F6] px-3 py-2 text-[13px] text-[#111815] focus:border-[#486851] focus:outline-none"
              />
              <input
                type="text"
                value={genTestScope}
                onChange={(e) => setGenTestScope(e.target.value)}
                placeholder="Scope (e.g. Full Syllabus, Half Book)"
                className="w-full rounded-lg border border-[#E6E3DB] bg-[#FAF9F6] px-3 py-2 text-[13px] text-[#111815] focus:border-[#486851] focus:outline-none"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  min={0}
                  step="any"
                  required
                  value={genTestScore}
                  onChange={(e) => setGenTestScore(e.target.value)}
                  placeholder="Score (e.g. 85)"
                  className="w-full rounded-lg border border-[#E6E3DB] bg-[#FAF9F6] px-3 py-2 text-[13px] tabular-nums text-[#111815] focus:border-[#486851] focus:outline-none"
                />
                <input
                  type="number"
                  min={1}
                  step="any"
                  required
                  value={genTestTotal}
                  onChange={(e) => setGenTestTotal(e.target.value)}
                  placeholder="Total (e.g. 100)"
                  className="w-full rounded-lg border border-[#E6E3DB] bg-[#FAF9F6] px-3 py-2 text-[13px] tabular-nums text-[#111815] focus:border-[#486851] focus:outline-none"
                />
              </div>
              <button
                type="submit"
                className="w-full rounded-lg bg-[#486851] px-3.5 py-2 text-[13px] font-medium text-[#FAF9F6] transition-colors hover:bg-[#3B5642]"
              >
                Log General Test
              </button>
            </form>
          </section>

          {/* Achievements List */}
          {(activeTab === "all" || activeTab === "achievements") && (
            <section className="rounded-xl border border-[#E6E3DB] bg-[#F7F5EF] p-5 sm:p-6">
              <div className="flex items-center justify-between border-b border-[#E6E3DB] pb-3">
                <h2 className="text-[15px] font-semibold text-[#111815]">
                  Achievements ({store.achievements.length})
                </h2>
              </div>
              {store.achievements.length === 0 ? (
                <p className="mt-4 text-[13px] text-[#6E6D68]">No achievements recorded yet.</p>
              ) : (
                <ul className="mt-4 divide-y divide-[#E6E3DB] rounded-lg border border-[#E6E3DB] bg-[#FAF9F6]">
                  {store.achievements.map((item) => (
                    <li key={item.id} className="flex items-start justify-between gap-3 px-4 py-3.5">
                      <div className="min-w-0">
                        <p className="text-[14px] font-medium text-[#111815]">{item.title}</p>
                        <p className="text-[12px] text-[#6E6D68]">
                          {item.category} · {item.dateLabel}
                          {item.notes ? ` · ${item.notes}` : ""}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          updateStore((prev) => ({
                            ...prev,
                            achievements: prev.achievements.filter((a) => a.id !== item.id),
                          }))
                        }
                        aria-label={`Delete achievement ${item.title}`}
                        className="rounded-md p-1.5 text-[#6E6D68] hover:bg-[#FDF2F1] hover:text-[#C43E32]"
                      >
                        <TrashIcon />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}

          {/* Chapter Practice Tests */}
          {(activeTab === "all" || activeTab === "chapter_tests") && (
            <section className="rounded-xl border border-[#E6E3DB] bg-[#F7F5EF] p-5 sm:p-6">
              <div className="flex items-center justify-between border-b border-[#E6E3DB] pb-3">
                <h2 className="text-[15px] font-semibold text-[#111815]">
                  Chapter Practice Tests ({store.chapterTests.length})
                </h2>
                <span className="text-[12.5px] font-semibold tabular-nums text-[#486851]">
                  Avg: {chapterTestAvg}%
                </span>
              </div>
              {store.chapterTests.length === 0 ? (
                <p className="mt-4 text-[13px] text-[#6E6D68]">
                  No chapter practice tests recorded yet.
                </p>
              ) : (
                <ul className="mt-4 divide-y divide-[#E6E3DB] rounded-lg border border-[#E6E3DB] bg-[#FAF9F6]">
                  {store.chapterTests.map((t) => {
                    const pct = t.total > 0 ? Math.round((t.score / t.total) * 100) : 0;
                    return (
                      <li
                        key={t.id}
                        className="flex flex-col justify-between gap-2 px-4 py-3.5 sm:flex-row sm:items-center"
                      >
                        <div className="min-w-0">
                          <p className="text-[14px] font-medium text-[#111815]">{t.title}</p>
                          <p className="text-[12px] text-[#6E6D68]">
                            {t.subjectName}
                            {t.chapterTitle ? ` · ${t.chapterTitle}` : ""} · {t.dateLabel}
                          </p>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="text-[13px] font-semibold tabular-nums text-[#486851]">
                            {t.score}/{t.total} ({pct}%)
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              updateStore((prev) => ({
                                ...prev,
                                chapterTests: prev.chapterTests.filter((x) => x.id !== t.id),
                              }))
                            }
                            aria-label={`Delete chapter test ${t.title}`}
                            className="rounded-md p-1.5 text-[#6E6D68] hover:bg-[#FDF2F1] hover:text-[#C43E32]"
                          >
                            <TrashIcon />
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          )}

          {/* General Tests */}
          {(activeTab === "all" || activeTab === "general_tests") && (
            <section className="rounded-xl border border-[#E6E3DB] bg-[#F7F5EF] p-5 sm:p-6">
              <div className="flex items-center justify-between border-b border-[#E6E3DB] pb-3">
                <h2 className="text-[15px] font-semibold text-[#111815]">
                  General Tests ({store.generalTests.length})
                </h2>
                <span className="text-[12.5px] font-semibold tabular-nums text-[#486851]">
                  Avg: {generalTestAvg}%
                </span>
              </div>
              {store.generalTests.length === 0 ? (
                <p className="mt-4 text-[13px] text-[#6E6D68]">No general tests recorded yet.</p>
              ) : (
                <ul className="mt-4 divide-y divide-[#E6E3DB] rounded-lg border border-[#E6E3DB] bg-[#FAF9F6]">
                  {store.generalTests.map((t) => {
                    const pct = t.total > 0 ? Math.round((t.score / t.total) * 100) : 0;
                    return (
                      <li
                        key={t.id}
                        className="flex flex-col justify-between gap-2 px-4 py-3.5 sm:flex-row sm:items-center"
                      >
                        <div className="min-w-0">
                          <p className="text-[14px] font-medium text-[#111815]">{t.title}</p>
                          <p className="text-[12px] text-[#6E6D68]">
                            {t.subjectName} · {t.dateLabel}
                          </p>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="text-[13px] font-semibold tabular-nums text-[#486851]">
                            {t.score}/{t.total} ({pct}%)
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              updateStore((prev) => ({
                                ...prev,
                                generalTests: prev.generalTests.filter((x) => x.id !== t.id),
                              }))
                            }
                            aria-label={`Delete general test ${t.title}`}
                            className="rounded-md p-1.5 text-[#6E6D68] hover:bg-[#FDF2F1] hover:text-[#C43E32]"
                          >
                            <TrashIcon />
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          )}
        </div>
      </main>
    </div>
  );
}