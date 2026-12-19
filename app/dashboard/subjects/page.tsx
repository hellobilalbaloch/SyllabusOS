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
        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5 shrink-0" aria-hidden="true">
          <circle cx="10" cy="10" r="7" />
          <path d="M10 6v4l2.5 2" />
        </svg>
      );
    case "subjects":
      return (
        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5 shrink-0" aria-hidden="true">
          <path d="M4.5 4A1.5 1.5 0 0 1 6 2.5h9.5v15H6A1.5 1.5 0 0 1 4.5 16V4Z" />
          <path d="M4.5 14.5H15.5" />
          <path d="M7.5 6.5h5" />
        </svg>
      );
    case "covered":
      return (
        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5 shrink-0" aria-hidden="true">
          <path d="M17 10a7 7 0 1 1-2.05-4.95" />
          <path d="m7.5 10 2 2 4.5-4.5" />
        </svg>
      );
    case "statistics":
      return (
        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5 shrink-0" aria-hidden="true">
          <path d="M4 16V10" />
          <path d="M10 16V4" />
          <path d="M16 16v-8" />
        </svg>
      );
  }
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

function CheckIcon() {
  return (
    <svg viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4 shrink-0" aria-hidden="true">
      <path d="m2.5 7.2 3 3 6-6.2" />
    </svg>
  );
}

