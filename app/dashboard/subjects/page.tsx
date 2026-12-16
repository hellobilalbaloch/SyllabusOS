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
  target: HTMLElement | null,
  options?: {
    container?: HTMLElement | null;
    top?: number;
    offset?: number;
    duration?: number;
  }
): void {
  if (typeof window === "undefined") return;

  const offset = options?.offset ?? 16;
  const duration = options?.duration ?? 320;
  const reduced = prefersReducedMotion();

  if (options?.container) {
    const container = options.container;
    const maxScroll = Math.max(0, container.scrollHeight - container.clientHeight);
    const goal =
      typeof options.top === "number"
        ? Math.max(0, Math.min(maxScroll, options.top))
        : target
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

  if (typeof options?.top === "number") {
    window.scrollTo({
      top: Math.max(0, options.top),
      behavior: reduced ? "auto" : "smooth",
    });
    return;
  }

  if (target) {
    const rect = target.getBoundingClientRect();
    const absoluteTop = window.scrollY + rect.top - offset;
    window.scrollTo({
      top: Math.max(0, absoluteTop),
      behavior: reduced ? "auto" : "smooth",
    });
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

function PlusIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" className="h-3.5 w-3.5 shrink-0" aria-hidden="true">
      <path d="M10 4v12M4 10h12" />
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
    <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[#E6E2D8] bg-[#F8F6F1] text-[#3E5C46] transition-colors duration-150 group-hover:border-[#3E5C46]/40 group-hover:bg-[#F2F6F3]">
      <svg
        viewBox="0 0 20 20"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.85"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={`h-3.5 w-3.5 transition-transform duration-300 ease-out ${
          expanded ? "-rotate-90" : "rotate-0"
        }`}
        aria-hidden="true"
      >
        <path d="m12.5 5-5 5 5 5" />
      </svg>
    </span>
  );
}

function ChapterIcon({ className = "h-4 w-4 shrink-0 text-[#3E5C46]" }: { className?: string }) {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M5 3.5h7.5L16 7v9.5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-12a1 1 0 0 1 1-1Z" />
      <path d="M12 3.5V7h3.5M7.5 10.5h5M7.5 13.5h3.5" />
    </svg>
  );
}

function FolderPlusIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4 shrink-0 text-[#8D8B83]" aria-hidden="true">
      <path d="M3.5 5.5A1.5 1.5 0 0 1 5 4h3.2l1.6 1.5H15A1.5 1.5 0 0 1 16.5 7v7.5A1.5 1.5 0 0 1 15 16H5a1.5 1.5 0 0 1-1.5-1.5v-9Z" />
      <path d="M10 8.5v4M8 10.5h4" />
    </svg>
  );
}

function TopicAddIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className="h-3.5 w-3.5 shrink-0 text-[#8D8B83]" aria-hidden="true">
      <circle cx="10" cy="10" r="6.5" />
      <path d="M10 7.2v5.6M7.2 10h5.6" />
    </svg>
  );
}

function LayersIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className="h-3.5 w-3.5 shrink-0 text-[#7A7870]" aria-hidden="true">
      <path d="m10 3.5 6.5 3.5L10 10.5 3.5 7 10 3.5Z" />
      <path d="m3.5 10.5 6.5 3.5 6.5-3.5" />
      <path d="m3.5 14 6.5 3.5 6.5-3.5" />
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

function AlertIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4 shrink-0 text-[#A83227]" aria-hidden="true">
      <circle cx="10" cy="10" r="7" />
      <path d="M10 6.8v3.7M10 13.3h.01" />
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
  const mainScrollRef = useRef<HTMLElement | null>(null);
  const subjectRefs = useRef<Record<string, HTMLElement | null>>({});
  const chapterRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const topicListRefs = useRef<Record<string, HTMLDivElement | null>>({});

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
  const [initializedFocus, setInitializedFocus] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [dbError, setDbError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (typeof document !== "undefined") {
      document.documentElement.style.scrollBehavior = prefersReducedMotion() ? "auto" : "smooth";
    }
  }, []);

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
    if (!initializedFocus && subjects.length > 0) {
      setExpandedSubjects({ [subjects[0].id]: true });
      setInitializedFocus(true);
    }
  }, [subjects, initializedFocus]);

  const scrollTargetIntoView = useCallback((el: HTMLElement | null) => {
    if (!el) return;
    const mainEl = mainScrollRef.current ?? null;
    window.requestAnimationFrame(() => {
      if (mainEl && mainEl.scrollHeight > mainEl.clientHeight) {
        scrollSmoothly(el, { container: mainEl, offset: 16, duration: 320 });
      } else {
        scrollSmoothly(el, { offset: 16, duration: 320 });
      }
    });
  }, []);

  const handleToggleSubject = useCallback(
    (subjectId: string) => {
      const currentlyExpanded = expandedSubjects[subjectId] ?? false;
      const nextExpanded = !currentlyExpanded;
      setExpandedSubjects((prev) => ({ ...prev, [subjectId]: nextExpanded }));
      if (nextExpanded) {
        scrollTargetIntoView(subjectRefs.current[subjectId] ?? null);
      }
    },
    [expandedSubjects, scrollTargetIntoView]
  );

  const handleToggleChapter = useCallback(
    (chapterId: string) => {
      const currentlyExpanded = expandedChapters[chapterId] ?? false;
      const nextExpanded = !currentlyExpanded;
      setExpandedChapters((prev) => ({ ...prev, [chapterId]: nextExpanded }));
      if (nextExpanded) {
        const chapterEl = chapterRefs.current[chapterId] ?? null;
        const listEl = topicListRefs.current[chapterId] ?? null;
        window.requestAnimationFrame(() => {
          if (listEl) {
            scrollSmoothly(null, { container: listEl, top: 0, duration: 260 });
          }
          if (chapterEl) {
            scrollTargetIntoView(chapterEl);
          }
        });
      }
    },
    [expandedChapters, scrollTargetIntoView]
  );

  const handleSetAllSubjectsExpanded = useCallback(
    (expandAll: boolean) => {
      const next: Record<string, boolean> = {};
      for (const s of subjects) {
        next[s.id] = expandAll;
      }
      setExpandedSubjects(next);
      const mainEl = mainScrollRef.current ?? null;
      window.requestAnimationFrame(() => {
        if (mainEl && mainEl.scrollHeight > mainEl.clientHeight) {
          scrollSmoothly(null, { container: mainEl, top: 0, duration: 320 });
        } else {
          scrollSmoothly(null, { top: 0, duration: 320 });
        }
      });
    },
    [subjects]
  );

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

  const trimmedQuery = searchQuery.trim().toLowerCase();
  const isSearching = trimmedQuery.length > 0;

  const filteredSubjects = useMemo(() => {
    if (!trimmedQuery) return subjects;

    return subjects.filter((subj) => {
      if (subj.name.toLowerCase().includes(trimmedQuery)) return true;
      return subj.chapters.some(
        (ch) =>
          ch.title.toLowerCase().includes(trimmedQuery) ||
          ch.topics.some((t) => t.title.toLowerCase().includes(trimmedQuery))
      );
    });
  }, [subjects, trimmedQuery]);

  const anySubjectExpanded = useMemo(
    () => filteredSubjects.some((s) => expandedSubjects[s.id] ?? false),
    [filteredSubjects, expandedSubjects]
  );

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
                <NavIcon name="subjects" className="h-5 w-5" />
              </div>
              <div>
                <p className="text-[12px] font-medium text-[#3E5C46]">Curriculum Workspace</p>
                <h1 className="mt-0.5 text-[26px] font-semibold tracking-[-0.03em] text-[#141715]">
                  Subjects
                </h1>
                <div className="mt-1.5 flex flex-wrap items-center gap-3 text-[12.5px] tabular-nums text-[#7A7870]">
                  <span className="inline-flex items-center gap-1.5">
                    <NavIcon name="subjects" className="h-3.5 w-3.5 text-[#7A7870]" />
                    {summary.subjectsCount} subjects
                  </span>
                  <span>·</span>
                  <span className="inline-flex items-center gap-1.5">
                    <LayersIcon />
                    {summary.chaptersCount} chapters
                  </span>
                  <span>·</span>
                  <span className="inline-flex items-center gap-1.5">
                    <NavIcon name="covered" className="h-3.5 w-3.5 text-[#3E5C46]" />
                    {summary.completedTopics}/{summary.totalTopics} covered
                  </span>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {isSaving && (
                <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#3E5C46]">
                  <SyncSpinnerIcon />
                  <span>Saving…</span>
                </span>
              )}
              {filteredSubjects.length > 0 && !isSearching && (
                <button
                  type="button"
                  onClick={() => handleSetAllSubjectsExpanded(!anySubjectExpanded)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#E0DCD2] bg-[#FFFFFF] px-3 py-2 text-[12.5px] font-medium text-[#2C2F2D] transition-colors duration-150 hover:bg-[#F4F2EC]"
                >
                  <span>{anySubjectExpanded ? "Collapse all" : "Expand all"}</span>
                </button>
              )}
              <Link
                href="/dashboard/statistics"
                className="inline-flex items-center gap-2 rounded-xl border border-[#E0DCD2] bg-[#FFFFFF] px-3.5 py-2 text-[13px] font-medium text-[#141715] transition-colors duration-150 hover:bg-[#F4F2EC]"
              >
                <NavIcon name="statistics" />
                <span>Statistics</span>
                <ArrowRightIcon />
              </Link>
            </div>
          </div>

          {dbError && (
            <div
              role="alert"
              className="flex items-center gap-2.5 rounded-xl border border-[#E6C3BF] bg-[#FDF3F2] px-4 py-3 text-[13px] text-[#A83227]"
            >
              <AlertIcon />
              <span>{dbError}</span>
            </div>
          )}

          {/* Toolbar: Create Subject & Filter */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
            <form onSubmit={handleAddSubject} className="flex gap-2 sm:col-span-7">
              <div className="relative flex min-w-0 flex-1 items-center">
                <span className="pointer-events-none absolute left-3.5">
                  <NavIcon name="subjects" className="h-4 w-4 text-[#8D8B83]" />
                </span>
                <input
                  type="text"
                  value={newSubjectName}
                  onChange={(e) => setNewSubjectName(e.target.value)}
                  placeholder="New subject (e.g. Mathematics)"
                  aria-label="New subject name"
                  className="w-full rounded-xl border border-[#E0DCD2] bg-[#FFFFFF] py-2 pl-10 pr-3.5 text-[13.5px] text-[#141715] placeholder:text-[#9A9890] transition-colors focus:border-[#3E5C46] focus:outline-none"
                />
              </div>
              <button
                type="submit"
                className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-[#3E5C46] px-4 py-2 text-[13.5px] font-medium text-[#FAF9F6] transition-colors duration-150 hover:bg-[#324B39]"
              >
                <PlusIcon />
                <span>Add Subject</span>
              </button>
            </form>

            <div className="relative flex items-center sm:col-span-5">
              <span className="pointer-events-none absolute left-3.5">
                <SearchIcon />
              </span>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search subjects, chapters, topics…"
                aria-label="Search subjects, chapters, or topics"
                className="w-full rounded-xl border border-[#E0DCD2] bg-[#FFFFFF] py-2 pl-10 pr-9 text-[13.5px] text-[#141715] placeholder:text-[#9A9890] transition-colors focus:border-[#3E5C46] focus:outline-none"
              />
              {searchQuery.length > 0 && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  aria-label="Clear search"
                  className="absolute right-2.5 rounded-md p-1 text-[#8D8B83] transition-colors hover:bg-[#F4F2EC] hover:text-[#141715]"
                >
                  <ClearIcon />
                </button>
              )}
            </div>
          </div>

          {/* Subjects Stack */}
          {filteredSubjects.length === 0 ? (
            <div className="flex flex-col items-center rounded-2xl border border-dashed border-[#DFDCD2] bg-[#FFFFFF] px-6 py-12 text-center">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#E8E5DC] bg-[#F8F6F1] text-[#3E5C46]">
                <NavIcon name="subjects" className="h-5 w-5" />
              </div>
              <p className="mt-3.5 text-[14.5px] font-medium text-[#141715]">
                {subjects.length === 0
                  ? "No subjects added yet"
                  : "No matching subjects, chapters, or topics"}
              </p>
              <p className="mt-1 text-[13px] text-[#7A7870]">
                {subjects.length === 0
                  ? "Create a subject above to organize your chapters and topics."
                  : "Try adjusting or clearing your search query."}
              </p>
            </div>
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
                const isExpanded = isSearching ? true : (expandedSubjects[subj.id] ?? false);

                return (
                  <section
                    key={subj.id}
                    ref={(el) => {
                      subjectRefs.current[subj.id] = el;
                    }}
                    className="overflow-hidden rounded-2xl border border-[#E6E2D8] bg-[#FFFFFF]"
                  >
                    {/* Subject Header */}
                    <div className="flex flex-col justify-between gap-3 px-5 py-4 sm:flex-row sm:items-center">
                      <button
                        type="button"
                        onClick={() => handleToggleSubject(subj.id)}
                        aria-expanded={isExpanded}
                        className="group flex min-w-0 flex-1 items-center gap-3 text-left"
                      >
                        <ChevronIcon expanded={isExpanded} />
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#F8F6F1] text-[#3E5C46]">
                          <NavIcon name="subjects" />
                        </span>
                        <div className="min-w-0">
                          <h2 className="truncate text-[16px] font-semibold tracking-[-0.015em] text-[#141715]">
                            {subj.name}
                          </h2>
                          <div className="mt-0.5 flex items-center gap-2.5 text-[12px] tabular-nums text-[#7A7870]">
                            <span className="inline-flex items-center gap-1">
                              <LayersIcon />
                              {subj.chapters.length}{" "}
                              {subj.chapters.length === 1 ? "chapter" : "chapters"}
                            </span>
                            <span>·</span>
                            <span className="inline-flex items-center gap-1">
                              <NavIcon name="covered" className="h-3.5 w-3.5 text-[#3E5C46]" />
                              {coveredTopics}/{totalTopics} topics
                            </span>
                          </div>
                        </div>
                      </button>

                      <div className="flex items-center gap-4 pl-10 sm:pl-0">
                        <div className="flex items-center gap-2.5">
                          <div className="h-1.5 w-24 overflow-hidden rounded-full bg-[#ECE8DF]">
                            <div
                              className="h-full rounded-full bg-[#3E5C46] transition-all duration-300"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <span className="w-9 text-right text-[13px] font-semibold tabular-nums text-[#3E5C46]">
                            {pct}%
                          </span>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleDeleteSubject(subj.id)}
                          aria-label={`Delete subject ${subj.name}`}
                          className="rounded-lg p-1.5 text-[#8D8B83] transition-colors duration-150 hover:bg-[#FDF2F1] hover:text-[#B5372C]"
                        >
                          <TrashIcon />
                        </button>
                      </div>
                    </div>

                    {/* Expanded Chapters */}
                    {isExpanded && (
                      <div className="border-t border-[#EFECE4] bg-[#FCFBFA]">
                        {/* Add Chapter Row */}
                        <form
                          onSubmit={(e) => handleAddChapter(e, subj.id)}
                          className="flex items-center gap-2.5 border-b border-[#EFECE4] px-5 py-3"
                        >
                          <FolderPlusIcon />
                          <input
                            type="text"
                            value={chapterInputs[subj.id] ?? ""}
                            onChange={(e) =>
                              setChapterInputs((prev) => ({
                                ...prev,
                                [subj.id]: e.target.value,
                              }))
                            }
                            placeholder={`Add chapter to ${subj.name}…`}
                            aria-label={`Add chapter to ${subj.name}`}
                            className="min-w-0 flex-1 bg-transparent text-[13px] text-[#141715] placeholder:text-[#9A9890] focus:outline-none"
                          />
                          <button
                            type="submit"
                            className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-[#E2DFD5] bg-[#FFFFFF] px-2.5 py-1 text-[12px] font-medium text-[#141715] transition-colors duration-150 hover:bg-[#F4F2EC]"
                          >
                            <PlusIcon />
                            <span>Chapter</span>
                          </button>
                        </form>

                        {subj.chapters.length === 0 ? (
                          <div className="flex items-center justify-center gap-2 px-5 py-6 text-[12.5px] text-[#8D8B83]">
                            <ChapterIcon />
                            <span>No chapters added yet.</span>
                          </div>
                        ) : (
                          <div className="divide-y divide-[#EFECE4]">
                            {subj.chapters.map((chap) => {
                              const chTotal = chap.topics.length;
                              const chCovered = chap.topics.filter((t) => t.completed).length;
                              const chPct =
                                chTotal === 0 ? 0 : Math.round((chCovered / chTotal) * 100);
                              const chExpanded = isSearching
                                ? true
                                : (expandedChapters[chap.id] ?? false);

                              return (
                                <div
                                  key={chap.id}
                                  ref={(el) => {
                                    chapterRefs.current[chap.id] = el;
                                  }}
                                  className="px-5 py-3.5"
                                >
                                  {/* Chapter Row */}
                                  <div className="flex items-center justify-between gap-3">
                                    <button
                                      type="button"
                                      onClick={() => handleToggleChapter(chap.id)}
                                      aria-expanded={chExpanded}
                                      className="group flex min-w-0 flex-1 items-center gap-2.5 text-left"
                                    >
                                      <ChevronIcon expanded={chExpanded} />
                                      <ChapterIcon />
                                      <span className="truncate text-[14px] font-medium text-[#141715]">
                                        {chap.title}
                                      </span>
                                    </button>

                                    <div className="flex shrink-0 items-center gap-3">
                                      <span className="inline-flex items-center gap-1 text-[12px] tabular-nums text-[#7A7870]">
                                        <NavIcon name="covered" className="h-3.5 w-3.5 text-[#3E5C46]" />
                                        {chCovered}/{chTotal} · {chPct}%
                                      </span>
                                      <button
                                        type="button"
                                        onClick={() => handleDeleteChapter(subj.id, chap.id)}
                                        aria-label={`Delete chapter ${chap.title}`}
                                        className="rounded-lg p-1 text-[#9A9890] transition-colors duration-150 hover:bg-[#FDF2F1] hover:text-[#B5372C]"
                                      >
                                        <TrashIcon />
                                      </button>
                                    </div>
                                  </div>

                                  {/* Smooth Scroll Topics Area */}
                                  {chExpanded && (
                                    <div
                                      ref={(el) => {
                                        topicListRefs.current[chap.id] = el;
                                      }}
                                      className="ml-6 mt-3 max-h-72 space-y-1.5 overflow-y-auto overscroll-y-contain scroll-smooth border-l border-[#E6E3D9] pl-4 pr-1"
                                    >
                                      {chap.topics.map((topic) => (
                                        <div
                                          key={topic.id}
                                          className="group flex items-center justify-between gap-2 rounded-lg px-2 py-1.5 transition-colors duration-150 hover:bg-[#F4F2EC]/70"
                                        >
                                          <button
                                            type="button"
                                            onClick={() =>
                                              handleToggleTopic(subj.id, chap.id, topic.id)
                                            }
                                            className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                                          >
                                            <span
                                              className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-[5px] border transition-colors ${
                                                topic.completed
                                                  ? "border-[#3E5C46] bg-[#3E5C46] text-[#FAF9F6]"
                                                  : "border-[#C7C3B8] bg-[#FFFFFF] text-transparent group-hover:border-[#3E5C46]"
                                              }`}
                                            >
                                              <CheckIcon />
                                            </span>
                                            <span
                                              className={`truncate text-[13px] transition-colors ${
                                                topic.completed
                                                  ? "text-[#8D8B83] line-through"
                                                  : "text-[#252826]"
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
                                            className="rounded p-1 text-[#A4A198] opacity-0 transition-opacity hover:bg-[#FDF2F1] hover:text-[#B5372C] group-hover:opacity-100 focus:opacity-100"
                                          >
                                            <TrashIcon />
                                          </button>
                                        </div>
                                      ))}

                                      {/* Inline Add Topic */}
                                      <form
                                        onSubmit={(e) => handleAddTopic(e, subj.id, chap.id)}
                                        className="flex items-center gap-2 px-2 pt-1"
                                      >
                                        <TopicAddIcon />
                                        <input
                                          type="text"
                                          value={topicInputs[chap.id] ?? ""}
                                          onChange={(e) =>
                                            setTopicInputs((prev) => ({
                                              ...prev,
                                              [chap.id]: e.target.value,
                                            }))
                                          }
                                          placeholder="Add topic…"
                                          aria-label={`Add topic to ${chap.title}`}
                                          className="min-w-0 flex-1 rounded-lg border border-transparent bg-transparent px-2 py-1 text-[12.5px] text-[#141715] placeholder:text-[#9A9890] focus:border-[#E2DFD5] focus:bg-[#FFFFFF] focus:outline-none"
                                        />
                                        {(topicInputs[chap.id] ?? "").trim().length > 0 && (
                                          <button
                                            type="submit"
                                            className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[#3E5C46] px-2.5 py-1 text-[12px] font-medium text-[#FAF9F6] hover:bg-[#324B39]"
                                          >
                                            <PlusIcon />
                                            <span>Add</span>
                                          </button>
                                        )}
                                      </form>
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