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
  className = "h-5 w-5 shrink-0",
}: {
  name: NavItem["icon"];
  className?: string;
}) {
  switch (name) {
    case "overview":
      return (
        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
          <circle cx="10" cy="10" r="7" />
          <path d="M10 6v4l2.5 2" />
        </svg>
      );
    case "subjects":
      return (
        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
          <path d="M4.5 4A1.5 1.5 0 0 1 6 2.5h9.5v15H6A1.5 1.5 0 0 1 4.5 16V4Z" />
          <path d="M4.5 14.5H15.5" />
          <path d="M7.5 6.5h5" />
        </svg>
      );
    case "covered":
      return (
        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
          <path d="M17 10a7 7 0 1 1-2.05-4.95" />
          <path d="m7.5 10 2 2 4.5-4.5" />
        </svg>
      );
    case "statistics":
      return (
        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
          <path d="M4 16V10" />
          <path d="M10 16V4" />
          <path d="M16 16v-8" />
        </svg>
      );
  }
}

function UserBadgeIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className="h-3.5 w-3.5 shrink-0 text-[#7A7870]" aria-hidden="true">
      <circle cx="10" cy="6.8" r="2.8" />
      <path d="M4.8 16.2a5.5 5.5 0 0 1 10.4 0" />
    </svg>
  );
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

function SearchIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5 shrink-0 text-[#8D8B83]" aria-hidden="true">
      <circle cx="9" cy="9" r="5.5" />
      <path d="m13.2 13.2 3.3 3.3" />
    </svg>
  );
}

