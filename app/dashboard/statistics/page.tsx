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
  icon: "dashboard" | "overview" | "subjects" | "covered" | "statistics" ;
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

type SortMode = "percent_desc" | "remaining_desc" | "name_asc";

const NAV_ITEMS: NavItem[] = [
  { label: "Dashboard", href: "/dashboard", icon: "dashboard" },
  { label: "Overview", href: "/dashboard/overview", icon: "overview" },
  { label: "Subjects", href: "/dashboard/subjects", icon: "subjects" },
  { label: "Covered", href: "/dashboard/covered", icon: "covered" },
  { label: "Statistics", href: "/dashboard/statistics", icon: "statistics" },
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

function ChapterBadgeIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4 shrink-0 text-[#486851]" aria-hidden="true">
      <path d="M4.5 4A1.5 1.5 0 0 1 6 2.5h9.5v15H6A1.5 1.5 0 0 1 4.5 16V4Z" />
      <path d="M7.5 7h5M7.5 10.5h3.5" />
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
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4 shrink-0" aria-hidden="true">
      <path d="M12.5 3.5H6.5A1.5 1.5 0 0 0 5 5v10a1.5 1.5 0 0 0 1.5 1.5h6" />
      <path d="M10.5 10H17" />
      <path d="M14.5 7.5 17 10l-2.5 2.5" />
    </svg>
  );
}

function RefreshIcon({ spinning }: { spinning: boolean }) {
  return (
    <svg
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`h-3.5 w-3.5 shrink-0 ${spinning ? "animate-spin" : ""}`}
      aria-hidden="true"
    >
      <path d="M16.5 10a6.5 6.5 0 1 1-1.9-4.6L17 7.8" />
      <path d="M17 3.5v4.3h-4.3" />
    </svg>
  );
}

