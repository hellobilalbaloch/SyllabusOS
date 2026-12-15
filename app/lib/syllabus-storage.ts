export type Topic = {
  id: string;
  title: string;
  completed: boolean;
  updatedAt?: string;
};

export type Chapter = {
  id: string;
  title: string;
  topics: Topic[];
};

export type Subject = {
  id: string;
  name: string;
  chapters: Chapter[];
};

export type SyllabusSummary = {
  subjectsCount: number;
  chaptersCount: number;
  totalTopics: number;
  completedTopics: number;
  remainingTopics: number;
  completionPercent: number;
};

function getStorageKey(userKey: string): string {
  return `syllabusos:data:${userKey}`;
}

export function loadUserSyllabus(userKey: string): Subject[] {
  if (typeof window === "undefined" || !userKey) return [];

  try {
    const raw = window.localStorage.getItem(getStorageKey(userKey));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as Subject[]) : [];
  } catch {
    return [];
  }
}

export function saveUserSyllabus(userKey: string, subjects: Subject[]): void {
  if (typeof window === "undefined" || !userKey) return;

  try {
    window.localStorage.setItem(getStorageKey(userKey), JSON.stringify(subjects));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

export function calculateSyllabusSummary(subjects: Subject[]): SyllabusSummary {
  let chaptersCount = 0;
  let totalTopics = 0;
  let completedTopics = 0;

  for (const subject of subjects) {
    chaptersCount += subject.chapters.length;
    for (const chapter of subject.chapters) {
      totalTopics += chapter.topics.length;
      for (const topic of chapter.topics) {
        if (topic.completed) {
          completedTopics += 1;
        }
      }
    }
  }

  const remainingTopics = Math.max(0, totalTopics - completedTopics);
  const completionPercent =
    totalTopics === 0 ? 0 : Math.round((completedTopics / totalTopics) * 100);

  return {
    subjectsCount: subjects.length,
    chaptersCount,
    totalTopics,
    completedTopics,
    remainingTopics,
    completionPercent,
  };
}