function ClearIcon() {
  return (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" className="h-4 w-4 shrink-0" aria-hidden="true">
      <path d="M4.5 4.5l7 7M11.5 4.5l-7 7" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4 shrink-0" aria-hidden="true">
      <path d="m2.5 7.2 3 3 6-6.2" />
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

  const [subjectFilter, setSubjectFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [isSaving, setIsSaving] = useState(false);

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
      <div className="flex h-full flex-col justify-between overflow-y-auto overscroll-y-contain scroll-smooth bg-[#F7F5EF] px-4 py-6">
        <div className="min-w-0 space-y-6">
          <div className="flex items-center justify-between px-1.5">
            <Link
              href="/dashboard"
              className="truncate text-[20px] font-semibold tracking-[-0.02em] text-[#111815]"
            >
              SyllabusOS
            </Link>
          </div>

          <div className="min-w-0 rounded-2xl border border-[#E6E3DB] bg-[#FAF9F6] px-4 py-3">
            <div className="flex items-center gap-1.5 text-[12px] font-semibold uppercase tracking-[0.12em] text-[#6E6D68]">
              <UserBadgeIcon />
              <span>Logged in as</span>
            </div>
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
      {/* Mobile Safe-Area Header (no Menu button) */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-[#E6E3DB] bg-[#FAF9F6]/95 px-4 pt-[max(0.5rem,env(safe-area-inset-top))] pb-2.5 backdrop-blur md:hidden">
        <Link
          href="/dashboard"
          className="truncate text-[19px] font-semibold tracking-[-0.02em] text-[#111815]"
        >
          SyllabusOS
        </Link>
        <div className="flex items-center gap-2">
          {isSaving && (
            <span className="text-[13px] font-medium text-[#486851]">Saving…</span>
          )}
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
        </div>
      </header>

      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-[#E6E3DB] bg-[#F7F5EF] md:sticky md:top-0 md:block md:h-dvh lg:w-72">
        {sidebarContent}
      </aside>

      {/* Main Scrollable Content */}
      <main
        ref={mainScrollRef}
        className="min-w-0 flex-1 px-3.5 py-5 pb-[max(5.5rem,calc(env(safe-area-inset-bottom)+4.5rem))] sm:px-6 sm:py-8 md:pb-[max(3rem,env(safe-area-inset-bottom))] lg:px-10 lg:py-10"
      >
        <div className="mx-auto max-w-6xl space-y-5 sm:space-y-6">
          {/* Header */}
          <div className="flex flex-col justify-between gap-4 border-b border-[#E6E3DB] pb-5 sm:flex-row sm:items-end">
            <div className="flex min-w-0 items-start gap-3 sm:items-center sm:gap-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-[#E6E3DB] bg-[#F7F5EF] text-[#486851] sm:h-12 sm:w-12">
                <NavIcon name="covered" className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <h1 className="text-[28px] font-semibold leading-tight tracking-[-0.025em] text-[#111815] sm:text-[34px]">
                  Covered
                </h1>
                <p className="mt-1 text-[15px] leading-snug tabular-nums text-[#525754] sm:text-[16px]">
                  {summary.completedTopics} of {summary.totalTopics} topics covered (
                  {summary.completionPercent}%)
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              {isSaving && (
                <span className="hidden text-[15px] font-medium text-[#486851] sm:inline">
                  Saving…
                </span>
              )}
              <Link
                href="/dashboard/subjects"
                className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-[#486851] px-5 py-2.5 text-[16px] font-semibold text-[#FAF9F6] transition-colors duration-150 active:scale-[0.99] hover:bg-[#3B5642] sm:w-auto"
              >
                <NavIcon name="subjects" />
                <span>Manage Subjects</span>
              </Link>
            </div>
          </div>

          {/* Search & Subject Filter */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
            <div className="relative flex items-center sm:col-span-8">
              <span className="pointer-events-none absolute left-4">
                <SearchIcon />
              </span>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search covered topics, chapters, or subjects…"
                aria-label="Search covered topics"
                className="min-h-12 w-full rounded-xl border border-[#E6E3DB] bg-[#FFFFFF] py-2.5 pl-11 pr-11 text-[16px] text-[#111815] placeholder:text-[#9A9890] focus:border-[#486851] focus:outline-none"
              />
              {searchQuery.length > 0 && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  aria-label="Clear search"
                  className="absolute right-2 flex h-9 w-9 items-center justify-center rounded-lg text-[#8D8B83] active:bg-[#F4F2EC] hover:text-[#111815]"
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
                className="min-h-12 w-full rounded-xl border border-[#E6E3DB] bg-[#FFFFFF] px-4 py-2.5 text-[16px] font-medium text-[#111815] focus:border-[#486851] focus:outline-none"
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
          <section className="overflow-hidden rounded-2xl border border-[#E6E3DB] bg-[#F7F5EF]">
            <div className="flex items-center justify-between gap-2 border-b border-[#E6E3DB] px-4 py-4 sm:px-5">
              <h2 className="text-[18px] font-semibold text-[#111815] sm:text-[20px]">
                Completed Topics
              </h2>
              <span className="shrink-0 rounded-full bg-[#FAF9F6] px-3 py-1 text-[14px] font-medium tabular-nums text-[#6E6D68]">
                {filteredCovered.length}
              </span>
            </div>

            {filteredCovered.length === 0 ? (
              <div className="bg-[#FAF9F6] px-5 py-12 text-center text-[16px] text-[#6E6D68] sm:px-6 sm:py-14">
                {allCoveredEntries.length === 0 ? (
                  <>
                    No topics marked covered yet. Check off topics in{" "}
                    <Link
                      href="/dashboard/overview"
                      className="font-semibold text-[#486851] underline underline-offset-4"
                    >
                      Overview
                    </Link>{" "}
                    or{" "}
                    <Link
                      href="/dashboard/subjects"
                      className="font-semibold text-[#486851] underline underline-offset-4"
                    >
                      Subjects
                    </Link>
                    .
                  </>
                ) : (
                  "No covered topics match your current filter."
                )}
              </div>
            ) : (
              <div className="divide-y divide-[#E6E3DB] bg-[#FAF9F6]">
                {filteredCovered.map((entry) => (
                  <div
                    key={entry.topic.id}
                    className="flex flex-col gap-2.5 px-4 py-3.5 transition-colors active:bg-[#F7F5EF] sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:px-5"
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
                      title="Tap to unmark as covered"
                      className="flex min-h-12 min-w-0 flex-1 items-start gap-3 text-left sm:items-center"
                    >
                      <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-[#486851] bg-[#486851] text-[#FAF9F6] sm:mt-0">
                        <CheckIcon />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="break-words text-[16px] font-medium leading-snug text-[#111815] sm:text-[17px]">
                          {entry.topic.title}
                        </p>
                        <p className="mt-0.5 break-words text-[14px] text-[#6E6D68]">
                          {entry.subjectName} · {entry.chapterTitle}
                        </p>
                      </div>
                    </button>

                    <span className="self-start rounded-full bg-[#EBF1EC] px-3 py-1 text-[13px] font-semibold text-[#486851] sm:shrink-0 sm:self-center">
                      {entry.subjectName}
                    </span>
                  </div>
                ))}
              </div>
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