function ProgressCircle({
  percent,
  size = 112,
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

function SubjectWorkloadGraph({
  items,
  selectedId,
  onSelect,
}: {
  items: SubjectStat[];
  selectedId: string;
  onSelect: (id: string) => void;
}) {
  if (items.length === 0) {
    return (
      <p className="py-8 text-center text-[13.5px] text-[#6E6D68]">
        No subject data to plot yet.
      </p>
    );
  }

  return (
    <div className="mt-4 rounded-xl border border-[#E6E3DB] bg-[#FAF9F6] p-4 sm:p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-[12px] text-[#6E6D68]">
        <div className="flex items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 shrink-0 rounded-sm bg-[#486851]" />
            <span>Covered share</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 shrink-0 rounded-sm bg-[#DCD8CE]" />
            <span>Remaining share</span>
          </span>
        </div>
        <span>Click a column to filter chapters</span>
      </div>

      <div className="flex h-56 items-end gap-3 overflow-x-auto border-b border-[#E6E3DB] pb-3 pt-6 sm:gap-5">
        {items.map((item) => {
          const isSelected = selectedId === item.id;
          const hasTopics = item.totalTopics > 0;
          const coveredPct = hasTopics
            ? Math.round((item.coveredTopics / item.totalTopics) * 100)
            : 0;
          const remainingPct = hasTopics ? 100 - coveredPct : 0;

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelect(isSelected ? "all" : item.id)}
              title={`${item.name}: ${item.percent}% (${item.coveredTopics} covered, ${item.remainingTopics} remaining across ${item.chaptersCount} chapters)`}
              className="group flex h-full min-w-[72px] flex-1 flex-col items-center justify-end gap-1.5 focus:outline-none"
            >
              <span className="text-[12px] font-semibold tabular-nums text-[#486851]">
                {item.percent}%
              </span>
              <span className="text-[11px] tabular-nums text-[#6E6D68]">
                {item.chaptersCount} ch · {item.remainingTopics} left
              </span>

              <div className="flex h-36 w-full max-w-[46px] flex-col justify-end overflow-hidden rounded-t-md bg-[#F2EFE8]">
                {hasTopics && remainingPct > 0 && (
                  <div
                    className="w-full bg-[#DCD8CE] transition-all duration-500 ease-out"
                    style={{ height: `${remainingPct}%` }}
                  />
                )}
                {hasTopics && coveredPct > 0 && (
                  <div
                    className={`w-full transition-all duration-500 ease-out ${
                      isSelected
                        ? "bg-[#334B3A]"
                        : "bg-[#486851] group-hover:bg-[#3B5642]"
                    }`}
                    style={{ height: `${coveredPct}%` }}
                  />
                )}
              </div>

              <span
                className={`w-full truncate text-center text-[12px] font-medium ${
                  isSelected ? "text-[#486851]" : "text-[#1A1A1A]"
                }`}
              >
                {item.name}
              </span>
            </button>
          );
        })}
      </div>
    </div>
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

  const localCache = loadUserSyllabus(fallbackKey);

  if (!subjRows || subjRows.length === 0) {
    return localCache;
  }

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

  const remoteSubjects: Subject[] = subjRows.map((s) => {
    const dbChapters = chaptersBySubject.get(s.id) ?? [];
    const cachedSubject = localCache.find(
      (cs) => cs.id === s.id || cs.name.toLowerCase() === s.name.toLowerCase()
    );

    return {
      id: s.id,
      name: s.name,
      chapters:
        dbChapters.length > 0 ? dbChapters : cachedSubject?.chapters ?? [],
    };
  });

  for (const cached of localCache) {
    const existsInRemote = remoteSubjects.some(
      (rs) =>
        rs.id === cached.id ||
        rs.name.toLowerCase() === cached.name.toLowerCase()
    );
    if (!existsInRemote) {
      remoteSubjects.push(cached);
    }
  }

  return remoteSubjects;
}

export default function StatisticsPage() {
  const router = useRouter();
  const pathname = usePathname();

  const [email, setEmail] = useState<string | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const [storageKey, setStorageKey] = useState<string | null>(null);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [mobileOpen, setMobileOpen] = useState(false);

  const [selectedSubjectId, setSelectedSubjectId] = useState<string>("all");
  const [chapterSearch, setChapterSearch] = useState("");
  const [sortMode, setSortMode] = useState<SortMode>("percent_desc");
  const [dbError, setDbError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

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

  const syncLatestSyllabus = useCallback(
    async (uid: string | null, key: string) => {
      setRefreshing(true);
      setDbError(null);

      const cached = loadUserSyllabus(key);
      setSubjects(cached);

      if (!uid) {
        setRefreshing(false);
        return;
      }

      try {
        const remote = await fetchSyllabusFromSupabase(uid, key);
        setSubjects(remote);
        saveUserSyllabus(key, remote);
      } catch (err) {
        setDbError(
          err instanceof Error ? err.message : "Could not sync latest chapters."
        );
      } finally {
        setRefreshing(false);
      }
    },
    []
  );

  useEffect(() => {
    const supabase = createClient();

    supabase.auth.getUser().then(({ data: { user } }) => {
      if (!user) {
        router.replace("/login");
        return;
      }

      const userEmail = user.email ?? null;
      const key = user.id || userEmail || "guest";

      setEmail(userEmail);
      setUserId(user.id);
      setStorageKey(key);

      void syncLatestSyllabus(user.id, key);
    });
  }, [router, syncLatestSyllabus]);

  useEffect(() => {
    if (!storageKey) return;

    const handleFocusOrVisible = () => {
      if (document.visibilityState === "visible") {
        void syncLatestSyllabus(userId, storageKey);
      }
    };

    const handleStorage = (event: StorageEvent) => {
      if (!event.key || event.key.includes(storageKey)) {
        setSubjects(loadUserSyllabus(storageKey));
      }
    };

    window.addEventListener("focus", handleFocusOrVisible);
    document.addEventListener("visibilitychange", handleFocusOrVisible);
    window.addEventListener("storage", handleStorage);

    return () => {
      window.removeEventListener("focus", handleFocusOrVisible);
      document.removeEventListener("visibilitychange", handleFocusOrVisible);
      window.removeEventListener("storage", handleStorage);
    };
  }, [userId, storageKey, syncLatestSyllabus]);

  const summary = useMemo(() => calculateSyllabusSummary(subjects), [subjects]);

  const subjectStats = useMemo<SubjectStat[]>(() => {
    const base = subjects.map((subj) => {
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

    return [...base].sort((a, b) => {
      if (sortMode === "remaining_desc") {
        return (
          b.remainingTopics - a.remainingTopics || a.name.localeCompare(b.name)
        );
      }
      if (sortMode === "name_asc") {
        return a.name.localeCompare(b.name);
      }
      return b.percent - a.percent || b.coveredTopics - a.coveredTopics;
    });
  }, [subjects, sortMode]);

  const focusedSubject = useMemo(() => {
    if (selectedSubjectId === "all") return null;
    return subjectStats.find((s) => s.id === selectedSubjectId) ?? null;
  }, [subjectStats, selectedSubjectId]);

  const visibleChapters = useMemo<ChapterStat[]>(() => {
    const targetSubjects = focusedSubject ? [focusedSubject] : subjectStats;
    const allChaps = targetSubjects.flatMap((s) => s.chapters);
    const q = chapterSearch.trim().toLowerCase();

    if (!q) return allChaps;
    return allChaps.filter(
      (ch) =>
        ch.title.toLowerCase().includes(q) ||
        ch.subjectName.toLowerCase().includes(q)
    );
  }, [focusedSubject, subjectStats, chapterSearch]);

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
        <div className="mx-auto max-w-6xl space-y-6">
          {/* Header & Live Sync Controls */}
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
                  {summary.subjectsCount} subjects · {summary.chaptersCount}{" "}
                  chapters · {summary.completedTopics}/{summary.totalTopics} topics
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  if (storageKey) {
                    void syncLatestSyllabus(userId, storageKey);
                  }
                }}
                disabled={refreshing}
                className="inline-flex items-center gap-1.5 rounded-md border border-[#DCD8CE] bg-[#F7F5EF] px-3 py-2 text-[13px] font-medium text-[#111815] transition-colors duration-150 hover:bg-[#ECE8DE] disabled:opacity-60"
              >
                <RefreshIcon spinning={refreshing} />
                <span>{refreshing ? "Syncing..." : "Refresh"}</span>
              </button>

              <select
                value={sortMode}
                onChange={(e) => setSortMode(e.target.value as SortMode)}
                aria-label="Sort subjects by"
                className="rounded-md border border-[#DCD8CE] bg-[#F7F5EF] px-3 py-2 text-[13px] font-medium text-[#111815] focus:border-[#486851] focus:outline-none"
              >
                <option value="percent_desc">Sort: Highest %</option>
                <option value="remaining_desc">Sort: Most Remaining</option>
                <option value="name_asc">Sort: Name (A–Z)</option>
              </select>

              <select
                value={selectedSubjectId}
                onChange={(e) => setSelectedSubjectId(e.target.value)}
                aria-label="Filter by subject"
                className="rounded-md border border-[#DCD8CE] bg-[#F7F5EF] px-3 py-2 text-[13px] font-medium text-[#111815] focus:border-[#486851] focus:outline-none"
              >
                <option value="all">All subjects ({subjectStats.length})</option>
                {subjectStats.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.chaptersCount} ch)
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

          {/* Overall Ring + Key Metrics */}
          <section className="grid grid-cols-1 gap-5 rounded-xl border border-[#E6E3DB] bg-[#F7F5EF] p-5 sm:p-6 lg:grid-cols-12 lg:items-center">
            <div className="flex flex-col items-center justify-center gap-2 rounded-lg border border-[#E6E3DB] bg-[#FAF9F6] p-5 lg:col-span-4">
              <ProgressCircle
                percent={summary.completionPercent}
                size={128}
                strokeWidth={10}
                label={`${summary.completionPercent}%`}
                sublabel="Covered"
              />
              <p className="mt-1 text-[13px] font-medium text-[#111815]">
                Overall Syllabus Progress
              </p>
              <p className="text-[12px] tabular-nums text-[#6E6D68]">
                {summary.completedTopics} of {summary.totalTopics} topics
              </p>
            </div>

            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 lg:col-span-8 lg:grid-cols-2">
              <div className="flex items-center justify-between rounded-lg border border-[#E6E3DB] bg-[#FAF9F6] p-4">
                <div>
                  <p className="text-[11.5px] text-[#6E6D68]">Subjects</p>
                  <p className="mt-1 text-[22px] font-semibold tabular-nums text-[#111815]">
                    {summary.subjectsCount}
                  </p>
                </div>
                <NavIcon name="subjects" />
              </div>

              <div className="flex items-center justify-between rounded-lg border border-[#E6E3DB] bg-[#FAF9F6] p-4">
                <div>
                  <p className="text-[11.5px] text-[#6E6D68]">Chapters</p>
                  <p className="mt-1 text-[22px] font-semibold tabular-nums text-[#111815]">
                    {summary.chaptersCount}
                  </p>
                </div>
                <ChapterBadgeIcon />
              </div>

              <div className="flex items-center justify-between rounded-lg border border-[#E6E3DB] bg-[#FAF9F6] p-4">
                <div>
                  <p className="text-[11.5px] text-[#6E6D68]">Covered Topics</p>
                  <p className="mt-1 text-[22px] font-semibold tabular-nums text-[#486851]">
                    {summary.completedTopics}
                  </p>
                </div>
                <NavIcon name="covered" />
              </div>

              <div className="flex items-center justify-between rounded-lg border border-[#E6E3DB] bg-[#FAF9F6] p-4">
                <div>
                  <p className="text-[11.5px] text-[#6E6D68]">Remaining Topics</p>
                  <p className="mt-1 text-[22px] font-semibold tabular-nums text-[#111815]">
                    {summary.remainingTopics}
                  </p>
                </div>
                <NavIcon name="overview" />
              </div>
            </div>
          </section>

          {/* Stacked Subject Workload Graph */}
          <section className="rounded-xl border border-[#E6E3DB] bg-[#F7F5EF] p-5 sm:p-6">
            <div className="flex items-center justify-between border-b border-[#E6E3DB] pb-3.5">
              <div className="flex items-center gap-2">
                <NavIcon name="statistics" />
                <h2 className="text-[15px] font-semibold text-[#111815]">
                  Subject Workload Graph
                </h2>
              </div>
              <span className="text-[12.5px] font-medium tabular-nums text-[#486851]">
                {summary.completionPercent}% overall
              </span>
            </div>

            <SubjectWorkloadGraph
              items={subjectStats}
              selectedId={selectedSubjectId}
              onSelect={setSelectedSubjectId}
            />
          </section>

          {/* Subject Completion Circles */}
          <section className="rounded-xl border border-[#E6E3DB] bg-[#F7F5EF] p-5 sm:p-6">
            <div className="flex items-center justify-between border-b border-[#E6E3DB] pb-3.5">
              <div className="flex items-center gap-2">
                <NavIcon name="subjects" />
                <h2 className="text-[15px] font-semibold text-[#111815]">
                  Subject Completion Circles
                </h2>
              </div>
              <span className="text-[12px] text-[#6E6D68]">
                Click a card to filter chapters
              </span>
            </div>

            {subjectStats.length === 0 ? (
              <p className="py-8 text-center text-[13.5px] text-[#6E6D68]">
                No subjects recorded yet. Add subjects and chapters to see
                visual statistics.
              </p>
            ) : (
              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {subjectStats.map((subj) => {
                  const isFocused = selectedSubjectId === subj.id;
                  return (
                    <button
                      key={subj.id}
                      type="button"
                      onClick={() =>
                        setSelectedSubjectId(isFocused ? "all" : subj.id)
                      }
                      className={`flex items-center gap-4 rounded-xl border bg-[#FAF9F6] p-4 text-left transition-colors duration-150 ${
                        isFocused
                          ? "border-[#486851]"
                          : "border-[#E6E3DB] hover:border-[#486851]/60"
                      }`}
                    >
                      <ProgressCircle
                        percent={subj.percent}
                        size={76}
                        strokeWidth={7}
                        label={`${subj.percent}%`}
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[14.5px] font-semibold text-[#111815]">
                          {subj.name}
                        </p>
                        <p className="mt-0.5 text-[12px] tabular-nums text-[#6E6D68]">
                          {subj.chaptersCount}{" "}
                          {subj.chaptersCount === 1 ? "chapter" : "chapters"} ·{" "}
                          {subj.coveredTopics}/{subj.totalTopics} topics
                        </p>
                        <p className="mt-1.5 text-[11.5px] font-medium text-[#486851]">
                          {isFocused
                            ? "Filtered to this subject"
                            : "Click to filter chapters"}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </section>

          {/* Dynamic Chapter Breakdown */}
          <section className="rounded-xl border border-[#E6E3DB] bg-[#F7F5EF] p-5 sm:p-6">
            <div className="flex flex-col justify-between gap-3 border-b border-[#E6E3DB] pb-3.5 sm:flex-row sm:items-center">
              <div className="flex items-center gap-2.5">
                <ChapterBadgeIcon />
                <h2 className="text-[15px] font-semibold text-[#111815]">
                  {focusedSubject
                    ? `${focusedSubject.name} — Chapters (${visibleChapters.length})`
                    : `All Chapters (${visibleChapters.length})`}
                </h2>
                {focusedSubject && (
                  <button
                    type="button"
                    onClick={() => setSelectedSubjectId("all")}
                    className="ml-1 text-[12.5px] font-medium text-[#486851] hover:underline"
                  >
                    Show all
                  </button>
                )}
              </div>

              <input
                type="search"
                value={chapterSearch}
                onChange={(e) => setChapterSearch(e.target.value)}
                placeholder="Search chapter name..."
                aria-label="Search chapters"
                className="w-full rounded-md border border-[#DCD8CE] bg-[#FAF9F6] px-3 py-1.5 text-[13px] text-[#111815] placeholder-[#8A8881] focus:border-[#486851] focus:outline-none sm:w-56"
              />
            </div>

            {visibleChapters.length === 0 ? (
              <div className="mt-4 rounded-lg border border-dashed border-[#DCD8CE] bg-[#FAF9F6] px-5 py-7 text-center">
                <p className="text-[13.5px] font-medium text-[#111815]">
                  No chapters found for this view
                </p>
                <p className="mt-1 text-[12.5px] text-[#6E6D68]">
                  Try clearing the search filter, selecting another subject, or
                  clicking Refresh.
                </p>
              </div>
            ) : (
              <ul className="mt-4 divide-y divide-[#E6E3DB] rounded-lg border border-[#E6E3DB] bg-[#FAF9F6]">
                {visibleChapters.map((chap) => (
                  <li
                    key={chap.id}
                    className="flex flex-col justify-between gap-2.5 px-4 py-3.5 sm:flex-row sm:items-center"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <ChapterBadgeIcon />
                      <div className="min-w-0">
                        <p className="truncate text-[14px] font-medium text-[#111815]">
                          {chap.title}
                        </p>
                        <p className="text-[12px] tabular-nums text-[#6E6D68]">
                          {chap.subjectName} · {chap.coveredTopics}/
                          {chap.totalTopics} topics covered · {chap.remainingTopics}{" "}
                          left
                        </p>
                      </div>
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
                ))}
              </ul>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}