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

function PlusIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" className="h-4 w-4 shrink-0" aria-hidden="true">
      <path d="M10 4v12M4 10h12" />
    </svg>
  );
}

function TrashIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4" aria-hidden="true">
      <path d="M4.5 6h11" />
      <path d="M8 6V4.5A1 1 0 0 1 9 3.5h2a1 1 0 0 1 1 1V6" />
      <path d="M6.5 6l.6 9.5a1.5 1.5 0 0 0 1.5 1.4h2.8a1.5 1.5 0 0 0 1.5-1.4L13.5 6" />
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

  if (subjErr) {
    throw new Error(subjErr.message);
  }

  if (!subjRows || subjRows.length === 0) {
    return loadUserSyllabus(fallbackKey);
  }

  const subjectIds = subjRows.map((s) => s.id);

  const { data: chapRows, error: chapErr } = await supabase
    .from("chapters")
    .select("id, subject_id, title, position, created_at")
    .eq("user_id", uid)
    .in("subject_id", subjectIds)
    .order("position", { ascending: true });

  if (chapErr) {
    throw new Error(chapErr.message);
  }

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

    if (topErr) {
      throw new Error(topErr.message);
    }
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
  const [selectedSubjectId, setSelectedSubjectId] = useState<string | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);

  const [newSubjectName, setNewSubjectName] = useState("");
  const [newChapterTitle, setNewChapterTitle] = useState("");
  const [topicDrafts, setTopicDrafts] = useState<Record<string, string>>({});
  const [dbError, setDbError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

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
      if (cached.length > 0) {
        setSelectedSubjectId(cached[0].id);
      }

      try {
        const remote = await fetchSyllabusFromSupabase(user.id, key);
        setSubjects(remote);
        saveUserSyllabus(key, remote);
        if (remote.length > 0) {
          setSelectedSubjectId((prev) =>
            prev && remote.some((s) => s.id === prev) ? prev : remote[0].id
          );
        }
      } catch (err) {
        setDbError(
          err instanceof Error ? err.message : "Could not load from Supabase."
        );
      }
    });
  }, [router]);

  const applyLocalState = (updater: (prev: Subject[]) => Subject[]) => {
    setSubjects((prev) => {
      const next = updater(prev);
      if (storageKey) {
        saveUserSyllabus(storageKey, next);
      }
      return next;
    });
  };

  const activeSubject = useMemo(() => {
    if (subjects.length === 0) return null;
    return (
      subjects.find((item) => item.id === selectedSubjectId) ?? subjects[0]
    );
  }, [subjects, selectedSubjectId]);

  const activeSubjectStats = useMemo(() => {
    if (!activeSubject) {
      return { chaptersCount: 0, totalTopics: 0, completedTopics: 0, percent: 0 };
    }

    let totalTopics = 0;
    let completedTopics = 0;
    for (const chapter of activeSubject.chapters) {
      totalTopics += chapter.topics.length;
      for (const topic of chapter.topics) {
        if (topic.completed) completedTopics += 1;
      }
    }

    const percent =
      totalTopics === 0 ? 0 : Math.round((completedTopics / totalTopics) * 100);

    return {
      chaptersCount: activeSubject.chapters.length,
      totalTopics,
      completedTopics,
      percent,
    };
  }, [activeSubject]);

  const handleAddSubject = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newSubjectName.trim();
    if (!trimmed) return;
    if (!userId) {
      setDbError("No authenticated user session found.");
      return;
    }

    setSaving(true);
    setDbError(null);

    try {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("subjects")
        .insert({ user_id: userId, name: trimmed })
        .select("id, name")
        .single();

      if (error || !data) {
        throw new Error(error?.message || "Failed to insert subject.");
      }

      const created: Subject = {
        id: data.id,
        name: data.name,
        chapters: [],
      };

      applyLocalState((prev) => [...prev, created]);
      setSelectedSubjectId(created.id);
      setNewSubjectName("");
    } catch (err) {
      setDbError(err instanceof Error ? err.message : "Failed to save subject.");
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteSubject = async (subjectId: string) => {
    if (!userId) return;
    setSaving(true);
    setDbError(null);

    try {
      const supabase = createClient();
      const { error } = await supabase
        .from("subjects")
        .delete()
        .eq("id", subjectId)
        .eq("user_id", userId);

      if (error) {
        throw new Error(error.message);
      }

      applyLocalState((prev) => {
        const filtered = prev.filter((item) => item.id !== subjectId);
        if (selectedSubjectId === subjectId) {
          setSelectedSubjectId(filtered[0]?.id ?? null);
        }
        return filtered;
      });
    } catch (err) {
      setDbError(
        err instanceof Error ? err.message : "Failed to delete subject."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleAddChapter = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeSubject || !userId) return;
    const trimmed = newChapterTitle.trim();
    if (!trimmed) return;

    setSaving(true);
    setDbError(null);

    try {
      const supabase = createClient();
      const nextPosition = activeSubject.chapters.length;

      const { data, error } = await supabase
        .from("chapters")
        .insert({
          user_id: userId,
          subject_id: activeSubject.id,
          title: trimmed,
          position: nextPosition,
        })
        .select("id, title")
        .single();

      if (error || !data) {
        throw new Error(error?.message || "Failed to insert chapter.");
      }

      const createdChapter: Chapter = {
        id: data.id,
        title: data.title,
        topics: [],
      };

      applyLocalState((prev) =>
        prev.map((subj) =>
          subj.id === activeSubject.id
            ? { ...subj, chapters: [...subj.chapters, createdChapter] }
            : subj
        )
      );
      setNewChapterTitle("");
    } catch (err) {
      setDbError(err instanceof Error ? err.message : "Failed to save chapter.");
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteChapter = async (chapterId: string) => {
    if (!activeSubject || !userId) return;
    setSaving(true);
    setDbError(null);

    try {
      const supabase = createClient();
      const { error } = await supabase
        .from("chapters")
        .delete()
        .eq("id", chapterId)
        .eq("user_id", userId);

      if (error) {
        throw new Error(error.message);
      }

      applyLocalState((prev) =>
        prev.map((subj) =>
          subj.id === activeSubject.id
            ? {
                ...subj,
                chapters: subj.chapters.filter((chap) => chap.id !== chapterId),
              }
            : subj
        )
      );
    } catch (err) {
      setDbError(
        err instanceof Error ? err.message : "Failed to delete chapter."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleAddTopic = async (e: React.FormEvent, chapterId: string) => {
    e.preventDefault();
    if (!activeSubject || !userId) return;
    const trimmed = (topicDrafts[chapterId] ?? "").trim();
    if (!trimmed) return;

    setSaving(true);
    setDbError(null);

    try {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("topics")
        .insert({
          user_id: userId,
          chapter_id: chapterId,
          title: trimmed,
          completed: false,
        })
        .select("id, title, completed, updated_at")
        .single();

      if (error || !data) {
        throw new Error(error?.message || "Failed to insert topic.");
      }

      const createdTopic: Topic = {
        id: data.id,
        title: data.title,
        completed: Boolean(data.completed),
        updatedAt: data.updated_at,
      };

      applyLocalState((prev) =>
        prev.map((subj) => {
          if (subj.id !== activeSubject.id) return subj;
          return {
            ...subj,
            chapters: subj.chapters.map((chap) =>
              chap.id === chapterId
                ? { ...chap, topics: [...chap.topics, createdTopic] }
                : chap
            ),
          };
        })
      );

      setTopicDrafts((prev) => ({ ...prev, [chapterId]: "" }));
    } catch (err) {
      setDbError(err instanceof Error ? err.message : "Failed to save topic.");
    } finally {
      setSaving(false);
    }
  };

  const handleToggleTopic = async (
    chapterId: string,
    topicId: string,
    currentCompleted: boolean
  ) => {
    if (!activeSubject || !userId) return;
    const nextCompleted = !currentCompleted;
    const nowIso = new Date().toISOString();

    setSaving(true);
    setDbError(null);

    try {
      const supabase = createClient();
      const { error } = await supabase
        .from("topics")
        .update({ completed: nextCompleted, updated_at: nowIso })
        .eq("id", topicId)
        .eq("user_id", userId);

      if (error) {
        throw new Error(error.message);
      }

      applyLocalState((prev) =>
        prev.map((subj) => {
          if (subj.id !== activeSubject.id) return subj;
          return {
            ...subj,
            chapters: subj.chapters.map((chap) => {
              if (chap.id !== chapterId) return chap;
              return {
                ...chap,
                topics: chap.topics.map((top) =>
                  top.id === topicId
                    ? { ...top, completed: nextCompleted, updatedAt: nowIso }
                    : top
                ),
              };
            }),
          };
        })
      );
    } catch (err) {
      setDbError(
        err instanceof Error ? err.message : "Failed to update topic status."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteTopic = async (chapterId: string, topicId: string) => {
    if (!activeSubject || !userId) return;
    setSaving(true);
    setDbError(null);

    try {
      const supabase = createClient();
      const { error } = await supabase
        .from("topics")
        .delete()
        .eq("id", topicId)
        .eq("user_id", userId);

      if (error) {
        throw new Error(error.message);
      }

      applyLocalState((prev) =>
        prev.map((subj) => {
          if (subj.id !== activeSubject.id) return subj;
          return {
            ...subj,
            chapters: subj.chapters.map((chap) => {
              if (chap.id !== chapterId) return chap;
              return {
                ...chap,
                topics: chap.topics.filter((top) => top.id !== topicId),
              };
            }),
          };
        })
      );
    } catch (err) {
      setDbError(err instanceof Error ? err.message : "Failed to delete topic.");
    } finally {
      setSaving(false);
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
      {/* Mobile Header (< md) */}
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
          {/* Header */}
          <div className="flex flex-col justify-between gap-4 border-b border-[#E6E3DB] pb-5 sm:flex-row sm:items-end">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#E6E3DB] bg-[#F7F5EF] text-[#486851]">
                <NavIcon name="subjects" />
              </div>
              <div>
                <h1 className="text-[22px] font-semibold tracking-[-0.02em] text-[#111815] sm:text-[24px]">
                  Subjects
                </h1>
                <p className="text-[13px] text-[#525754]">
                  Explore structured, clear subjects.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 text-[12.5px] tabular-nums text-[#525754]">
              <span>
                {saving ? "Saving to Postgres..." : "Connected"}
              </span>
              <span>·</span>
              <span className="font-medium text-[#111815]">
                {subjects.length} {subjects.length === 1 ? "subject" : "subjects"}
              </span>
            </div>
          </div>

          {dbError && (
            <div
              role="alert"
              className="rounded-xl border border-[#E2B4AE] bg-[#FDF3F2] px-4 py-3 text-[13px] text-[#A83227]"
            >
              Supabase error: {dbError}
            </div>
          )}

          {/* Two-Column Syllabus Builder */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Left Column: Subjects */}
            <section className="space-y-4 rounded-xl border border-[#E6E3DB] bg-[#F7F5EF] p-5 lg:col-span-4">
              <div className="flex items-center justify-between">
                <h2 className="text-[14px] font-semibold text-[#111815]">
                  Subjects
                </h2>
                <span className="text-[12px] tabular-nums text-[#6E6D68]">
                  {subjects.length}
                </span>
              </div>

              <form onSubmit={handleAddSubject} className="flex gap-2">
                <input
                  type="text"
                  value={newSubjectName}
                  onChange={(e) => setNewSubjectName(e.target.value)}
                  placeholder="New subject name..."
                  aria-label="New subject name"
                  className="min-w-0 flex-1 rounded-md border border-[#DCD8CE] bg-[#FAF9F6] px-3 py-2 text-[13.5px] text-[#111815] placeholder-[#8A8881] focus:border-[#486851] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-md bg-[#486851] px-3.5 py-2 text-[13px] font-medium text-[#FAF9F6] transition-colors duration-150 hover:bg-[#3B5642] disabled:opacity-60"
                >
                  <PlusIcon />
                  <span>Add</span>
                </button>
              </form>

              {subjects.length === 0 ? (
                <div className="rounded-lg border border-dashed border-[#DCD8CE] bg-[#FAF9F6] px-4 py-6 text-center">
                  <p className="text-[13.5px] font-medium text-[#111815]">
                    No subjects yet
                  </p>
                  <p className="mt-1 text-[12.5px] text-[#6E6D68]">
                    Create a subject above to start adding chapters and topics.
                  </p>
                </div>
              ) : (
                <ul className="space-y-1.5">
                  {subjects.map((subj) => {
                    const isSelected = activeSubject?.id === subj.id;
                    let total = 0;
                    let done = 0;
                    for (const ch of subj.chapters) {
                      total += ch.topics.length;
                      for (const tp of ch.topics) {
                        if (tp.completed) done += 1;
                      }
                    }
                    const pct = total === 0 ? 0 : Math.round((done / total) * 100);

                    return (
                      <li
                        key={subj.id}
                        className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-2.5 transition-colors duration-150 ${
                          isSelected
                            ? "border-[#486851] bg-[#FAF9F6]"
                            : "border-transparent bg-[#FAF9F6]/60 hover:border-[#E6E3DB] hover:bg-[#FAF9F6]"
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => setSelectedSubjectId(subj.id)}
                          className="min-w-0 flex-1 text-left"
                        >
                          <p
                            className={`truncate text-[13.5px] font-medium ${
                              isSelected ? "text-[#486851]" : "text-[#111815]"
                            }`}
                          >
                            {subj.name}
                          </p>
                          <p className="mt-0.5 text-[11.5px] tabular-nums text-[#6E6D68]">
                            {subj.chapters.length}{" "}
                            {subj.chapters.length === 1 ? "chapter" : "chapters"} ·{" "}
                            {pct}%
                          </p>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleDeleteSubject(subj.id)}
                          disabled={saving}
                          aria-label={`Delete ${subj.name}`}
                          className="rounded-md p-1.5 text-[#7A7872] transition-colors duration-150 hover:bg-[#F5E6E4] hover:text-[#C43E32] disabled:opacity-50"
                        >
                          <TrashIcon />
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>

            {/* Right Column: Chapters & Topics */}
            <section className="space-y-5 rounded-xl border border-[#E6E3DB] bg-[#F7F5EF] p-5 sm:p-6 lg:col-span-8">
              {!activeSubject ? (
                <div className="rounded-lg border border-dashed border-[#DCD8CE] bg-[#FAF9F6] px-6 py-12 text-center">
                  <p className="text-[14px] font-medium text-[#111815]">
                    Select or create a subject
                  </p>
                  <p className="mt-1 text-[13px] text-[#6E6D68]">
                    Chapters and topics for the selected subject appear here.
                  </p>
                </div>
              ) : (
                <>
                  <div className="border-b border-[#E6E3DB] pb-4">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <h2 className="text-[18px] font-semibold tracking-[-0.015em] text-[#111815]">
                        {activeSubject.name}
                      </h2>
                      <span className="text-[13px] font-semibold tabular-nums text-[#486851]">
                        {activeSubjectStats.percent}% ·{" "}
                        {activeSubjectStats.completedTopics}/
                        {activeSubjectStats.totalTopics} topics
                      </span>
                    </div>

                    <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[#E6E3DB]">
                      <div
                        className="h-full rounded-full bg-[#486851] transition-all duration-300"
                        style={{ width: `${activeSubjectStats.percent}%` }}
                      />
                    </div>
                  </div>

                  <form
                    onSubmit={handleAddChapter}
                    className="flex flex-col gap-2.5 sm:flex-row"
                  >
                    <input
                      type="text"
                      value={newChapterTitle}
                      onChange={(e) => setNewChapterTitle(e.target.value)}
                      placeholder={`Add a chapter to ${activeSubject.name}...`}
                      aria-label="New chapter title"
                      className="min-w-0 flex-1 rounded-md border border-[#DCD8CE] bg-[#FAF9F6] px-3.5 py-2 text-[13.5px] text-[#111815] placeholder-[#8A8881] focus:border-[#486851] focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={saving}
                      className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-md bg-[#486851] px-4 py-2 text-[13.5px] font-medium text-[#FAF9F6] transition-colors duration-150 hover:bg-[#3B5642] disabled:opacity-60"
                    >
                      <PlusIcon />
                      <span>Add Chapter</span>
                    </button>
                  </form>

                  {activeSubject.chapters.length === 0 ? (
                    <div className="rounded-lg border border-dashed border-[#DCD8CE] bg-[#FAF9F6] px-5 py-8 text-center">
                      <p className="text-[14px] font-medium text-[#111815]">
                        No chapters in {activeSubject.name} yet
                      </p>
                      <p className="mt-1 text-[13px] text-[#6E6D68]">
                        Create your first chapter above to start adding topics.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {activeSubject.chapters.map((chapter, index) => {
                        const chapTotal = chapter.topics.length;
                        const chapDone = chapter.topics.filter(
                          (t) => t.completed
                        ).length;
                        const draftValue = topicDrafts[chapter.id] ?? "";

                        return (
                          <div
                            key={chapter.id}
                            className="rounded-xl border border-[#E6E3DB] bg-[#FAF9F6] p-4 sm:p-5"
                          >
                            <div className="flex items-center justify-between gap-3 border-b border-[#ECE8DE] pb-3">
                              <div className="min-w-0">
                                <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-[#6E6D68]">
                                  Chapter {index + 1}
                                </p>
                                <h3 className="truncate text-[15px] font-semibold text-[#111815]">
                                  {chapter.title}
                                </h3>
                              </div>

                              <div className="flex shrink-0 items-center gap-3">
                                <span className="text-[12.5px] font-medium tabular-nums text-[#525754]">
                                  {chapDone}/{chapTotal}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteChapter(chapter.id)}
                                  disabled={saving}
                                  aria-label={`Delete chapter ${chapter.title}`}
                                  className="rounded-md p-1.5 text-[#7A7872] transition-colors duration-150 hover:bg-[#F5E6E4] hover:text-[#C43E32] disabled:opacity-50"
                                >
                                  <TrashIcon />
                                </button>
                              </div>
                            </div>

                            {chapter.topics.length > 0 && (
                              <ul className="mt-3 divide-y divide-[#ECE8DE]">
                                {chapter.topics.map((topic) => (
                                  <li
                                    key={topic.id}
                                    className="flex items-center justify-between gap-3 py-2.5 first:pt-1 last:pb-1"
                                  >
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleToggleTopic(
                                          chapter.id,
                                          topic.id,
                                          topic.completed
                                        )
                                      }
                                      className="flex min-w-0 flex-1 items-center gap-3 text-left"
                                    >
                                      <span
                                        className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors duration-150 ${
                                          topic.completed
                                            ? "border-[#486851] bg-[#486851] text-[#FAF9F6]"
                                            : "border-[#B8B4AA] bg-[#FAF9F6] text-transparent"
                                        }`}
                                      >
                                        <CheckIcon />
                                      </span>
                                      <span
                                        className={`truncate text-[13.5px] ${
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
                                        handleDeleteTopic(chapter.id, topic.id)
                                      }
                                      disabled={saving}
                                      aria-label={`Delete topic ${topic.title}`}
                                      className="rounded-md p-1 text-[#8A8881] transition-colors duration-150 hover:bg-[#F5E6E4] hover:text-[#C43E32] disabled:opacity-50"
                                    >
                                      <TrashIcon />
                                    </button>
                                  </li>
                                ))}
                              </ul>
                            )}

                            <form
                              onSubmit={(e) => handleAddTopic(e, chapter.id)}
                              className="mt-3 flex gap-2 pt-1"
                            >
                              <input
                                type="text"
                                value={draftValue}
                                onChange={(e) =>
                                  setTopicDrafts((prev) => ({
                                    ...prev,
                                    [chapter.id]: e.target.value,
                                  }))
                                }
                                placeholder="Add a topic..."
                                aria-label={`Add a topic to ${chapter.title}`}
                                className="min-w-0 flex-1 rounded-md border border-[#E6E3DB] bg-[#FAF9F6] px-3 py-1.5 text-[13px] text-[#111815] placeholder-[#8A8881] focus:border-[#486851] focus:outline-none"
                              />
                              <button
                                type="submit"
                                disabled={saving}
                                className="inline-flex shrink-0 items-center gap-1 rounded-md border border-[#DCD8CE] bg-[#F7F5EF] px-3 py-1.5 text-[12.5px] font-medium text-[#111815] transition-colors duration-150 hover:border-[#486851] hover:text-[#486851] disabled:opacity-50"
                              >
                                <PlusIcon />
                                <span>Topic</span>
                              </button>
                            </form>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </>
              )}
            </section>
          </div>
        </div>
      </main>
    </div>
  );
}