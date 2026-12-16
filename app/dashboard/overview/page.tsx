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

type QueuedTopicItem = {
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

function prefersReducedMotion(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return false;
  }
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

function scrollSmoothly(
  container: HTMLElement | null,
  target: HTMLElement | null,
  offset = 16,
  duration = 320
): void {
  if (typeof window === "undefined") return;
  const reduced = prefersReducedMotion();

  if (container) {
    const maxScroll = Math.max(0, container.scrollHeight - container.clientHeight);
    const goal = target
      ? Math.max(
          0,
          Math.min(
            maxScroll,
            target.getBoundingClientRect().top -
              container.getBoundingClientRect().top +
              container.scrollTop -
              offset
          )
        )
      : 0;

    if (reduced || duration <= 0) {
      container.scrollTop = goal;
      return;
    }

    const start = container.scrollTop;
    const delta = goal - start;
    if (Math.abs(delta) < 1) return;

    const startTime = performance.now();
    const step = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / duration);
      container.scrollTop = start + delta * easeOutCubic(progress);
      if (progress < 1) {
        window.requestAnimationFrame(step);
      }
    };
    window.requestAnimationFrame(step);
    return;
  }

  if (target) {
    const top = Math.max(0, window.scrollY + target.getBoundingClientRect().top - offset);
    window.scrollTo({ top, behavior: reduced ? "auto" : "smooth" });
  }
}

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

