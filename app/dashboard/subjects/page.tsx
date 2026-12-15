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

function PlusIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" className="h-4 w-4 shrink-0" aria-hidden="true">
      <path d="M10 4v12M4 10h12" />
    </svg>
  );
}

function TrashIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4 shrink-0" aria-hidden="true">
      <path d="M4.5 6h11M8 6V4.5h4V6m-5.5 0 .6 10.5h5.8L13.5 6" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" className="h-3 w-3 shrink-0" aria-hidden="true">
      <path d="m2.5 7.2 3 3 6-6.2" />
    </svg>
  );
}

function ChevronIcon({ expanded }: { expanded: boolean }) {
  return (
    <svg
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`h-4 w-4 shrink-0 text-[#6E6D68] transition-transform duration-200 ${
        expanded ? "rotate-90" : ""
      }`}
      aria-hidden="true"
    >
      <path d="m7.5 5 5 5-5 5" />
    </svg>
  );
}

function createId() {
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

  const [email, setEmail] = useState<string | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const [storageKey, setStorageKey] = useState<string | null>(null);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [mobileOpen, setMobileOpen] = useState(false);

  const [newSubjectName, setNewSubjectName] = useState("");
  const [chapterInputs, setChapterInputs] = useState<Record<string, string>>({});
  const [topicInputs, setTopicInputs] = useState<Record<string, string>>({});
  const [expandedSubjects, setExpandedSubjects] = useState<Record<string, boolean>>({});
  const [expandedChapters, setExpandedChapters] = useState<Record<string, boolean>>({});
  const [searchQuery, setSearchQuery] = useState("");
  const [dbError, setDbError] = useState<string | null>(null);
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
        setDbError(null);
      }
      if (!uid) return;

      try {
        const remote = await fetchSubjectsFromDb(uid, key);
        if (isCancelled?.()) return;
        setSubjects(remote);
        saveUserSyllabus(key, remote);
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

  const commitSubjects = useCallback(
    async (next: Subject[], persistAction?: () => Promise<void>) => {
      setSubjects(next);
      if (storageKey) {
        saveUserSyllabus(storageKey, next);
      }
      if (!userId || !persistAction) return;

      setIsSaving(true);
      setDbError(null);
      try {
        await persistAction();
      } catch (err) {
        setDbError(err instanceof Error ? err.message : "Failed to save changes.");
      } finally {
        setIsSaving(false);
      }
    },
    [storageKey, userId]
  );

  const handleAddSubject = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newSubjectName.trim();
    if (!trimmed) return;

    const id = createId();
    const created: Subject = { id, name: trimmed, chapters: [] };
    const next = [...subjects, created];

    setNewSubjectName("");
    setExpandedSubjects((prev) => ({ ...prev, [id]: true }));

    await commitSubjects(next, async () => {
      const supabase = createClient();
      const { error } = await supabase.from("subjects").insert({
        id,
        user_id: userId,
        name: trimmed,
      });
      if (error) throw new Error(error.message);
    });
  };

  const handleDeleteSubject = async (subjectId: string) => {
    const next = subjects.filter((s) => s.id !== subjectId);
    await commitSubjects(next, async () => {
      const supabase = createClient();
      const { error } = await supabase
        .from("subjects")
        .delete()
        .eq("id", subjectId)
        .eq("user_id", userId);
      if (error) throw new Error(error.message);
    });
  };

  const handleAddChapter = async (e: React.FormEvent, subjectId: string) => {
    e.preventDefault();
    const title = (chapterInputs[subjectId] ?? "").trim();
    if (!title) return;

    const targetSubject = subjects.find((s) => s.id === subjectId);
    const position = targetSubject ? targetSubject.chapters.length : 0;
    const chapterId = createId();

    const next = subjects.map((s) =>
      s.id === subjectId
        ? {
            ...s,
            chapters: [...s.chapters, { id: chapterId, title, topics: [] }],
          }
        : s
    );

    setChapterInputs((prev) => ({ ...prev, [subjectId]: "" }));
    setExpandedSubjects((prev) => ({ ...prev, [subjectId]: true }));
    setExpandedChapters((prev) => ({ ...prev, [chapterId]: true }));

    await commitSubjects(next, async () => {
      const supabase = createClient();
      const { error } = await supabase.from("chapters").insert({
        id: chapterId,
        subject_id: subjectId,
        user_id: userId,
        title,
        position,
      });
      if (error) throw new Error(error.message);
    });
  };

  const handleDeleteChapter = async (subjectId: string, chapterId: string) => {
    const next = subjects.map((s) =>
      s.id === subjectId
        ? { ...s, chapters: s.chapters.filter((c) => c.id !== chapterId) }
        : s
    );

    await commitSubjects(next, async () => {
      const supabase = createClient();
      const { error } = await supabase
        .from("chapters")
        .delete()
        .eq("id", chapterId)
        .eq("user_id", userId);
      if (error) throw new Error(error.message);
    });
  };

  const handleAddTopic = async (
    e: React.FormEvent,
    subjectId: string,
    chapterId: string
  ) => {
    e.preventDefault();
    const title = (topicInputs[chapterId] ?? "").trim();
    if (!title) return;

    const topicId = createId();
    const updatedAt = new Date().toISOString();
    const newTopic: Topic = { id: topicId, title, completed: false, updatedAt };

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

    setTopicInputs((prev) => ({ ...prev, [chapterId]: "" }));
    setExpandedChapters((prev) => ({ ...prev, [chapterId]: true }));

    await commitSubjects(next, async () => {
      const supabase = createClient();
      const { error } = await supabase.from("topics").insert({
        id: topicId,
        chapter_id: chapterId,
        user_id: userId,
        title,
        completed: false,
        updated_at: updatedAt,
      });
      if (error) throw new Error(error.message);
    });
  };

  const handleToggleTopic = async (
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

    await commitSubjects(next, async () => {
      const supabase = createClient();
      const { error } = await supabase
        .from("topics")
        .update({ completed: nextCompleted, updated_at: updatedAt })
        .eq("id", topicId)
        .eq("user_id", userId);
      if (error) throw new Error(error.message);
    });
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

    await commitSubjects(next, async () => {
      const supabase = createClient();
      const { error } = await supabase
        .from("topics")
        .delete()
        .eq("id", topicId)
        .eq("user_id", userId);
      if (error) throw new Error(error.message);
    });
  };

  const summary = useMemo(() => calculateSyllabusSummary(subjects), [subjects]);

  const filteredSubjects = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return subjects;

    return subjects.filter((subj) => {
      if (subj.name.toLowerCase().includes(q)) return true;
      return subj.chapters.some(
        (ch) =>
          ch.title.toLowerCase().includes(q) ||
          ch.topics.some((t) => t.title.toLowerCase().includes(q))
      );
    });
  }, [subjects, searchQuery]);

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
                <NavIcon name="subjects" />
              </div>
              <div>
                <h1 className="text-[22px] font-semibold tracking-[-0.02em] text-[#111815] sm:text-[24px]">
                  Subjects
                </h1>
                <p className="text-[13px] tabular-nums text-[#525754]">
                  {summary.subjectsCount} subjects · {summary.chaptersCount} chapters ·{" "}
                  {summary.completedTopics}/{summary.totalTopics} topics covered
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              {isSaving && (
                <span className="text-[12px] font-medium text-[#486851]">Saving...</span>
              )}
              <Link
                href="/dashboard/statistics"
                className="inline-flex items-center justify-center gap-2 rounded-md border border-[#DCD8CE] bg-[#F7F5EF] px-3.5 py-2 text-[13px] font-medium text-[#111815] transition-colors duration-150 hover:bg-[#ECE8DE]"
              >
                <NavIcon name="statistics" />
                <span>Statistics</span>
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

          {/* Add Subject & Search */}
          <section className="grid grid-cols-1 gap-4 rounded-xl border border-[#E6E3DB] bg-[#F7F5EF] p-5 sm:grid-cols-12 sm:items-center">
            <form onSubmit={handleAddSubject} className="flex gap-2.5 sm:col-span-7">
              <input
                type="text"
                value={newSubjectName}
                onChange={(e) => setNewSubjectName(e.target.value)}
                placeholder="New subject name (e.g. Mathematics)"
                aria-label="New subject name"
                className="min-w-0 flex-1 rounded-md border border-[#DCD8CE] bg-[#FAF9F6] px-3.5 py-2 text-[13.5px] text-[#111815] placeholder:text-[#8E8C84] focus:border-[#486851] focus:outline-none"
              />
              <button
                type="submit"
                className="inline-flex shrink-0 items-center gap-1.5 rounded-md bg-[#486851] px-4 py-2 text-[13.5px] font-medium text-[#FAF9F6] transition-colors duration-150 hover:bg-[#3B5642]"
              >
                <PlusIcon />
                <span>Add Subject</span>
              </button>
            </form>

            <div className="sm:col-span-5">
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter subjects, chapters, or topics..."
                aria-label="Filter subjects, chapters, or topics"
                className="w-full rounded-md border border-[#DCD8CE] bg-[#FAF9F6] px-3.5 py-2 text-[13.5px] text-[#111815] placeholder:text-[#8E8C84] focus:border-[#486851] focus:outline-none"
              />
            </div>
          </section>

          {/* Subjects List */}
          {filteredSubjects.length === 0 ? (
            <section className="rounded-xl border border-[#E6E3DB] bg-[#F7F5EF] p-8 text-center">
              <p className="text-[14px] font-medium text-[#111815]">
                {subjects.length === 0
                  ? "No subjects in your workspace yet"
                  : "No matching subjects, chapters, or topics found"}
              </p>
              <p className="mt-1 text-[12.5px] text-[#6E6D68]">
                {subjects.length === 0
                  ? "Create your first subject above to start adding chapters and topics."
                  : "Try clearing or adjusting your search filter."}
              </p>
            </section>
          ) : (
            <div className="space-y-4">
              {filteredSubjects.map((subj) => {
                let totalTopics = 0;
                let coveredTopics = 0;
                for (const ch of subj.chapters) {
                  totalTopics += ch.topics.length;
                  coveredTopics += ch.topics.filter((t) => t.completed).length;
                }
                const pct =
                  totalTopics === 0 ? 0 : Math.round((coveredTopics / totalTopics) * 100);
                const isExpanded = expandedSubjects[subj.id] ?? true;

                return (
                  <section
                    key={subj.id}
                    className="rounded-xl border border-[#E6E3DB] bg-[#F7F5EF] p-5 sm:p-6"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E6E3DB] pb-4">
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedSubjects((prev) => ({
                            ...prev,
                            [subj.id]: !isExpanded,
                          }))
                        }
                        className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                      >
                        <ChevronIcon expanded={isExpanded} />
                        <span className="truncate text-[16px] font-semibold text-[#111815]">
                          {subj.name}
                        </span>
                        <span className="shrink-0 rounded-full border border-[#E6E3DB] bg-[#FAF9F6] px-2.5 py-0.5 text-[11.5px] font-medium tabular-nums text-[#6E6D68]">
                          {subj.chapters.length}{" "}
                          {subj.chapters.length === 1 ? "chapter" : "chapters"} · {coveredTopics}/
                          {totalTopics} topics
                        </span>
                      </button>

                      <div className="flex items-center gap-3">
                        <span className="text-[13px] font-semibold tabular-nums text-[#486851]">
                          {pct}%
                        </span>
                        <button
                          type="button"
                          onClick={() => handleDeleteSubject(subj.id)}
                          aria-label={`Delete subject ${subj.name}`}
                          className="rounded-md p-1.5 text-[#6E6D68] transition-colors duration-150 hover:bg-[#FCECEB] hover:text-[#C43E32]"
                        >
                          <TrashIcon />
                        </button>
                      </div>
                    </div>

                    {isExpanded && (
                      <div className="mt-4 space-y-4">
                        <form
                          onSubmit={(e) => handleAddChapter(e, subj.id)}
                          className="flex gap-2"
                        >
                          <input
                            type="text"
                            value={chapterInputs[subj.id] ?? ""}
                            onChange={(e) =>
                              setChapterInputs((prev) => ({
                                ...prev,
                                [subj.id]: e.target.value,
                              }))
                            }
                            placeholder={`Add chapter to ${subj.name}...`}
                            aria-label={`Add chapter to ${subj.name}`}
                            className="min-w-0 flex-1 rounded-md border border-[#DCD8CE] bg-[#FAF9F6] px-3 py-1.5 text-[13px] text-[#111815] placeholder:text-[#8E8C84] focus:border-[#486851] focus:outline-none"
                          />
                          <button
                            type="submit"
                            className="inline-flex shrink-0 items-center gap-1 rounded-md border border-[#DCD8CE] bg-[#FAF9F6] px-3 py-1.5 text-[12.5px] font-medium text-[#111815] transition-colors duration-150 hover:bg-[#ECE8DE]"
                          >
                            <PlusIcon />
                            <span>Chapter</span>
                          </button>
                        </form>

                        {subj.chapters.length === 0 ? (
                          <p className="rounded-lg border border-dashed border-[#DCD8CE] bg-[#FAF9F6] px-4 py-4 text-center text-[12.5px] text-[#6E6D68]">
                            No chapters added to {subj.name} yet.
                          </p>
                        ) : (
                          <div className="space-y-3">
                            {subj.chapters.map((chap) => {
                              const chTotal = chap.topics.length;
                              const chCovered = chap.topics.filter((t) => t.completed).length;
                              const chPct =
                                chTotal === 0 ? 0 : Math.round((chCovered / chTotal) * 100);
                              const chExpanded = expandedChapters[chap.id] ?? true;

                              return (
                                <div
                                  key={chap.id}
                                  className="rounded-lg border border-[#E6E3DB] bg-[#FAF9F6] p-4"
                                >
                                  <div className="flex items-center justify-between gap-2">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setExpandedChapters((prev) => ({
                                          ...prev,
                                          [chap.id]: !chExpanded,
                                        }))
                                      }
                                      className="flex min-w-0 flex-1 items-center gap-2 text-left"
                                    >
                                      <ChevronIcon expanded={chExpanded} />
                                      <span className="truncate text-[14px] font-medium text-[#111815]">
                                        {chap.title}
                                      </span>
                                      <span className="shrink-0 text-[12px] tabular-nums text-[#6E6D68]">
                                        ({chCovered}/{chTotal} · {chPct}%)
                                      </span>
                                    </button>

                                    <button
                                      type="button"
                                      onClick={() => handleDeleteChapter(subj.id, chap.id)}
                                      aria-label={`Delete chapter ${chap.title}`}
                                      className="rounded-md p-1 text-[#6E6D68] transition-colors duration-150 hover:bg-[#FCECEB] hover:text-[#C43E32]"
                                    >
                                      <TrashIcon />
                                    </button>
                                  </div>

                                  {chExpanded && (
                                    <div className="mt-3 space-y-2.5 pl-4">
                                      <form
                                        onSubmit={(e) => handleAddTopic(e, subj.id, chap.id)}
                                        className="flex gap-2"
                                      >
                                        <input
                                          type="text"
                                          value={topicInputs[chap.id] ?? ""}
                                          onChange={(e) =>
                                            setTopicInputs((prev) => ({
                                              ...prev,
                                              [chap.id]: e.target.value,
                                            }))
                                          }
                                          placeholder={`Add topic to ${chap.title}...`}
                                          aria-label={`Add topic to ${chap.title}`}
                                          className="min-w-0 flex-1 rounded-md border border-[#DCD8CE] bg-[#F7F5EF] px-3 py-1.5 text-[12.5px] text-[#111815] placeholder:text-[#8E8C84] focus:border-[#486851] focus:outline-none"
                                        />
                                        <button
                                          type="submit"
                                          className="inline-flex shrink-0 items-center gap-1 rounded-md bg-[#486851] px-3 py-1.5 text-[12.5px] font-medium text-[#FAF9F6] transition-colors duration-150 hover:bg-[#3B5642]"
                                        >
                                          <PlusIcon />
                                          <span>Topic</span>
                                        </button>
                                      </form>

                                      {chap.topics.length > 0 && (
                                        <ul className="divide-y divide-[#E6E3DB] rounded-md border border-[#E6E3DB] bg-[#F7F5EF]">
                                          {chap.topics.map((topic) => (
                                            <li
                                              key={topic.id}
                                              className="flex items-center justify-between gap-2 px-3 py-2"
                                            >
                                              <button
                                                type="button"
                                                onClick={() =>
                                                  handleToggleTopic(subj.id, chap.id, topic.id)
                                                }
                                                className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                                              >
                                                <span
                                                  className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors ${
                                                    topic.completed
                                                      ? "border-[#486851] bg-[#486851] text-[#FAF9F6]"
                                                      : "border-[#B8B4A9] bg-[#FAF9F6] text-transparent"
                                                  }`}
                                                >
                                                  <CheckIcon />
                                                </span>
                                                <span
                                                  className={`truncate text-[13px] ${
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
                                                  handleDeleteTopic(subj.id, chap.id, topic.id)
                                                }
                                                aria-label={`Delete topic ${topic.title}`}
                                                className="rounded-md p-1 text-[#6E6D68] transition-colors duration-150 hover:bg-[#FCECEB] hover:text-[#C43E32]"
                                              >
                                                <TrashIcon />
                                              </button>
                                            </li>
                                          ))}
                                        </ul>
                                      )}
                                    </div>
                                  )}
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