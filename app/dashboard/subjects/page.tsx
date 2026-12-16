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

function CheckIcon() {
  return (
    <svg viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="h-3 w-3 shrink-0" aria-hidden="true">
      <path d="m2.5 7.2 3 3 6-6.2" />
    </svg>
  );
}

function ChevronIcon({ expanded }: { expanded: boolean }) {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`h-4 w-4 shrink-0 transition-transform duration-150 ${
        expanded ? "rotate-90" : ""
      }`}
      aria-hidden="true"
    >
      <path d="m6 3.5 4.5 4.5L6 12.5" />
    </svg>
  );
}

function makeUuid(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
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

export default function SubjectsPage() {
  const router = useRouter();
  const pathname = usePathname();
  const mainScrollRef = useRef<HTMLElement | null>(null);

  const [email, setEmail] = useState<string | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const [storageKey, setStorageKey] = useState<string | null>(null);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [dbError, setDbError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const [newSubjectName, setNewSubjectName] = useState("");
  const [expandedSubjects, setExpandedSubjects] = useState<Record<string, boolean>>({});
  const [chapterDrafts, setChapterDrafts] = useState<Record<string, string>>({});
  const [topicDrafts, setTopicDrafts] = useState<Record<string, string>>({});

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
        setExpandedSubjects((prev) => {
          const next = { ...prev };
          for (const s of cached) {
            if (next[s.id] === undefined) next[s.id] = true;
          }
          return next;
        });
      }
      if (!uid) return;

      try {
        const remote = await fetchSubjectsFromDb(uid, key);
        if (isCancelled?.()) return;
        setSubjects(remote);
        saveUserSyllabus(key, remote);
        setExpandedSubjects((prev) => {
          const next = { ...prev };
          for (const s of remote) {
            if (next[s.id] === undefined) next[s.id] = true;
          }
          return next;
        });
      } catch (err) {
        if (!isCancelled?.()) {
          setDbError(err instanceof Error ? err.message : "Failed to load subjects.");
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
      void hydrateFromRemote(user.id, key, () => cancelled);
    });

    return () => {
      cancelled = true;
    };
  }, [router, hydrateFromRemote]);

  const persistLocal = useCallback(
    (next: Subject[]) => {
      setSubjects(next);
      if (storageKey) {
        saveUserSyllabus(storageKey, next);
      }
    },
    [storageKey]
  );

  const handleAddSubject = async (e: React.FormEvent) => {
    e.preventDefault();
    const name = newSubjectName.trim();
    if (!name) return;

    const id = makeUuid();
    const created: Subject = { id, name, chapters: [] };
    const next = [...subjects, created];
    persistLocal(next);
    setExpandedSubjects((prev) => ({ ...prev, [id]: true }));
    setNewSubjectName("");
    setDbError(null);

    if (!userId) return;
    setIsSaving(true);
    try {
      const supabase = createClient();
      const { error } = await supabase
        .from("subjects")
        .insert({ id, user_id: userId, name });
      if (error) setDbError(error.message);
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteSubject = async (subjectId: string) => {
    const next = subjects.filter((s) => s.id !== subjectId);
    persistLocal(next);
    setDbError(null);

    if (!userId) return;
    setIsSaving(true);
    try {
      const supabase = createClient();
      const { error } = await supabase
        .from("subjects")
        .delete()
        .eq("id", subjectId)
        .eq("user_id", userId);
      if (error) setDbError(error.message);
    } finally {
      setIsSaving(false);
    }
  };

  const handleAddChapter = async (e: React.FormEvent, subjectId: string) => {
    e.preventDefault();
    const title = (chapterDrafts[subjectId] ?? "").trim();
    if (!title) return;

    const targetSubject = subjects.find((s) => s.id === subjectId);
    const position = targetSubject ? targetSubject.chapters.length : 0;
    const chapterId = makeUuid();
    const newChapter: Chapter = { id: chapterId, title, topics: [] };

    const next = subjects.map((s) =>
      s.id === subjectId ? { ...s, chapters: [...s.chapters, newChapter] } : s
    );
    persistLocal(next);
    setChapterDrafts((prev) => ({ ...prev, [subjectId]: "" }));
    setDbError(null);

    if (!userId) return;
    setIsSaving(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.from("chapters").insert({
        id: chapterId,
        user_id: userId,
        subject_id: subjectId,
        title,
        position,
      });
      if (error) setDbError(error.message);
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteChapter = async (subjectId: string, chapterId: string) => {
    const next = subjects.map((s) =>
      s.id === subjectId
        ? { ...s, chapters: s.chapters.filter((c) => c.id !== chapterId) }
        : s
    );
    persistLocal(next);
    setDbError(null);

    if (!userId) return;
    setIsSaving(true);
    try {
      const supabase = createClient();
      const { error } = await supabase
        .from("chapters")
        .delete()
        .eq("id", chapterId)
        .eq("user_id", userId);
      if (error) setDbError(error.message);
    } finally {
      setIsSaving(false);
    }
  };

  const handleAddTopic = async (
    e: React.FormEvent,
    subjectId: string,
    chapterId: string
  ) => {
    e.preventDefault();
    const title = (topicDrafts[chapterId] ?? "").trim();
    if (!title) return;

    const topicId = makeUuid();
    const updatedAt = new Date().toISOString();
    const newTopic: Topic = {
      id: topicId,
      title,
      completed: false,
      updatedAt,
    };

    const next = subjects.map((s) =>
      s.id === subjectId
        ? {
            ...s,
            chapters: s.chapters.map((c) =>
              c.id === chapterId ? { ...c, topics: [...c.topics, newTopic] } : c
            ),
          }
        : s
    );
    persistLocal(next);
    setTopicDrafts((prev) => ({ ...prev, [chapterId]: "" }));
    setDbError(null);

    if (!userId) return;
    setIsSaving(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.from("topics").insert({
        id: topicId,
        user_id: userId,
        chapter_id: chapterId,
        title,
        completed: false,
        updated_at: updatedAt,
      });
      if (error) setDbError(error.message);
    } finally {
      setIsSaving(false);
    }
  };

  const handleToggleTopic = async (
    subjectId: string,
    chapterId: string,
    topicId: string
  ) => {
    const updatedAt = new Date().toISOString();
    let nextCompleted = false;

    const next = subjects.map((s) =>
      s.id === subjectId
        ? {
            ...s,
            chapters: s.chapters.map((c) =>
              c.id === chapterId
                ? {
                    ...c,
                    topics: c.topics.map((t) => {
                      if (t.id !== topicId) return t;
                      nextCompleted = !t.completed;
                      return { ...t, completed: nextCompleted, updatedAt };
                    }),
                  }
                : c
            ),
          }
        : s
    );
    persistLocal(next);
    setDbError(null);

    if (!userId) return;
    setIsSaving(true);
    try {
      const supabase = createClient();
      const { error } = await supabase
        .from("topics")
        .update({ completed: nextCompleted, updated_at: updatedAt })
        .eq("id", topicId)
        .eq("user_id", userId);
      if (error) setDbError(error.message);
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteTopic = async (
    subjectId: string,
    chapterId: string,
    topicId: string
  ) => {
    const next = subjects.map((s) =>
      s.id === subjectId
        ? {
            ...s,
            chapters: s.chapters.map((c) =>
              c.id === chapterId
                ? { ...c, topics: c.topics.filter((t) => t.id !== topicId) }
                : c
            ),
          }
        : s
    );
    persistLocal(next);
    setDbError(null);

    if (!userId) return;
    setIsSaving(true);
    try {
      const supabase = createClient();
      const { error } = await supabase
        .from("topics")
        .delete()
        .eq("id", topicId)
        .eq("user_id", userId);
      if (error) setDbError(error.message);
    } finally {
      setIsSaving(false);
    }
  };

  const summary = useMemo(() => calculateSyllabusSummary(subjects), [subjects]);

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

      {/* Main Scrollable Content (bounded on both mobile and desktop) */}
      <main
        ref={mainScrollRef}
        className="min-w-0 flex-1 h-[calc(100dvh-3.5rem)] overflow-y-auto overscroll-y-contain scroll-smooth touch-pan-y px-4 py-6 sm:px-6 sm:py-8 lg:px-10 lg:py-10 md:h-screen"
      >
        <div className="mx-auto max-w-6xl space-y-6 pb-12">
          {/* Page Header */}
          <div className="flex flex-col justify-between gap-4 border-b border-[#E6E3DB] pb-5 sm:flex-row sm:items-end">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#E6E3DB] bg-[#F7F5EF] text-[#486851]">
                <NavIcon name="subjects" />
              </div>
              <div>
                <h1 className="text-[22px] font-semibold tracking-[-0.02em] text-[#111815] sm:text-[24px]">
                  Subjects
                </h1>
                <p className="text-[13px] tabular-nums text-[#525754]">
                  {summary.subjectsCount} subjects · {summary.chaptersCount} chapters ·{" "}
                  {summary.completedTopics}/{summary.totalTopics} topics ({summary.completionPercent}%)
                </p>
              </div>
            </div>

            {isSaving && (
              <span className="text-[12.5px] font-medium text-[#486851]">Saving changes…</span>
            )}
          </div>

          {dbError && (
            <div
              role="alert"
              className="rounded-xl border border-[#E2B4AE] bg-[#FDF3F2] px-4 py-3 text-[13px] text-[#A83227]"
            >
              {dbError}
            </div>
          )}

          {/* Add New Subject Form */}
          <form
            onSubmit={handleAddSubject}
            className="flex flex-col gap-3 rounded-xl border border-[#E6E3DB] bg-[#F7F5EF] p-4 sm:flex-row sm:items-center sm:p-5"
          >
            <input
              type="text"
              value={newSubjectName}
              onChange={(e) => setNewSubjectName(e.target.value)}
              placeholder="New subject name (e.g. Mathematics, Physics, Chemistry)"
              aria-label="New subject name"
              className="min-w-0 flex-1 rounded-lg border border-[#E6E3DB] bg-[#FAF9F6] px-3.5 py-2.5 text-[14px] text-[#111815] placeholder:text-[#8A8983] focus:border-[#486851] focus:outline-none"
            />
            <button
              type="submit"
              className="inline-flex shrink-0 items-center justify-center rounded-lg bg-[#486851] px-4 py-2.5 text-[13.5px] font-medium text-[#FAF9F6] transition-colors hover:bg-[#3B5642]"
            >
              Add Subject
            </button>
          </form>

          {/* Subjects List */}
          {subjects.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#DCD8CE] bg-[#F7F5EF] px-6 py-12 text-center">
              <p className="text-[15px] font-medium text-[#111815]">No subjects created yet</p>
              <p className="mt-1 text-[13px] text-[#6E6D68]">
                Add your first subject above, then organize its chapters and topics.
              </p>
            </div>
          ) : (
            <div className="space-y-5">
              {subjects.map((subject) => {
                const isExpanded = expandedSubjects[subject.id] ?? true;
                let subjTotal = 0;
                let subjCovered = 0;
                for (const c of subject.chapters) {
                  subjTotal += c.topics.length;
                  subjCovered += c.topics.filter((t) => t.completed).length;
                }
                const subjPct =
                  subjTotal === 0 ? 0 : Math.round((subjCovered / subjTotal) * 100);

                return (
                  <section
                    key={subject.id}
                    className="rounded-xl border border-[#E6E3DB] bg-[#F7F5EF] p-4 sm:p-6"
                  >
                    {/* Subject Header */}
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E6E3DB] pb-3.5">
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedSubjects((prev) => ({
                            ...prev,
                            [subject.id]: !isExpanded,
                          }))
                        }
                        className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                      >
                        <ChevronIcon expanded={isExpanded} />
                        <div className="min-w-0">
                          <h2 className="truncate text-[16px] font-semibold text-[#111815] sm:text-[17px]">
                            {subject.name}
                          </h2>
                          <p className="text-[12px] tabular-nums text-[#6E6D68]">
                            {subject.chapters.length} chapters · {subjCovered}/{subjTotal} topics ({subjPct}%)
                          </p>
                        </div>
                      </button>

                      <div className="flex items-center gap-2">
                        <span className="rounded-md bg-[#EBF1EC] px-2.5 py-1 text-[12px] font-semibold tabular-nums text-[#486851]">
                          {subjPct}%
                        </span>
                        <button
                          type="button"
                          onClick={() => void handleDeleteSubject(subject.id)}
                          aria-label={`Delete subject ${subject.name}`}
                          className="rounded-md p-1.5 text-[#6E6D68] transition-colors hover:bg-[#FDF2F1] hover:text-[#C43E32]"
                        >
                          <TrashIcon />
                        </button>
                      </div>
                    </div>

                    {isExpanded && (
                      <div className="mt-4 space-y-4">
                        {/* Add Chapter Form */}
                        <form
                          onSubmit={(e) => void handleAddChapter(e, subject.id)}
                          className="flex flex-col gap-2 sm:flex-row"
                        >
                          <input
                            type="text"
                            value={chapterDrafts[subject.id] ?? ""}
                            onChange={(e) =>
                              setChapterDrafts((prev) => ({
                                ...prev,
                                [subject.id]: e.target.value,
                              }))
                            }
                            placeholder={`Add chapter to ${subject.name}…`}
                            aria-label={`Add chapter to ${subject.name}`}
                            className="min-w-0 flex-1 rounded-lg border border-[#E6E3DB] bg-[#FAF9F6] px-3 py-2 text-[13.5px] text-[#111815] placeholder:text-[#8A8983] focus:border-[#486851] focus:outline-none"
                          />
                          <button
                            type="submit"
                            className="shrink-0 rounded-lg border border-[#486851] bg-[#FAF9F6] px-3.5 py-2 text-[13px] font-medium text-[#486851] transition-colors hover:bg-[#EBF1EC]"
                          >
                            Add Chapter
                          </button>
                        </form>

                        {/* Chapters List */}
                        {subject.chapters.length === 0 ? (
                          <p className="rounded-lg border border-dashed border-[#DCD8CE] bg-[#FAF9F6] px-4 py-5 text-center text-[12.5px] text-[#6E6D68]">
                            No chapters in {subject.name} yet.
                          </p>
                        ) : (
                          <div className="space-y-3">
                            {subject.chapters.map((chapter) => {
                              const chTotal = chapter.topics.length;
                              const chCovered = chapter.topics.filter((t) => t.completed).length;
                              const chPct =
                                chTotal === 0 ? 0 : Math.round((chCovered / chTotal) * 100);

                              return (
                                <div
                                  key={chapter.id}
                                  className="rounded-lg border border-[#E6E3DB] bg-[#FAF9F6] p-3.5 sm:p-4"
                                >
                                  {/* Chapter Title Row */}
                                  <div className="flex items-center justify-between gap-2 border-b border-[#EFECE4] pb-2.5">
                                    <div className="min-w-0">
                                      <h3 className="truncate text-[14.5px] font-semibold text-[#111815]">
                                        {chapter.title}
                                      </h3>
                                      <p className="text-[11.5px] tabular-nums text-[#6E6D68]">
                                        {chCovered}/{chTotal} topics covered ({chPct}%)
                                      </p>
                                    </div>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        void handleDeleteChapter(subject.id, chapter.id)
                                      }
                                      aria-label={`Delete chapter ${chapter.title}`}
                                      className="rounded-md p-1.5 text-[#6E6D68] transition-colors hover:bg-[#FDF2F1] hover:text-[#C43E32]"
                                    >
                                      <TrashIcon />
                                    </button>
                                  </div>

                                  {/* Topics Checklist */}
                                  {chapter.topics.length > 0 && (
                                    <ul className="mt-2.5 divide-y divide-[#EFECE4]">
                                      {chapter.topics.map((topic) => (
                                        <li
                                          key={topic.id}
                                          className="flex items-center justify-between gap-2 py-2"
                                        >
                                          <button
                                            type="button"
                                            onClick={() =>
                                              void handleToggleTopic(
                                                subject.id,
                                                chapter.id,
                                                topic.id
                                              )
                                            }
                                            className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                                          >
                                            <span
                                              className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-[4px] border transition-colors ${
                                                topic.completed
                                                  ? "border-[#486851] bg-[#486851] text-[#FAF9F6]"
                                                  : "border-[#C8C4B8] bg-[#FFFFFF]"
                                              }`}
                                            >
                                              {topic.completed && <CheckIcon />}
                                            </span>
                                            <span
                                              className={`text-[13.5px] ${
                                                topic.completed
                                                  ? "text-[#6E6D68] line-through"
                                                  : "text-[#1A1A1A]"
                                              }`}
                                            >
                                              {topic.title}
                                            </span>
                                          </button>
                                          <button
                                            type="button"
                                            onClick={() =>
                                              void handleDeleteTopic(
                                                subject.id,
                                                chapter.id,
                                                topic.id
                                              )
                                            }
                                            aria-label={`Delete topic ${topic.title}`}
                                            className="rounded-md p-1 text-[#8A8983] transition-colors hover:bg-[#FDF2F1] hover:text-[#C43E32]"
                                          >
                                            <TrashIcon />
                                          </button>
                                        </li>
                                      ))}
                                    </ul>
                                  )}

                                  {/* Add Topic Form */}
                                  <form
                                    onSubmit={(e) =>
                                      void handleAddTopic(e, subject.id, chapter.id)
                                    }
                                    className="mt-3 flex gap-2"
                                  >
                                    <input
                                      type="text"
                                      value={topicDrafts[chapter.id] ?? ""}
                                      onChange={(e) =>
                                        setTopicDrafts((prev) => ({
                                          ...prev,
                                          [chapter.id]: e.target.value,
                                        }))
                                      }
                                      placeholder="Add topic…"
                                      aria-label={`Add topic to ${chapter.title}`}
                                      className="min-w-0 flex-1 rounded-md border border-[#E6E3DB] bg-[#FFFFFF] px-3 py-1.5 text-[13px] text-[#111815] placeholder:text-[#8A8983] focus:border-[#486851] focus:outline-none"
                                    />
                                    <button
                                      type="submit"
                                      className="shrink-0 rounded-md bg-[#486851] px-3 py-1.5 text-[12.5px] font-medium text-[#FAF9F6] transition-colors hover:bg-[#3B5642]"
                                    >
                                      Add
                                    </button>
                                  </form>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    )}
                  </section>
                );
              })}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}