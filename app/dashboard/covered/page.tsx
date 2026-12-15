"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createClient } from "@/app/lib/supabase/client";
import { logout } from "@/app/actions/auth";
import {
  loadUserSyllabus,
  saveUserSyllabus,
  type Chapter,
  type Subject,
  type Topic,
} from "@/app/lib/syllabus-storage";

type NavItem = {
  label: string;
  href: string;
  icon: "dashboard" | "overview" | "subjects" | "covered" | "statistics" | "sql";
};

type CoveredItem = {
  id: string;
  title: string;
  updatedAt?: string;
  subjectId: string;
  subjectName: string;
  chapterId: string;
  chapterTitle: string;
};

type ChapterOption = {
  id: string;
  title: string;
  subjectId: string;
  subjectName: string;
  coveredCount: number;
  totalCount: number;
};

const NAV_ITEMS: NavItem[] = [
  { label: "Dashboard", href: "/dashboard", icon: "dashboard" },
  { label: "Overview", href: "/dashboard/overview", icon: "overview" },
  { label: "Subjects", href: "/dashboard/subjects", icon: "subjects" },
  { label: "Covered", href: "/dashboard/covered", icon: "covered" },
  { label: "Statistics", href: "/dashboard/statistics", icon: "statistics" },
  { label: "SQL Editor", href: "/dashboard/sql", icon: "sql" },
];

function NavIcon({ name }: { name: NavItem["icon"] }) {
  switch (name) {
    case "dashboard":
      return (
        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4 shrink-0" aria-hidden="true">
          <rect x="3" y="3" width="6" height="6" rx="1.25" />
          <rect x="11" y="3" width="6" height="4" rx="1.25" />
          <rect x="11" y="9" width="6" height="8" rx="1.25" />
          <rect x="3" y="11" width="6" height="6" rx="1.25" />
        </svg>
      );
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
    case "sql":
      return (
        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4 shrink-0" aria-hidden="true">
          <ellipse cx="10" cy="5" rx="6" ry="2.2" />
          <path d="M4 5v10c0 1.2 2.7 2.2 6 2.2s6-1 6-2.2V5" />
          <path d="M4 10c0 1.2 2.7 2.2 6 2.2s6-1 6-2.2" />
        </svg>
      );
  }
}

