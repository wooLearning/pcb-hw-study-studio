const STORAGE_KEY = "pcb-hw-study-studio:v2";
const defaults = {
  completed: [],
  bookmarks: [],
  expandedParts: [],
  theme: "dark",
  lastLesson: "study-map",
};

function normalizeIds(value) {
  if (!Array.isArray(value)) return [];
  return [...new Set(value.filter((id) => typeof id === "string" && id.length > 0))];
}

function normalizeState(value) {
  const stored = value && typeof value === "object" && !Array.isArray(value) ? value : {};
  return {
    completed: normalizeIds(stored.completed),
    bookmarks: normalizeIds(stored.bookmarks),
    expandedParts: normalizeIds(stored.expandedParts),
    theme: stored.theme === "light" ? "light" : "dark",
    lastLesson: typeof stored.lastLesson === "string" && stored.lastLesson.length > 0
      ? stored.lastLesson
      : defaults.lastLesson,
  };
}

export function createMemoryStorage() {
  const values = new Map();
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, String(value)),
    removeItem: (key) => values.delete(key),
  };
}

export function createStudyStore(storage = globalThis.localStorage) {
  let state = { ...defaults };
  try {
    state = normalizeState(JSON.parse(storage?.getItem(STORAGE_KEY) ?? "{}"));
  } catch {
    state = { ...defaults };
  }

  const persist = () => {
    try { storage?.setItem(STORAGE_KEY, JSON.stringify(state)); } catch { /* storage can be disabled */ }
  };

  const toggleIn = (key, id) => {
    const values = new Set(state[key]);
    values.has(id) ? values.delete(id) : values.add(id);
    state = { ...state, [key]: [...values] };
    persist();
    return values.has(id);
  };

  return {
    getState: () => structuredClone(state),
    isComplete: (id) => state.completed.includes(id),
    isBookmarked: (id) => state.bookmarks.includes(id),
    isPartExpanded: (id) => state.expandedParts.includes(id),
    toggleComplete: (id) => toggleIn("completed", id),
    toggleBookmark: (id) => toggleIn("bookmarks", id),
    toggleExpandedPart: (id) => toggleIn("expandedParts", id),
    setTheme(theme) {
      state = { ...state, theme: theme === "light" ? "light" : "dark" };
      persist();
    },
    setLastLesson(id) {
      state = { ...state, lastLesson: id };
      persist();
    },
  };
}
