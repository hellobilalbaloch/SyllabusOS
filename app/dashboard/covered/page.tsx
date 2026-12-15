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

type CoveredTopicRow = {
  id: string;
  subjectId: string;
  subjectName: string;
  chapterId: string;
  chapterTitle: string;
  title: string;
  updatedAt?: string;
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

function CheckBadgeIcon() {
  return (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-3.5 w-3.5 shrink-0 text-[#486851]" aria-hidden="true">
      <path d="m3 8.5 3.2 3.2L13 4.8" />
    </svg>
  );
}

async function fetchCoveredSubjects(uid: string, fallbackKey: string): Promise<Subject[]> {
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

  const [email, setEmail] = useState<string | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const [storageKey, setStorageKey] = useState<string | null>(null);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [mobileOpen, setMobileOpen] = useState(false);

  const [selectedSubjectId, setSelectedSubjectId] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [dbError, setDbError] = useState<string | null>(null);
  const [isUpdating, setIsUpdating] = useState(false);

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

  const syncCovered = useCallback(
    async (uid: string | null, key: string, isCancelled?: () => boolean) => {
      const cached = loadUserSyllabus(key);
      if (!isCancelled?.()) {
        setSubjects(cached);
        setDbError(null);
      }
      if (!uid) return;

      try {
        const remote = await fetchCoveredSubjects(uid, key);
        if (isCancelled?.()) return;
        setSubjects(remote);
        saveUserSyllabus(key, remote);
      } catch (err) {
        if (!isCancelled?.()) {
          setDbError(err instanceof Error ? err.message : "Failed to load covered topics.");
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
      void syncCovered(user.id, key, () => cancelled);
    });

    return () => {
      cancelled = true;
    };
  }, [router, syncCovered]);

  const handleMarkUncovered = async (
    subjectId: string,
    chapterId: string,
    topicId: string
  ) => {
    const updatedAt = new Date().toISOString();
    const next = subjects.map((s) => {
      if (s.id !== subjectId) return s;
      return {
        ...s,
        chapters: s.chapters.map((c) => {
          if (c.id !== chapterId) return c;
          return {
            ...c,
            topics: c.topics.map((t) =>
              t.id === topicId ? { ...t, completed: false, updatedAt } : t
            ),
          };
        }),
      };
    });

    setSubjects(next);
    if (storageKey) {
      saveUserSyllabus(storageKey, next);
    }
    if (!userId) return;

    setIsUpdating(true);
    setDbError(null);
    try {
      const supabase = createClient();
      const { error } = await supabase
        .from("topics")
        .update({ completed: false, updated_at: updatedAt })
        .eq("id", topicId)
        .eq("user_id", userId);
      if (error) throw new Error(error.message);
    } catch (err) {
      setDbError(err instanceof Error ? err.message : "Failed to update topic status.");
    } finally {
      setIsUpdating(false);
    }
  };

  const summary = useMemo(() => calculateSyllabusSummary(subjects), [subjects]);

  const coveredTopics = useMemo<CoveredTopicRow[]>(() => {
    const rows: CoveredTopicRow[] = [];
    for (const subj of subjects) {
      for (const chap of subj.chapters) {
        for (const top of chap.topics) {
          if (top.completed) {
            rows.push({
              id: top.id,
              subjectId: subj.id,
              subjectName: subj.name,
              chapterId: chap.id,
              chapterTitle: chap.title,
              title: top.title,
              updatedAt: top.updatedAt,
            });
          }
        }
      }
    }
    return rows;
  }, [subjects]);

  const filteredTopics = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return coveredTopics.filter((row) => {
      if (selectedSubjectId !== "all" && row.subjectId !== selectedSubjectId) {
        return false;
      }
      if (!q) return true;
      return (
        row.title.toLowerCase().includes(q) ||
        row.chapterTitle.toLowerCase().includes(q) ||
        row.subjectName.toLowerCase().includes(q)
      );
    });
  }, [coveredTopics, selectedSubjectId, searchQuery]);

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
                <NavIcon name="covered" />
              </div>
              <div>
                <h1 className="text-[22px] font-semibold tracking-[-0.02em] text-[#111815] sm:text-[24px]">
                  Covered
                </h1>
                <p className="text-[13px] tabular-nums text-[#525754]">
                  {summary.completedTopics} of {summary.totalTopics} topics completed (
                  {summary.completionPercent}%)
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {isUpdating && (
                <span className="text-[12px] font-medium text-[#486851]">Saving...</span>
              )}
              <select
                value={selectedSubjectId}
                onChange={(e) => setSelectedSubjectId(e.target.value)}
                aria-label="Filter covered topics by subject"
                className="rounded-md border border-[#DCD8CE] bg-[#F7F5EF] px-3 py-2 text-[13px] font-medium text-[#111815] focus:border-[#486851] focus:outline-none"
              >
                <option value="all">All subjects ({coveredTopics.length})</option>
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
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

          {/* Filter & Covered List */}
          <section className="rounded-xl border border-[#E6E3DB] bg-[#F7F5EF] p-5 sm:p-6">
            <div className="flex flex-col justify-between gap-3 border-b border-[#E6E3DB] pb-4 sm:flex-row sm:items-center">
              <h2 className="text-[15px] font-semibold text-[#111815]">
                Completed Topics ({filteredTopics.length})
              </h2>

              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search covered topics or chapters..."
                aria-label="Search covered topics or chapters"
                className="w-full rounded-md border border-[#DCD8CE] bg-[#FAF9F6] px-3.5 py-1.5 text-[13px] text-[#111815] placeholder:text-[#8E8C84] focus:border-[#486851] focus:outline-none sm:w-72"
              />
            </div>

            {filteredTopics.length === 0 ? (
              <div className="mt-4 rounded-lg border border-dashed border-[#DCD8CE] bg-[#FAF9F6] px-5 py-8 text-center">
                <p className="text-[13.5px] font-medium text-[#111815]">
                  {coveredTopics.length === 0
                    ? "No topics marked as covered yet"
                    : "No covered topics match your current filter"}
                </p>
                <p className="mt-1 text-[12.5px] text-[#6E6D68]">
                  Mark topics complete inside{" "}
                  <Link href="/dashboard/subjects" className="font-medium text-[#486851] underline underline-offset-4">
                    Subjects
                  </Link>
                  .
                </p>
              </div>
            ) : (
              <ul className="mt-4 divide-y divide-[#E6E3DB] rounded-lg border border-[#E6E3DB] bg-[#FAF9F6]">
                {filteredTopics.map((item) => (
                  <li
                    key={item.id}
                    className="flex flex-col justify-between gap-2.5 px-4 py-3.5 sm:flex-row sm:items-center"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <CheckBadgeIcon />
                      <div className="min-w-0">
                        <p className="truncate text-[14px] font-medium text-[#111815]">
                          {item.title}
                        </p>
                        <p className="truncate text-[12px] text-[#6E6D68]">
                          {item.subjectName} · {item.chapterTitle}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        handleMarkUncovered(item.subjectId, item.chapterId, item.id)
                      }
                      className="inline-flex shrink-0 items-center justify-center rounded-md border border-[#DCD8CE] bg-[#F7F5EF] px-3 py-1.5 text-[12px] font-medium text-[#1A1A1A] transition-colors duration-150 hover:bg-[#ECE8DE]"
                    >
                      Mark uncovered
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}