function MenuIcon({ open }: { open: boolean }) {
  return open ? (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" className="h-5 w-5" aria-hidden="true">
      <path d="M5 5l10 10M15 5L5 15" />
    </svg>
  ) : (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" className="h-5 w-5" aria-hidden="true">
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

function CheckIcon() {
  return (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-3 w-3" aria-hidden="true">
      <path d="m3.5 8.2 3 3 6-6.4" />
    </svg>
  );
}

async function fetchSyllabusFromSupabase(
  uid: string,
  fallbackKey: string
): Promise<Subject[]> {
  const supabase = createClient();

  const { data: subjRows, error: subjErr } = await supabase
    .from("subjects")
    .select("id, name, created_at")
    .eq("user_id", uid)
    .order("created_at", { ascending: true });

  if (subjErr) throw new Error(subjErr.message);
  if (!subjRows || subjRows.length === 0) return loadUserSyllabus(fallbackKey);

  const subjectIds = subjRows.map((s) => s.id);
  const { data: chapRows, error: chapErr } = await supabase
    .from("chapters")
    .select("id, subject_id, title, position")
    .eq("user_id", uid)
    .in("subject_id", subjectIds)
    .order("position", { ascending: true });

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
      .order("updated_at", { ascending: false });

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

  const [selectedSubject, setSelectedSubject] = useState<string>("all");
  const [selectedChapter, setSelectedChapter] = useState<string>("all");
  const [groupByChapter, setGroupByChapter] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState("");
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

  useEffect(() => {
    const supabase = createClient();

    supabase.auth.getUser().then(async ({ data: { user } }) => {
      if (!user) {
        router.replace("/login");
        return;
      }

      const userEmail = user.email ?? null;
      const key = user.id || userEmail || "guest";

      setEmail(userEmail);
      setUserId(user.id);
      setStorageKey(key);

      const cached = loadUserSyllabus(key);
      setSubjects(cached);

      try {
        const remote = await fetchSyllabusFromSupabase(user.id, key);
        setSubjects(remote);
        saveUserSyllabus(key, remote);
      } catch (err) {
        setDbError(
          err instanceof Error ? err.message : "Could not load covered topics."
        );
      }
    });
  }, [router]);

  const chapterOptions = useMemo<ChapterOption[]>(() => {
    const list: ChapterOption[] = [];
    for (const subj of subjects) {
      if (selectedSubject !== "all" && subj.id !== selectedSubject) continue;
      for (const chap of subj.chapters) {
        const totalCount = chap.topics.length;
        const coveredCount = chap.topics.filter((t) => t.completed).length;
        list.push({
          id: chap.id,
          title: chap.title,
          subjectId: subj.id,
          subjectName: subj.name,
          coveredCount,
          totalCount,
        });
      }
    }
    return list;
  }, [subjects, selectedSubject]);

  useEffect(() => {
    if (
      selectedChapter !== "all" &&
      !chapterOptions.some((c) => c.id === selectedChapter)
    ) {
      setSelectedChapter("all");
    }
  }, [chapterOptions, selectedChapter]);

  const allCovered = useMemo<CoveredItem[]>(() => {
    const items: CoveredItem[] = [];
    for (const subj of subjects) {
      for (const chap of subj.chapters) {
        for (const top of chap.topics) {
          if (top.completed) {
            items.push({
              id: top.id,
              title: top.title,
              updatedAt: top.updatedAt,
              subjectId: subj.id,
              subjectName: subj.name,
              chapterId: chap.id,
              chapterTitle: chap.title,
            });
          }
        }
      }
    }
    return items;
  }, [subjects]);

  const totalTopicsCount = useMemo(() => {
    let count = 0;
    for (const subj of subjects) {
      for (const chap of subj.chapters) {
        count += chap.topics.length;
      }
    }
    return count;
  }, [subjects]);

  const filteredCovered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allCovered.filter((item) => {
      if (selectedSubject !== "all" && item.subjectId !== selectedSubject) {
        return false;
      }
      if (selectedChapter !== "all" && item.chapterId !== selectedChapter) {
        return false;
      }
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.subjectName.toLowerCase().includes(q) ||
        item.chapterTitle.toLowerCase().includes(q)
      );
    });
  }, [allCovered, selectedSubject, selectedChapter, searchQuery]);

  const groupedByChapter = useMemo(() => {
    const map = new Map<
      string,
      {
        chapterId: string;
        chapterTitle: string;
        subjectName: string;
        items: CoveredItem[];
      }
    >();

    for (const item of filteredCovered) {
      const existing = map.get(item.chapterId);
      if (existing) {
        existing.items.push(item);
      } else {
        map.set(item.chapterId, {
          chapterId: item.chapterId,
          chapterTitle: item.chapterTitle,
          subjectName: item.subjectName,
          items: [item],
        });
      }
    }

    return Array.from(map.values());
  }, [filteredCovered]);

  const activeScopeTotals = useMemo(() => {
    if (selectedChapter !== "all") {
      const ch = chapterOptions.find((c) => c.id === selectedChapter);
      return {
        covered: ch?.coveredCount ?? 0,
        total: ch?.totalCount ?? 0,
      };
    }
    if (selectedSubject !== "all") {
      const subj = subjects.find((s) => s.id === selectedSubject);
      let total = 0;
      let covered = 0;
      for (const ch of subj?.chapters ?? []) {
        total += ch.topics.length;
        covered += ch.topics.filter((t) => t.completed).length;
      }
      return { covered, total };
    }
    return {
      covered: allCovered.length,
      total: totalTopicsCount,
    };
  }, [
    selectedChapter,
    selectedSubject,
    chapterOptions,
    subjects,
    allCovered.length,
    totalTopicsCount,
  ]);

  const handleUnmarkTopic = async (item: CoveredItem) => {
    setDbError(null);
    const nowIso = new Date().toISOString();

    setSubjects((prev) => {
      const next = prev.map((subj) => {
        if (subj.id !== item.subjectId) return subj;
        return {
          ...subj,
          chapters: subj.chapters.map((chap) => {
            if (chap.id !== item.chapterId) return chap;
            return {
              ...chap,
              topics: chap.topics.map((top) =>
                top.id === item.id
                  ? { ...top, completed: false, updatedAt: nowIso }
                  : top
              ),
            };
          }),
        };
      });
      if (storageKey) saveUserSyllabus(storageKey, next);
      return next;
    });

    if (userId) {
      try {
        const supabase = createClient();
        const { error } = await supabase
          .from("topics")
          .update({ completed: false, updated_at: nowIso })
          .eq("id", item.id)
          .eq("user_id", userId);

        if (error) throw new Error(error.message);
      } catch (err) {
        setDbError(
          err instanceof Error ? err.message : "Failed to update topic in DB."
        );
      }
    }
  };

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
      {/* Mobile Top Bar (< md) */}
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

      {/* Smooth Mobile Drawer (< md) */}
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

      {/* Desktop Sticky Sidebar (md+) */}
      <aside className="hidden w-64 shrink-0 border-r border-[#E6E3DB] bg-[#F7F5EF] md:sticky md:top-0 md:block md:h-screen lg:w-72">
        {sidebarContent}
      </aside>

      {/* Main Content */}
      <main className="min-w-0 flex-1 px-4 py-6 sm:px-6 sm:py-8 lg:px-10 lg:py-10">
        <div className="mx-auto max-w-5xl space-y-6">
          <div className="flex flex-col justify-between gap-4 border-b border-[#E6E3DB] pb-5 sm:flex-row sm:items-end">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#E6E3DB] bg-[#F7F5EF] text-[#486851]">
                <NavIcon name="covered" />
              </div>
              <div>
                <h1 className="text-[22px] font-semibold tracking-[-0.02em] text-[#111815] sm:text-[24px]">
                  Covered Topics
                </h1>
                <p className="text-[13px] tabular-nums text-[#525754]">
                  {activeScopeTotals.covered} of {activeScopeTotals.total} topics
                  covered in current filter · {allCovered.length} overall
                </p>
              </div>
            </div>

            <Link
              href="/dashboard/subjects"
              className="text-[13.5px] font-medium text-[#486851] hover:underline"
            >
              Manage in Subjects →
            </Link>
          </div>

          {dbError && (
            <div
              role="alert"
              className="rounded-xl border border-[#E2B4AE] bg-[#FDF3F2] px-4 py-3 text-[13px] text-[#A83227]"
            >
              {dbError}
            </div>
          )}

          {/* Filter, Chapter Selector & View Controls */}
          <section className="flex flex-col gap-3 rounded-xl border border-[#E6E3DB] bg-[#F7F5EF] p-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-12">
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search covered topics..."
                aria-label="Search covered topics"
                className="min-w-0 rounded-md border border-[#DCD8CE] bg-[#FAF9F6] px-3.5 py-2 text-[13.5px] text-[#111815] placeholder-[#8A8881] focus:border-[#486851] focus:outline-none lg:col-span-5"
              />

              <select
                value={selectedSubject}
                onChange={(e) => {
                  setSelectedSubject(e.target.value);
                  setSelectedChapter("all");
                }}
                aria-label="Filter by subject"
                className="rounded-md border border-[#DCD8CE] bg-[#FAF9F6] px-3 py-2 text-[13.5px] text-[#111815] focus:border-[#486851] focus:outline-none lg:col-span-3"
              >
                <option value="all">All subjects</option>
                {subjects.map((subj) => (
                  <option key={subj.id} value={subj.id}>
                    {subj.name}
                  </option>
                ))}
              </select>

              <select
                value={selectedChapter}
                onChange={(e) => setSelectedChapter(e.target.value)}
                aria-label="Filter by chapter"
                className="rounded-md border border-[#DCD8CE] bg-[#FAF9F6] px-3 py-2 text-[13.5px] text-[#111815] focus:border-[#486851] focus:outline-none lg:col-span-4"
              >
                <option value="all">
                  All chapters ({chapterOptions.length})
                </option>
                {chapterOptions.map((chap) => (
                  <option key={chap.id} value={chap.id}>
                    {selectedSubject === "all"
                      ? `${chap.subjectName} — ${chap.title} (${chap.coveredCount}/${chap.totalCount})`
                      : `${chap.title} (${chap.coveredCount}/${chap.totalCount})`}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center justify-between border-t border-[#E6E3DB] pt-2.5 text-[12.5px]">
              <span className="tabular-nums text-[#6E6D68]">
                Showing {filteredCovered.length}{" "}
                {filteredCovered.length === 1 ? "topic" : "topics"}
              </span>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setGroupByChapter(true)}
                  className={`rounded-md px-2.5 py-1 font-medium transition-colors ${
                    groupByChapter
                      ? "bg-[#486851] text-[#FAF9F6]"
                      : "border border-[#E6E3DB] bg-[#FAF9F6] text-[#525754]"
                  }`}
                >
                  By chapter
                </button>
                <button
                  type="button"
                  onClick={() => setGroupByChapter(false)}
                  className={`rounded-md px-2.5 py-1 font-medium transition-colors ${
                    !groupByChapter
                      ? "bg-[#486851] text-[#FAF9F6]"
                      : "border border-[#E6E3DB] bg-[#FAF9F6] text-[#525754]"
                  }`}
                >
                  Flat list
                </button>
              </div>
            </div>
          </section>

          {/* Covered Topics Output */}
          {filteredCovered.length === 0 ? (
            <section className="rounded-xl border border-[#E6E3DB] bg-[#F7F5EF] p-5">
              <div className="rounded-lg border border-dashed border-[#DCD8CE] bg-[#FAF9F6] px-6 py-10 text-center">
                <p className="text-[14px] font-medium text-[#111815]">
                  No covered topics match this filter
                </p>
                <p className="mt-1 text-[13px] text-[#6E6D68]">
                  Check off topics inside{" "}
                  <Link
                    href="/dashboard/subjects"
                    className="font-medium text-[#486851] underline underline-offset-4"
                  >
                    Subjects
                  </Link>{" "}
                  or clear the chapter/search filter.
                </p>
              </div>
            </section>
          ) : groupByChapter ? (
            <div className="space-y-4">
              {groupedByChapter.map((group) => {
                const chapterMeta = chapterOptions.find(
                  (c) => c.id === group.chapterId
                );

                return (
                  <section
                    key={group.chapterId}
                    className="rounded-xl border border-[#E6E3DB] bg-[#F7F5EF] p-4 sm:p-5"
                  >
                    <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#E6E3DB] pb-3">
                      <div className="min-w-0">
                        <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-[#6E6D68]">
                          {group.subjectName}
                        </p>
                        <h2 className="truncate text-[15px] font-semibold text-[#111815]">
                          {group.chapterTitle}
                        </h2>
                      </div>

                      <span className="text-[12.5px] font-semibold tabular-nums text-[#486851]">
                        {chapterMeta
                          ? `${chapterMeta.coveredCount} / ${chapterMeta.totalCount} chapter topics`
                          : `${group.items.length} covered`}
                      </span>
                    </div>

                    <ul className="mt-3 divide-y divide-[#ECE8DE] rounded-lg border border-[#E6E3DB] bg-[#FAF9F6]">
                      {group.items.map((item) => (
                        <li
                          key={item.id}
                          className="flex flex-col justify-between gap-2.5 px-4 py-3 sm:flex-row sm:items-center"
                        >
                          <div className="flex min-w-0 items-center gap-3">
                            <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded border border-[#486851] bg-[#486851] text-[#FAF9F6]">
                              <CheckIcon />
                            </span>
                            <span className="truncate text-[13.5px] font-medium text-[#111815]">
                              {item.title}
                            </span>
                          </div>

                          <button
                            type="button"
                            onClick={() => handleUnmarkTopic(item)}
                            className="self-start rounded-md border border-[#DCD8CE] bg-[#F7F5EF] px-3 py-1.5 text-[12px] font-medium text-[#525754] transition-colors duration-150 hover:border-[#486851] hover:text-[#111815] sm:self-center"
                          >
                            Mark uncovered
                          </button>
                        </li>
                      ))}
                    </ul>
                  </section>
                );
              })}
            </div>
          ) : (
            <section className="rounded-xl border border-[#E6E3DB] bg-[#F7F5EF] p-5">
              <ul className="divide-y divide-[#E6E3DB] rounded-lg border border-[#E6E3DB] bg-[#FAF9F6]">
                {filteredCovered.map((item) => (
                  <li
                    key={item.id}
                    className="flex flex-col justify-between gap-2.5 px-4 py-3.5 sm:flex-row sm:items-center"
                  >
                    <div className="flex min-w-0 items-start gap-3 sm:items-center">
                      <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border border-[#486851] bg-[#486851] text-[#FAF9F6] sm:mt-0">
                        <CheckIcon />
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-[14px] font-medium text-[#111815]">
                          {item.title}
                        </p>
                        <p className="text-[12px] text-[#6E6D68]">
                          {item.subjectName} · {item.chapterTitle}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleUnmarkTopic(item)}
                      className="self-start rounded-md border border-[#DCD8CE] bg-[#F7F5EF] px-3 py-1.5 text-[12px] font-medium text-[#525754] transition-colors duration-150 hover:border-[#486851] hover:text-[#111815] sm:self-center"
                    >
                      Mark uncovered
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </main>
    </div>
  );
}