function makeId() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `id-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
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
  const [activeSubjectId, setActiveSubjectId] = useState<string | null>(null);

  const [newSubjectName, setNewSubjectName] = useState("");
  const [chapterInputs, setChapterInputs] = useState<Record<string, string>>({});
  const [topicInputs, setTopicInputs] = useState<Record<string, string>>({});

  const [isSaving, setIsSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const hydrateFromRemote = useCallback(
    async (uid: string | null, key: string, isCancelled?: () => boolean) => {
      const cached = loadUserSyllabus(key);
      if (!isCancelled?.()) {
        setSubjects(cached);
        setActiveSubjectId((prev) => prev ?? cached[0]?.id ?? null);
      }
      if (!uid) return;

      try {
        const remote = await fetchSubjectsFromDb(uid, key);
        if (isCancelled?.()) return;
        setSubjects(remote);
        saveUserSyllabus(key, remote);
        setActiveSubjectId((prev) => prev ?? remote[0]?.id ?? null);
      } catch (err) {
        if (!isCancelled?.()) {
          setErrorMsg(err instanceof Error ? err.message : "Failed to load subjects.");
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
    const trimmed = newSubjectName.trim();
    if (!trimmed) return;

    setErrorMsg(null);
    const newSubj: Subject = {
      id: makeId(),
      name: trimmed,
      chapters: [],
    };
    const next = [...subjects, newSubj];
    persistLocal(next);
    setActiveSubjectId(newSubj.id);
    setNewSubjectName("");

    if (!userId) return;
    setIsSaving(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.from("subjects").insert({
        id: newSubj.id,
        user_id: userId,
        name: newSubj.name,
        created_at: new Date().toISOString(),
      });
      if (error) setErrorMsg(error.message);
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteSubject = async (subjectId: string) => {
    setErrorMsg(null);
    const next = subjects.filter((s) => s.id !== subjectId);
    persistLocal(next);
    if (activeSubjectId === subjectId) {
      setActiveSubjectId(next[0]?.id ?? null);
    }

    if (!userId) return;
    setIsSaving(true);
    try {
      const supabase = createClient();
      const { error } = await supabase
        .from("subjects")
        .delete()
        .eq("id", subjectId)
        .eq("user_id", userId);
      if (error) setErrorMsg(error.message);
    } finally {
      setIsSaving(false);
    }
  };

  const handleAddChapter = async (e: React.FormEvent, subjectId: string) => {
    e.preventDefault();
    const title = (chapterInputs[subjectId] ?? "").trim();
    if (!title) return;

    setErrorMsg(null);
    const targetSubject = subjects.find((s) => s.id === subjectId);
    const position = targetSubject ? targetSubject.chapters.length : 0;

    const newChapter: Chapter = {
      id: makeId(),
      title,
      topics: [],
    };

    const next = subjects.map((s) =>
      s.id === subjectId ? { ...s, chapters: [...s.chapters, newChapter] } : s
    );
    persistLocal(next);
    setChapterInputs((prev) => ({ ...prev, [subjectId]: "" }));

    if (!userId) return;
    setIsSaving(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.from("chapters").insert({
        id: newChapter.id,
        user_id: userId,
        subject_id: subjectId,
        title: newChapter.title,
        position,
        created_at: new Date().toISOString(),
      });
      if (error) setErrorMsg(error.message);
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteChapter = async (subjectId: string, chapterId: string) => {
    setErrorMsg(null);
    const next = subjects.map((s) =>
      s.id === subjectId
        ? { ...s, chapters: s.chapters.filter((c) => c.id !== chapterId) }
        : s
    );
    persistLocal(next);

    if (!userId) return;
    setIsSaving(true);
    try {
      const supabase = createClient();
      const { error } = await supabase
        .from("chapters")
        .delete()
        .eq("id", chapterId)
        .eq("user_id", userId);
      if (error) setErrorMsg(error.message);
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
    const title = (topicInputs[chapterId] ?? "").trim();
    if (!title) return;

    setErrorMsg(null);
    const now = new Date().toISOString();
    const newTopic: Topic = {
      id: makeId(),
      title,
      completed: false,
      updatedAt: now,
    };

    const next = subjects.map((s) => {
      if (s.id !== subjectId) return s;
      return {
        ...s,
        chapters: s.chapters.map((c) =>
          c.id === chapterId ? { ...c, topics: [...c.topics, newTopic] } : c
        ),
      };
    });
    persistLocal(next);
    setTopicInputs((prev) => ({ ...prev, [chapterId]: "" }));

    if (!userId) return;
    setIsSaving(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.from("topics").insert({
        id: newTopic.id,
        user_id: userId,
        chapter_id: chapterId,
        title: newTopic.title,
        completed: false,
        updated_at: now,
      });
      if (error) setErrorMsg(error.message);
    } finally {
      setIsSaving(false);
    }
  };

  const handleToggleTopic = async (
    subjectId: string,
    chapterId: string,
    topicId: string
  ) => {
    setErrorMsg(null);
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
    persistLocal(next);

    if (!userId) return;
    setIsSaving(true);
    try {
      const supabase = createClient();
      const { error } = await supabase
        .from("topics")
        .update({ completed: nextCompleted, updated_at: updatedAt })
        .eq("id", topicId)
        .eq("user_id", userId);
      if (error) setErrorMsg(error.message);
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteTopic = async (
    subjectId: string,
    chapterId: string,
    topicId: string
  ) => {
    setErrorMsg(null);
    const next = subjects.map((s) => {
      if (s.id !== subjectId) return s;
      return {
        ...s,
        chapters: s.chapters.map((c) =>
          c.id === chapterId
            ? { ...c, topics: c.topics.filter((t) => t.id !== topicId) }
            : c
        ),
      };
    });
    persistLocal(next);

    if (!userId) return;
    setIsSaving(true);
    try {
      const supabase = createClient();
      const { error } = await supabase
        .from("topics")
        .delete()
        .eq("id", topicId)
        .eq("user_id", userId);
      if (error) setErrorMsg(error.message);
    } finally {
      setIsSaving(false);
    }
  };

  const summary = useMemo(() => calculateSyllabusSummary(subjects), [subjects]);

  const activeSubject = useMemo(
    () => subjects.find((s) => s.id === activeSubjectId) ?? subjects[0] ?? null,
    [subjects, activeSubjectId]
  );

  const sidebarContent = useMemo(
    () => (
      <div className="flex h-full flex-col justify-between overflow-y-auto overscroll-contain touch-pan-y bg-[#F7F5EF] px-4 py-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-[max(1.25rem,env(safe-area-inset-top))] sm:px-5 sm:py-6">
        <div className="min-w-0 space-y-5">
          <div className="flex items-center justify-between px-1">
            <Link
              href="/dashboard"
              className="truncate text-[20px] font-semibold tracking-[-0.02em] text-[#111815]"
            >
              SyllabusOS
            </Link>
          </div>

          <div className="min-w-0 rounded-2xl border border-[#E6E3DB] bg-[#FAF9F6] px-4 py-3">
            <p className="text-[12px] font-semibold uppercase tracking-[0.12em] text-[#6E6D68]">
              Logged in as
            </p>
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

      {/* Main Content */}
      <main className="min-w-0 flex-1 px-3.5 py-5 pb-[max(5.5rem,calc(env(safe-area-inset-bottom)+4.5rem))] sm:px-6 sm:py-8 md:pb-[max(3rem,env(safe-area-inset-bottom))] lg:px-10 lg:py-10">
        <div className="mx-auto max-w-6xl space-y-5 sm:space-y-6">
          {/* Header */}
          <div className="flex flex-col justify-between gap-4 border-b border-[#E6E3DB] pb-5 sm:flex-row sm:items-end">
            <div className="flex min-w-0 items-start gap-3 sm:items-center sm:gap-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-[#E6E3DB] bg-[#F7F5EF] text-[#486851] sm:h-12 sm:w-12">
                <NavIcon name="subjects" />
              </div>
              <div className="min-w-0">
                <h1 className="text-[28px] font-semibold leading-tight tracking-[-0.025em] text-[#111815] sm:text-[34px]">
                  Subjects
                </h1>
                <p className="mt-1 text-[15px] leading-snug tabular-nums text-[#525754] sm:text-[16px]">
                  {summary.subjectsCount} subjects · {summary.chaptersCount} chapters ·{" "}
                  {summary.completedTopics}/{summary.totalTopics} topics
                </p>
              </div>
            </div>

            {isSaving && (
              <span className="hidden text-[15px] font-medium text-[#486851] sm:inline">
                Saving…
              </span>
            )}
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="rounded-2xl border border-[#E2B4AE] bg-[#FDF3F2] px-4 py-3.5 text-[15px] text-[#A83227]"
            >
              {errorMsg}
            </div>
          )}

          {/* Add Subject Form */}
          <form
            onSubmit={(e) => void handleAddSubject(e)}
            className="flex flex-col gap-3 rounded-2xl border border-[#E6E3DB] bg-[#F7F5EF] p-4 sm:flex-row sm:items-center sm:p-5"
          >
            <input
              type="text"
              value={newSubjectName}
              onChange={(e) => setNewSubjectName(e.target.value)}
              placeholder="New subject name (e.g., Mathematics, Physics)…"
              aria-label="New subject name"
              className="min-h-12 flex-1 rounded-xl border border-[#E6E3DB] bg-[#FFFFFF] px-4 py-2.5 text-[16px] text-[#111815] placeholder:text-[#9A9890] focus:border-[#486851] focus:outline-none"
            />
            <button
              type="submit"
              className="inline-flex min-h-12 items-center justify-center rounded-full bg-[#486851] px-6 py-2.5 text-[16px] font-semibold text-[#FAF9F6] transition-colors active:scale-[0.99] hover:bg-[#3B5642]"
            >
              Add Subject
            </button>
          </form>

          {/* Subject Selector Pills */}
          {subjects.length > 0 && (
            <div className="-mx-3.5 flex items-center gap-2 overflow-x-auto px-3.5 pb-1 touch-pan-x sm:mx-0 sm:flex-wrap sm:px-0">
              {subjects.map((subj) => {
                const isSelected = activeSubject?.id === subj.id;
                return (
                  <button
                    key={subj.id}
                    type="button"
                    onClick={() => setActiveSubjectId(subj.id)}
                    className={`min-h-10 shrink-0 rounded-full px-4 py-1.5 text-[14px] font-semibold transition-colors ${
                      isSelected
                        ? "bg-[#486851] text-[#FAF9F6]"
                        : "border border-[#E6E3DB] bg-[#F7F5EF] text-[#1A1A1A] active:bg-[#ECE8DE]"
                    }`}
                  >
                    {subj.name} ({subj.chapters.length})
                  </button>
                );
              })}
            </div>
          )}

          {/* Active Subject Editor */}
          {!activeSubject ? (
            <div className="rounded-2xl border border-dashed border-[#DCD8CE] bg-[#FAF9F6] px-5 py-12 text-center">
              <p className="text-[18px] font-semibold text-[#111815]">
                No subjects yet
              </p>
              <p className="mt-1.5 text-[15px] text-[#6E6D68]">
                Add your first subject above to start organizing chapters and topics.
              </p>
            </div>
          ) : (
            <section className="space-y-4 rounded-2xl border border-[#E6E3DB] bg-[#F7F5EF] p-4 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E6E3DB] pb-4">
                <div className="min-w-0">
                  <h2 className="break-words text-[22px] font-semibold text-[#111815]">
                    {activeSubject.name}
                  </h2>
                  <p className="text-[14px] text-[#6E6D68]">
                    {activeSubject.chapters.length} chapters
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => void handleDeleteSubject(activeSubject.id)}
                  className="inline-flex min-h-10 items-center justify-center rounded-full border border-[#E2B4AE] bg-[#FDF3F2] px-4 py-1.5 text-[14px] font-semibold text-[#A83227] transition-colors active:bg-[#F7DFDC]"
                >
                  Delete Subject
                </button>
              </div>

              {/* Add Chapter Form */}
              <form
                onSubmit={(e) => void handleAddChapter(e, activeSubject.id)}
                className="flex flex-col gap-2.5 sm:flex-row"
              >
                <input
                  type="text"
                  value={chapterInputs[activeSubject.id] ?? ""}
                  onChange={(e) =>
                    setChapterInputs((prev) => ({
                      ...prev,
                      [activeSubject.id]: e.target.value,
                    }))
                  }
                  placeholder={`Add chapter to ${activeSubject.name}…`}
                  aria-label={`Add chapter to ${activeSubject.name}`}
                  className="min-h-12 flex-1 rounded-xl border border-[#E6E3DB] bg-[#FFFFFF] px-4 py-2.5 text-[16px] text-[#111815] placeholder:text-[#9A9890] focus:border-[#486851] focus:outline-none"
                />
                <button
                  type="submit"
                  className="inline-flex min-h-12 items-center justify-center rounded-full bg-[#111815] px-5 py-2.5 text-[15px] font-semibold text-[#FAF9F6] transition-colors active:scale-[0.99]"
                >
                  Add Chapter
                </button>
              </form>

              {/* Chapters & Topics */}
              {activeSubject.chapters.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[#DCD8CE] bg-[#FAF9F6] px-5 py-10 text-center text-[15px] text-[#6E6D68]">
                  No chapters in {activeSubject.name} yet.
                </div>
              ) : (
                <div className="space-y-4">
                  {activeSubject.chapters.map((ch) => {
                    const doneCount = ch.topics.filter((t) => t.completed).length;

                    return (
                      <div
                        key={ch.id}
                        className="overflow-hidden rounded-2xl border border-[#E6E3DB] bg-[#FAF9F6]"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E6E3DB] px-4 py-3.5 sm:px-5">
                          <div className="min-w-0">
                            <h3 className="break-words text-[18px] font-semibold text-[#111815]">
                              {ch.title}
                            </h3>
                            <p className="text-[13.5px] tabular-nums text-[#6E6D68]">
                              {doneCount}/{ch.topics.length} topics covered
                            </p>
                          </div>

                          <button
                            type="button"
                            onClick={() =>
                              void handleDeleteChapter(activeSubject.id, ch.id)
                            }
                            className="inline-flex min-h-9 items-center justify-center rounded-full border border-[#E6E3DB] bg-[#F7F5EF] px-3.5 py-1 text-[13.5px] font-semibold text-[#A83227] transition-colors active:bg-[#ECE8DE]"
                          >
                            Delete
                          </button>
                        </div>

                        <div className="space-y-3 p-4 sm:p-5">
                          <form
                            onSubmit={(e) =>
                              void handleAddTopic(e, activeSubject.id, ch.id)
                            }
                            className="flex flex-col gap-2 sm:flex-row"
                          >
                            <input
                              type="text"
                              value={topicInputs[ch.id] ?? ""}
                              onChange={(e) =>
                                setTopicInputs((prev) => ({
                                  ...prev,
                                  [ch.id]: e.target.value,
                                }))
                              }
                              placeholder="Add topic…"
                              aria-label={`Add topic to ${ch.title}`}
                              className="min-h-11 flex-1 rounded-xl border border-[#E6E3DB] bg-[#FFFFFF] px-4 py-2 text-[16px] text-[#111815] placeholder:text-[#9A9890] focus:border-[#486851] focus:outline-none"
                            />
                            <button
                              type="submit"
                              className="inline-flex min-h-11 items-center justify-center rounded-full bg-[#486851] px-5 py-2 text-[15px] font-semibold text-[#FAF9F6] transition-colors active:scale-[0.99] hover:bg-[#3B5642]"
                            >
                              Add Topic
                            </button>
                          </form>

                          {ch.topics.length === 0 ? (
                            <p className="py-2 text-[14.5px] text-[#6E6D68]">
                              No topics yet.
                            </p>
                          ) : (
                            <ul className="divide-y divide-[#ECE8DE] rounded-xl border border-[#E6E3DB] bg-[#F7F5EF]/60">
                              {ch.topics.map((t) => (
                                <li
                                  key={t.id}
                                  className="flex items-center justify-between gap-2 px-3.5 py-2"
                                >
                                  <button
                                    type="button"
                                    onClick={() =>
                                      void handleToggleTopic(
                                        activeSubject.id,
                                        ch.id,
                                        t.id
                                      )
                                    }
                                    className="flex min-h-11 min-w-0 flex-1 items-center gap-3 text-left"
                                  >
                                    <span
                                      className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md border ${
                                        t.completed
                                          ? "border-[#486851] bg-[#486851] text-[#FAF9F6]"
                                          : "border-[#B8B4AA] bg-[#FAF9F6] text-transparent"
                                      }`}
                                    >
                                      <CheckIcon />
                                    </span>
                                    <span
                                      className={`break-words text-[16px] leading-snug ${
                                        t.completed
                                          ? "text-[#6E6D68] line-through"
                                          : "font-medium text-[#111815]"
                                      }`}
                                    >
                                      {t.title}
                                    </span>
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() =>
                                      void handleDeleteTopic(
                                        activeSubject.id,
                                        ch.id,
                                        t.id
                                      )
                                    }
                                    aria-label={`Delete topic ${t.title}`}
                                    className="inline-flex min-h-9 shrink-0 items-center justify-center rounded-lg px-2.5 text-[13.5px] font-semibold text-[#6E6D68] transition-colors active:bg-[#ECE8DE] hover:text-[#A83227]"
                                  >
                                    Remove
                                  </button>
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          )}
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