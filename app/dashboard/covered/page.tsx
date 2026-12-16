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
  icon: "overview" | "subjects" | "covered" | "statistics" | "achievements";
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
      <div className="flex h-full flex-col justify-between overflow-y-auto overscroll-y-contain touch-pan-y bg-[#F7F5EF] px-4 py-5 sm:px-5 sm:py-6">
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
      className="min-h-dvh w-full bg-[#FAF9F6] text-[#1A1A1A] antialiased md:flex"
      style={{
        fontFamily:
          '"Plus Jakarta Sans", "Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
      }}
    >
      {/* Mobile Header */}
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

      {/* Mobile Drawer */}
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

      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-[#E6E3DB] bg-[#F7F5EF] md:sticky md:top-0 md:block md:h-screen lg:w-72">
        {sidebarContent}
      </aside>

      {/* Main Scrollable Content */}
      <main
        ref={mainScrollRef}
        className="min-w-0 flex-1 h-[calc(100dvh-3.5rem)] overflow-y-auto overscroll-y-contain scroll-smooth touch-pan-y px-4 py-5 sm:px-6 sm:py-8 lg:px-10 lg:py-10 md:h-screen"
      >
        <div className="mx-auto max-w-6xl space-y-5 pb-20 sm:space-y-6 sm:pb-12">
          {/* Header */}
          <div className="flex flex-col justify-between gap-3.5 border-b border-[#E6E3DB] pb-4 sm:flex-row sm:items-end sm:pb-5">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#E6E3DB] bg-[#F7F5EF] text-[#486851]">
                <NavIcon name="covered" />
              </div>
              <div className="min-w-0">
                <h1 className="text-[20px] font-semibold tracking-[-0.02em] text-[#111815] sm:text-[24px]">
                  Covered
                </h1>
                <p className="text-[12.5px] tabular-nums text-[#525754] sm:text-[13px]">
                  {summary.completedTopics} of {summary.totalTopics} topics covered (
                  {summary.completionPercent}%)
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {isSaving && (
                <span className="text-[12.5px] font-medium text-[#486851]">Saving…</span>
              )}
              <Link
                href="/dashboard/subjects"
                className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-[#486851] px-4 py-2 text-[13.5px] font-medium text-[#FAF9F6] transition-colors duration-150 hover:bg-[#3B5642] sm:w-auto"
              >
                <NavIcon name="subjects" />
                <span>Manage Subjects</span>
              </Link>
            </div>
          </div>

          {/* Search & Subject Filter */}
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-12 sm:gap-3">
            <div className="relative flex items-center sm:col-span-8">
              <span className="pointer-events-none absolute left-3.5">
                <SearchIcon />
              </span>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search covered topics or chapters…"
                aria-label="Search covered topics"
                className="w-full rounded-lg border border-[#E6E3DB] bg-[#FFFFFF] py-2.5 pl-10 pr-9 text-[13.5px] text-[#111815] placeholder:text-[#9A9890] focus:border-[#486851] focus:outline-none sm:py-2"
              />
              {searchQuery.length > 0 && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  aria-label="Clear search"
                  className="absolute right-2.5 rounded-md p-1 text-[#8D8B83] hover:bg-[#F4F2EC] hover:text-[#111815]"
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
                className="w-full rounded-lg border border-[#E6E3DB] bg-[#FFFFFF] px-3.5 py-2.5 text-[13.5px] font-medium text-[#111815] focus:border-[#486851] focus:outline-none sm:py-2"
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
          <section className="overflow-hidden rounded-xl border border-[#E6E3DB] bg-[#F7F5EF]">
            <div className="flex items-center justify-between border-b border-[#E6E3DB] px-4 py-3.5 sm:px-5 sm:py-4">
              <h2 className="text-[14.5px] font-semibold text-[#111815] sm:text-[15px]">
                Completed Topics
              </h2>
              <span className="text-[12px] tabular-nums text-[#6E6D68]">
                Showing {filteredCovered.length}
              </span>
            </div>

            {filteredCovered.length === 0 ? (
              <div className="bg-[#FAF9F6] px-5 py-10 text-center text-[13px] text-[#6E6D68] sm:px-6 sm:py-12">
                {allCoveredEntries.length === 0 ? (
                  <>
                    No topics marked covered yet. Check off topics in{" "}
                    <Link
                      href="/dashboard/overview"
                      className="font-medium text-[#486851] underline underline-offset-4"
                    >
                      Overview
                    </Link>{" "}
                    or{" "}
                    <Link
                      href="/dashboard/subjects"
                      className="font-medium text-[#486851] underline underline-offset-4"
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
                    className="flex flex-col items-start gap-2 px-4 py-3.5 transition-colors hover:bg-[#F7F5EF] sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:px-5"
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
                      className="flex min-w-0 flex-1 items-start gap-3 text-left"
                    >
                      <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-[4px] border border-[#486851] bg-[#486851] text-[#FAF9F6]">
                        <CheckIcon />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="break-words text-[13.5px] font-medium leading-snug text-[#111815]">
                          {entry.topic.title}
                        </p>
                        <p className="mt-1 break-words text-[12px] text-[#6E6D68]">
                          {entry.subjectName} · {entry.chapterTitle}
                        </p>
                      </div>
                    </button>

                    <span className="ml-7 inline-block shrink-0 rounded-md bg-[#EBF1EC] px-2.5 py-1 text-[11px] font-medium text-[#486851] sm:ml-0 sm:text-[11.5px]">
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