export default function OverviewPage() {
  const router = useRouter();
  const pathname = usePathname();
  const mainScrollRef = useRef<HTMLElement | null>(null);
  const subjectsBreakdownRef = useRef<HTMLElement | null>(null);

  const [email, setEmail] = useState<string | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const [storageKey, setStorageKey] = useState<string | null>(null);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [selectedSubjectFilter, setSelectedSubjectFilter] = useState<string>("all");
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
        // Fallback to local cache seamlessly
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

  const handleToggleTopicComplete = async (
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

  const remainingTopicsCount = Math.max(0, summary.totalTopics - summary.completedTopics);

  const studyQueue = useMemo<QueuedTopicItem[]>(() => {
    const items: QueuedTopicItem[] = [];
    for (const subj of subjects) {
      if (selectedSubjectFilter !== "all" && subj.id !== selectedSubjectFilter) continue;
      for (const ch of subj.chapters) {
        for (const t of ch.topics) {
          if (!t.completed) {
            items.push({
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
    return items.slice(0, 12);
  }, [subjects, selectedSubjectFilter]);

  const recentCovered = useMemo<QueuedTopicItem[]>(() => {
    const items: QueuedTopicItem[] = [];
    for (const subj of subjects) {
      for (const ch of subj.chapters) {
        for (const t of ch.topics) {
          if (t.completed) {
            items.push({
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
    items.sort((a, b) => {
      const aTime = a.topic.updatedAt ? new Date(a.topic.updatedAt).getTime() : 0;
      const bTime = b.topic.updatedAt ? new Date(b.topic.updatedAt).getTime() : 0;
      return bTime - aTime;
    });
    return items.slice(0, 6);
  }, [subjects]);

  const subjectCards = useMemo(() => {
    return subjects.map((subj) => {
      let total = 0;
      let covered = 0;
      let nextUpTitle: string | null = null;

      for (const ch of subj.chapters) {
        for (const t of ch.topics) {
          total += 1;
          if (t.completed) {
            covered += 1;
          } else if (!nextUpTitle) {
            nextUpTitle = `${ch.title} · ${t.title}`;
          }
        }
      }

      const pct = total === 0 ? 0 : Math.round((covered / total) * 100);
      return {
        id: subj.id,
        name: subj.name,
        chaptersCount: subj.chapters.length,
        total,
        covered,
        pct,
        nextUpTitle,
      };
    });
  }, [subjects]);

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
                <NavIcon name="overview" className="h-5 w-5" />
              </div>
              <div>
                <p className="text-[12px] font-medium text-[#3E5C46]">Daily Study Command</p>
                <h1 className="mt-0.5 text-[26px] font-semibold tracking-[-0.03em] text-[#141715]">
                  Overview
                </h1>
                <p className="mt-0.5 text-[13px] text-[#7A7870]">
                  {summary.completedTopics} of {summary.totalTopics} topics covered ·{" "}
                  {remainingTopicsCount} remaining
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
              <button
                type="button"
                onClick={() =>
                  scrollSmoothly(mainScrollRef.current, subjectsBreakdownRef.current, 16, 320)
                }
                className="rounded-xl border border-[#E0DCD2] bg-[#FFFFFF] px-3.5 py-2 text-[13px] font-medium text-[#2C2F2D] transition-colors hover:bg-[#F4F2EC]"
              >
                Subject progress
              </button>
              <Link
                href="/dashboard/subjects"
                className="inline-flex items-center gap-2 rounded-xl bg-[#3E5C46] px-4 py-2 text-[13px] font-medium text-[#FAF9F6] transition-colors hover:bg-[#324B39]"
              >
                <span>Open Subjects</span>
                <ArrowRightIcon />
              </Link>
            </div>
          </div>

          {/* Top Metrics Row */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-[#E6E2D8] bg-[#FFFFFF] p-5">
              <p className="text-[12px] font-medium text-[#7A7870]">Overall Completion</p>
              <p className="mt-1.5 text-[28px] font-semibold tracking-[-0.025em] tabular-nums text-[#3E5C46]">
                {summary.completionPercent}%
              </p>
              <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[#ECE8DF]">
                <div
                  className="h-full rounded-full bg-[#3E5C46] transition-all duration-300"
                  style={{ width: `${summary.completionPercent}%` }}
                />
              </div>
            </div>

            <div className="rounded-2xl border border-[#E6E2D8] bg-[#FFFFFF] p-5">
              <p className="text-[12px] font-medium text-[#7A7870]">Topics Covered</p>
              <p className="mt-1.5 text-[28px] font-semibold tracking-[-0.025em] tabular-nums text-[#141715]">
                {summary.completedTopics}
              </p>
              <p className="mt-2 text-[12px] text-[#7A7870]">of {summary.totalTopics} total topics</p>
            </div>

            <div className="rounded-2xl border border-[#E6E2D8] bg-[#FFFFFF] p-5">
              <p className="text-[12px] font-medium text-[#7A7870]">Remaining Topics</p>
              <p className="mt-1.5 text-[28px] font-semibold tracking-[-0.025em] tabular-nums text-[#141715]">
                {remainingTopicsCount}
              </p>
              <p className="mt-2 text-[12px] text-[#7A7870]">across {summary.chaptersCount} chapters</p>
            </div>

            <div className="rounded-2xl border border-[#E6E2D8] bg-[#FFFFFF] p-5">
              <p className="text-[12px] font-medium text-[#7A7870]">Active Subjects</p>
              <p className="mt-1.5 text-[28px] font-semibold tracking-[-0.025em] tabular-nums text-[#141715]">
                {summary.subjectsCount}
              </p>
              <p className="mt-2 text-[12px] text-[#7A7870]">
                <Link href="/dashboard/covered" className="font-medium text-[#3E5C46] hover:underline">
                  View covered log →
                </Link>
              </p>
            </div>
          </div>

          {/* Today's Study Queue + Recent Covered */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Next Topics to Cover */}
            <section className="space-y-4 rounded-2xl border border-[#E6E2D8] bg-[#FFFFFF] p-6 lg:col-span-7">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EFECE4] pb-4">
                <div>
                  <h2 className="text-[16px] font-semibold tracking-[-0.015em] text-[#141715]">
                    Next Up to Study
                  </h2>
                  <p className="text-[12px] text-[#7A7870]">
                    Tap any topic to mark it covered right now
                  </p>
                </div>

                {subjects.length > 1 && (
                  <select
                    value={selectedSubjectFilter}
                    onChange={(e) => setSelectedSubjectFilter(e.target.value)}
                    aria-label="Filter next topics by subject"
                    className="rounded-lg border border-[#E0DCD2] bg-[#F8F6F1] px-2.5 py-1.5 text-[12px] font-medium text-[#252826] focus:border-[#3E5C46] focus:outline-none"
                  >
                    <option value="all">All subjects</option>
                    {subjects.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              {studyQueue.length === 0 ? (
                <div className="rounded-xl border border-dashed border-[#DFDCD2] bg-[#FCFBFA] px-4 py-8 text-center text-[13px] text-[#7A7870]">
                  {subjects.length === 0 ? (
                    <>
                      No syllabus items yet.{" "}
                      <Link href="/dashboard/subjects" className="font-medium text-[#3E5C46] underline">
                        Add your first subject
                      </Link>
                      .
                    </>
                  ) : (
                    "All topics in this view are marked covered."
                  )}
                </div>
              ) : (
                <div className="max-h-96 divide-y divide-[#EFECE4] overflow-y-auto overscroll-y-contain scroll-smooth pr-1">
                  {studyQueue.map((item) => (
                    <div
                      key={item.topic.id}
                      className="flex items-start justify-between gap-3 py-3 transition-colors hover:bg-[#FCFBFA]"
                    >
                      <button
                        type="button"
                        onClick={() =>
                          void handleToggleTopicComplete(
                            item.subjectId,
                            item.chapterId,
                            item.topic.id
                          )
                        }
                        className="group flex min-w-0 flex-1 items-start gap-3 text-left"
                      >
                        <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-[5px] border border-[#C7C3B8] bg-[#FFFFFF] text-transparent transition-colors group-hover:border-[#3E5C46]">
                          <CheckIcon />
                        </span>
                        <div className="min-w-0">
                          <p className="text-[13.5px] font-medium text-[#141715] group-hover:text-[#3E5C46]">
                            {item.topic.title}
                          </p>
                          <p className="mt-0.5 truncate text-[11.5px] text-[#7A7870]">
                            {item.subjectName} · {item.chapterTitle}
                          </p>
                        </div>
                      </button>

                      <span className="shrink-0 rounded-full bg-[#F8F6F1] px-2.5 py-0.5 text-[11px] font-medium text-[#5C615E]">
                        {item.subjectName}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Recently Covered */}
            <section className="space-y-4 rounded-2xl border border-[#E6E2D8] bg-[#FFFFFF] p-6 lg:col-span-5">
              <div className="flex items-center justify-between border-b border-[#EFECE4] pb-4">
                <div>
                  <h2 className="text-[16px] font-semibold tracking-[-0.015em] text-[#141715]">
                    Recently Covered
                  </h2>
                  <p className="text-[12px] text-[#7A7870]">Latest completed topics</p>
                </div>
                <Link
                  href="/dashboard/covered"
                  className="text-[12px] font-medium text-[#3E5C46] hover:underline"
                >
                  All covered
                </Link>
              </div>

              {recentCovered.length === 0 ? (
                <div className="rounded-xl border border-dashed border-[#DFDCD2] bg-[#FCFBFA] px-4 py-8 text-center text-[13px] text-[#7A7870]">
                  No completed topics yet. Check off a topic on the left to start your log.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {recentCovered.map((item) => (
                    <div
                      key={item.topic.id}
                      className="rounded-xl border border-[#EFECE4] bg-[#FCFBFA] px-3.5 py-2.5"
                    >
                      <div className="flex items-center gap-2">
                        <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#3E5C46] text-[#FAF9F6]">
                          <CheckIcon />
                        </span>
                        <p className="truncate text-[13px] font-medium text-[#141715]">
                          {item.topic.title}
                        </p>
                      </div>
                      <p className="mt-1 pl-6 truncate text-[11.5px] text-[#7A7870]">
                        {item.subjectName} · {item.chapterTitle}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>

          {/* Subject Progress Breakdown */}
          <section
            ref={subjectsBreakdownRef}
            className="space-y-4 rounded-2xl border border-[#E6E2D8] bg-[#FFFFFF] p-6"
          >
            <div className="flex items-center justify-between border-b border-[#EFECE4] pb-4">
              <div>
                <h2 className="text-[16px] font-semibold tracking-[-0.015em] text-[#141715]">
                  Progress by Subject
                </h2>
                <p className="text-[12px] text-[#7A7870]">
                  Chapter counts, coverage %, and next pending item
                </p>
              </div>
              <Link
                href="/dashboard/statistics"
                className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-[#3E5C46] hover:underline"
              >
                <span>Full statistics</span>
                <ArrowRightIcon />
              </Link>
            </div>

            {subjectCards.length === 0 ? (
              <p className="py-6 text-center text-[13px] text-[#7A7870]">
                No subjects created yet. Go to{" "}
                <Link href="/dashboard/subjects" className="font-medium text-[#3E5C46] underline">
                  Subjects
                </Link>{" "}
                to add your syllabus.
              </p>
            ) : (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                {subjectCards.map((card) => (
                  <div
                    key={card.id}
                    className="flex flex-col justify-between rounded-xl border border-[#EFECE4] bg-[#FCFBFA] p-4"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="truncate text-[15px] font-semibold text-[#141715]">
                          {card.name}
                        </h3>
                        <span className="shrink-0 text-[13px] font-semibold tabular-nums text-[#3E5C46]">
                          {card.pct}%
                        </span>
                      </div>
                      <p className="mt-1 text-[12px] tabular-nums text-[#7A7870]">
                        {card.covered}/{card.total} topics · {card.chaptersCount}{" "}
                        {card.chaptersCount === 1 ? "chapter" : "chapters"}
                      </p>
                      <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[#E6E2D8]">
                        <div
                          className="h-full rounded-full bg-[#3E5C46] transition-all duration-300"
                          style={{ width: `${card.pct}%` }}
                        />
                      </div>
                    </div>

                    <p className="mt-3.5 truncate border-t border-[#EFECE4] pt-2.5 text-[11.5px] text-[#5C615E]">
                      {card.nextUpTitle ? `Next: ${card.nextUpTitle}` : "Subject completed"}
                    </p>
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