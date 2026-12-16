"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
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

type CoveredTopicEntry = {
  subjectId: string;
  subjectName: string;
  chapterId: string;
  chapterTitle: string;
  topic: Topic;
};

const NAV_ITEMS: NavItem[] = [
  { label: "Overview", href: "/dashboard/overview", icon: "overview" },
  { label: "Subjects", href: "/dashboard/subjects", icon: "subjects" },
  { label: "Covered", href: "/dashboard/covered", icon: "covered" },
  { label: "Statistics", href: "/dashboard/statistics", icon: "statistics" },
];

function NavIcon({
  name,
  className = "h-4 w-4 shrink-0",
}: {
  name: NavItem["icon"];
  className?: string;
}) {
  switch (name) {
    case "overview":
      return (
        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
          <circle cx="10" cy="10" r="7" />
          <path d="M10 6.5v3.8l2.4 1.7" />
        </svg>
      );
    case "subjects":
      return (
        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
          <path d="M4.5 4A1.5 1.5 0 0 1 6 2.5h9.5v15H6A1.5 1.5 0 0 1 4.5 16V4Z" />
          <path d="M4.5 14.5H15.5" />
          <path d="M7.5 6.5h5" />
        </svg>
      );
    case "covered":
      return (
        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
          <path d="M17 10a7 7 0 1 1-2.05-4.95" />
          <path d="m7.5 10 2 2 4.5-4.5" />
        </svg>
      );
    case "statistics":
      return (
        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
          <path d="M4 16V10" />
          <path d="M10 16V4" />
          <path d="M16 16v-8" />
        </svg>
      );
  }
}

function BrandMarkIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4 shrink-0 text-[#FAF9F6]" aria-hidden="true">
      <path d="M4 5.5 10 3l6 2.5v9L10 17l-6-2.5v-9Z" />
      <path d="M10 3v14M4 5.5l6 2.5 6-2.5" />
    </svg>
  );
}

function UserBadgeIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className="h-3.5 w-3.5 shrink-0 text-[#7A7870]" aria-hidden="true">
      <circle cx="10" cy="6.8" r="2.8" />
      <path d="M4.8 16.2a5.5 5.5 0 0 1 10.4 0" />
    </svg>
  );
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
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4 shrink-0" aria-hidden="true">
      <path d="M12.5 3.5H6.5A1.5 1.5 0 0 0 5 5v10a1.5 1.5 0 0 0 1.5 1.5h6" />
      <path d="M10.5 10H17" />
      <path d="M14.5 7.5 17 10l-2.5 2.5" />
    </svg>
  );
}

function SearchIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4 shrink-0 text-[#8D8B83]" aria-hidden="true">
      <circle cx="9" cy="9" r="5.5" />
      <path d="m13.2 13.2 3.3 3.3" />
    </svg>
  );
}

function ClearIcon() {
  return (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" className="h-3.5 w-3.5 shrink-0" aria-hidden="true">
      <path d="M4.5 4.5l7 7M11.5 4.5l-7 7" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="h-3 w-3 shrink-0" aria-hidden="true">
      <path d="m2.5 7.2 3 3 6-6.2" />
    </svg>
  );
}

function ArrowRightIcon() {
  return (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className="h-3.5 w-3.5 shrink-0" aria-hidden="true">
      <path d="M3.5 8h9M9 4.5 12.5 8 9 11.5" />
    </svg>
  );
}

function SyncSpinnerIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" className="h-3.5 w-3.5 shrink-0 animate-spin text-[#3E5C46]" aria-hidden="true">
      <path d="M10 3a7 7 0 1 1-6.3 4" />
    </svg>
  );
}

async function fetchSubjectsFromDb(uid: string, fallbackKey: string): Promise<Subject[]> {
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

export default function CoveredPage() {
  const router = useRouter();
  const pathname = usePathname();
  const mainScrollRef = useRef<HTMLElement | null>(null);

  const [email, setEmail] = useState<string | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const [storageKey, setStorageKey] = useState<string | null>(null);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [mobileOpen, setMobileOpen] = useState(false);

  const [subjectFilter, setSubjectFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [isSaving, setIsSaving] = useState(false);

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

  const hydrateFromRemote = useCallback(
    async (uid: string | null, key: string, isCancelled?: () => boolean) => {
      const cached = loadUserSyllabus(key);
      if (!isCancelled?.()) {
        setSubjects(cached);
      }
      if (!uid) return;

      try {
        const remote = await fetchSubjectsFromDb(uid, key);
        if (isCancelled?.()) return;
        setSubjects(remote);
        saveUserSyllabus(key, remote);
      } catch {
        // Keep local cache on network error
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
      void hydrateFromRemote(user.id, key, () => cancelled);
    });

    return () => {
      cancelled = true;
    };
  }, [router, hydrateFromRemote]);

  const handleToggleUncover = async (
    subjectId: string,
    chapterId: string,
    topicId: string
  ) => {
    const updatedAt = new Date().toISOString();
    let nextCompleted = false;

    const next = subjects.map((s) => {
      if (s.id !== subjectId) return s;
      return {
        ...s,
        chapters: s.chapters.map((c) => {
          if (c.id !== chapterId) return c;
          return {
            ...c,
            topics: c.topics.map((t) => {
              if (t.id !== topicId) return t;
              nextCompleted = !t.completed;
              return { ...t, completed: nextCompleted, updatedAt };
            }),
          };
        }),
      };
    });

    setSubjects(next);
    if (storageKey) {
      saveUserSyllabus(storageKey, next);
    }

    if (!userId) return;
    setIsSaving(true);
    try {
      const supabase = createClient();
      await supabase
        .from("topics")
        .update({ completed: nextCompleted, updated_at: updatedAt })
        .eq("id", topicId)
        .eq("user_id", userId);
    } finally {
      setIsSaving(false);
    }
  };

  const summary = useMemo(() => calculateSyllabusSummary(subjects), [subjects]);

  const allCoveredEntries = useMemo<CoveredTopicEntry[]>(() => {
    const list: CoveredTopicEntry[] = [];
    for (const subj of subjects) {
      for (const ch of subj.chapters) {
        for (const t of ch.topics) {
          if (t.completed) {
            list.push({
              subjectId: subj.id,
              subjectName: subj.name,
              chapterId: ch.id,
              chapterTitle: ch.title,
              topic: t,
            });
          }
        }
      }
    }
    list.sort((a, b) => {
      const aTime = a.topic.updatedAt ? new Date(a.topic.updatedAt).getTime() : 0;
      const bTime = b.topic.updatedAt ? new Date(b.topic.updatedAt).getTime() : 0;
      return bTime - aTime;
    });
    return list;
  }, [subjects]);

  const filteredCovered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allCoveredEntries.filter((entry) => {
      if (subjectFilter !== "all" && entry.subjectId !== subjectFilter) return false;
      if (!q) return true;
      return (
        entry.topic.title.toLowerCase().includes(q) ||
        entry.chapterTitle.toLowerCase().includes(q) ||
        entry.subjectName.toLowerCase().includes(q)
      );
    });
  }, [allCoveredEntries, subjectFilter, searchQuery]);

  const sidebarContent = useMemo(
    () => (
      <div className="flex h-full flex-col justify-between overflow-y-auto overscroll-y-contain scroll-smooth bg-[#F1EFE9] px-4 py-6">
        <div className="min-w-0 space-y-7">
          <div className="flex items-center justify-between px-1.5">
            <Link
              href="/dashboard"
              className="flex items-center gap-2.5 truncate text-[17px] font-semibold tracking-[-0.025em] text-[#141715]"
            >
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#3E5C46]">
                <BrandMarkIcon />
              </span>
              <span className="truncate">SyllabusOS</span>
            </Link>
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label="Close navigation menu"
              className="rounded-lg p-1.5 text-[#5C615E] transition-colors duration-150 hover:bg-[#E5E1D7] hover:text-[#141715] md:hidden"
            >
              <MenuIcon open={true} />
            </button>
          </div>

          <div className="min-w-0 border-b border-[#E3DFD5] px-2 pb-5">
            <div className="flex items-center gap-1.5 text-[11px] font-medium tracking-[0.04em] text-[#7A7870]">
              <UserBadgeIcon />
              <span>Account</span>
            </div>
            <p
              title={email ?? undefined}
              className="mt-1 truncate text-[13px] font-medium text-[#141715]"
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
                  className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-[13.5px] font-medium transition-colors duration-150 ${
                    isActive
                      ? "bg-[#3E5C46] text-[#FAF9F6]"
                      : "text-[#2C2F2D] hover:bg-[#E6E2D8]"
                  }`}
                >
                  <NavIcon name={item.icon} />
                  <span className="truncate">{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="border-t border-[#E3DFD5] pt-4">
          <form action={logout}>
            <button
              type="submit"
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-[#E3C7C3] bg-[#FFFFFF] px-3 py-2 text-[13px] font-medium text-[#B5372C] transition-colors duration-150 hover:bg-[#FDF2F1]"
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
      className="min-h-screen w-full overflow-x-hidden bg-[#F8F6F1] text-[#141715] antialiased md:flex"
      style={{
        fontFamily:
          '"Plus Jakarta Sans", "Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
      }}
    >
      {/* Mobile Header */}
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-[#E6E2D8] bg-[#F8F6F1]/90 px-4 backdrop-blur-md md:hidden">
        <Link
          href="/dashboard"
          className="flex items-center gap-2 text-[16px] font-semibold tracking-[-0.02em] text-[#141715]"
        >
          <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[#3E5C46]">
            <BrandMarkIcon />
          </span>
          <span>SyllabusOS</span>
        </Link>
        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          aria-label="Open navigation menu"
          aria-expanded={mobileOpen}
          className="inline-flex items-center gap-2 rounded-lg border border-[#E0DCD2] bg-[#F1EFE9] px-3 py-1.5 text-[13px] font-medium text-[#141715] transition-colors duration-150 hover:bg-[#E6E2D8]"
        >
          <MenuIcon open={false} />
          <span>Menu</span>
        </button>
      </header>

      {/* Mobile Drawer */}
      <div
        className={`fixed inset-0 z-40 flex transition-opacity duration-200 ease-out md:hidden ${
          mobileOpen ? "pointer-events-auto opacity-100" : "pointer-events-none opacity-0"
        }`}
        role="dialog"
        aria-modal="true"
        aria-hidden={!mobileOpen}
      >
        <div
          className="fixed inset-0 bg-[#141715]/25 backdrop-blur-[1px] transition-opacity duration-200"
          onClick={() => setMobileOpen(false)}
        />
        <aside
          className={`relative z-10 h-full w-[82vw] max-w-xs border-r border-[#E3DFD5] bg-[#F1EFE9] will-change-transform transition-transform duration-200 ease-out ${
            mobileOpen ? "translate-x-0" : "-translate-x-full"
          }`}
        >
          {sidebarContent}
        </aside>
      </div>

      {/* Desktop Sidebar */}
      <aside className="hidden w-60 shrink-0 border-r border-[#E6E2D8] bg-[#F1EFE9] md:sticky md:top-0 md:block md:h-screen">
        {sidebarContent}
      </aside>

      {/* Main Content */}
      <main
        ref={mainScrollRef}
        className="min-w-0 flex-1 overflow-y-auto overscroll-y-contain scroll-smooth px-5 py-7 sm:px-8 sm:py-9 lg:px-12 lg:py-10 md:h-screen"
      >
        <div className="mx-auto max-w-5xl space-y-7 pb-8">
          {/* Header */}
          <div className="flex flex-col justify-between gap-4 border-b border-[#E6E2D8] pb-6 sm:flex-row sm:items-end">
            <div className="flex items-start gap-3.5">
              <div className="mt-0.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#E0DCD2] bg-[#FFFFFF] text-[#3E5C46]">
                <NavIcon name="covered" className="h-5 w-5" />
              </div>
              <div>
                <p className="text-[12px] font-medium text-[#3E5C46]">Completion Log</p>
                <h1 className="mt-0.5 text-[26px] font-semibold tracking-[-0.03em] text-[#141715]">
                  Covered
                </h1>
                <p className="mt-0.5 text-[13px] tabular-nums text-[#7A7870]">
                  {summary.completedTopics} of {summary.totalTopics} topics covered (
                  {summary.completionPercent}%)
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {isSaving && (
                <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#3E5C46]">
                  <SyncSpinnerIcon />
                  <span>Saving…</span>
                </span>
              )}
              <Link
                href="/dashboard/subjects"
                className="inline-flex items-center gap-2 rounded-xl bg-[#3E5C46] px-4 py-2 text-[13px] font-medium text-[#FAF9F6] transition-colors hover:bg-[#324B39]"
              >
                <span>Manage Subjects</span>
                <ArrowRightIcon />
              </Link>
            </div>
          </div>

          {/* Search & Subject Filter */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
            <div className="relative flex items-center sm:col-span-8">
              <span className="pointer-events-none absolute left-3.5">
                <SearchIcon />
              </span>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search covered topics, chapters, or subjects…"
                aria-label="Search covered topics"
                className="w-full rounded-xl border border-[#E0DCD2] bg-[#FFFFFF] py-2 pl-10 pr-9 text-[13.5px] text-[#141715] placeholder:text-[#9A9890] transition-colors focus:border-[#3E5C46] focus:outline-none"
              />
              {searchQuery.length > 0 && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  aria-label="Clear search"
                  className="absolute right-2.5 rounded-md p-1 text-[#8D8B83] transition-colors hover:bg-[#F4F2EC] hover:text-[#141715]"
                >
                  <ClearIcon />
                </button>
              )}
            </div>

            <div className="sm:col-span-4">
              <select
                value={subjectFilter}
                onChange={(e) => setSubjectFilter(e.target.value)}
                aria-label="Filter covered topics by subject"
                className="w-full rounded-xl border border-[#E0DCD2] bg-[#FFFFFF] px-3.5 py-2 text-[13.5px] font-medium text-[#141715] focus:border-[#3E5C46] focus:outline-none"
              >
                <option value="all">All subjects ({allCoveredEntries.length})</option>
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Covered Topics List */}
          <section className="overflow-hidden rounded-2xl border border-[#E6E2D8] bg-[#FFFFFF]">
            <div className="flex items-center justify-between border-b border-[#EFECE4] px-6 py-4">
              <h2 className="text-[15px] font-semibold tracking-[-0.015em] text-[#141715]">
                Completed Topics
              </h2>
              <span className="text-[12px] tabular-nums text-[#7A7870]">
                Showing {filteredCovered.length}
              </span>
            </div>

            {filteredCovered.length === 0 ? (
              <div className="px-6 py-12 text-center text-[13px] text-[#7A7870]">
                {allCoveredEntries.length === 0 ? (
                  <>
                    No topics marked covered yet. Check off topics in{" "}
                    <Link href="/dashboard/overview" className="font-medium text-[#3E5C46] underline">
                      Overview
                    </Link>{" "}
                    or{" "}
                    <Link href="/dashboard/subjects" className="font-medium text-[#3E5C46] underline">
                      Subjects
                    </Link>
                    .
                  </>
                ) : (
                  "No covered topics match your current filter."
                )}
              </div>
            ) : (
              <div className="divide-y divide-[#EFECE4]">
                {filteredCovered.map((entry) => (
                  <div
                    key={entry.topic.id}
                    className="flex items-center justify-between gap-4 px-6 py-3.5 transition-colors hover:bg-[#FCFBFA]"
                  >
                    <button
                      type="button"
                      onClick={() =>
                        void handleToggleUncover(
                          entry.subjectId,
                          entry.chapterId,
                          entry.topic.id
                        )
                      }
                      title="Click to unmark as covered"
                      className="flex min-w-0 flex-1 items-start gap-3 text-left"
                    >
                      <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-[5px] border border-[#3E5C46] bg-[#3E5C46] text-[#FAF9F6]">
                        <CheckIcon />
                      </span>
                      <div className="min-w-0">
                        <p className="text-[13.5px] font-medium text-[#141715]">
                          {entry.topic.title}
                        </p>
                        <p className="mt-0.5 truncate text-[11.5px] text-[#7A7870]">
                          {entry.subjectName} · {entry.chapterTitle}
                        </p>
                      </div>
                    </button>

                    <span className="shrink-0 rounded-full bg-[#F2F7F3] px-3 py-1 text-[11.5px] font-medium text-[#3E5C46]">
                      {entry.subjectName}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}