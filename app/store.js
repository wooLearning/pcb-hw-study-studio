const STORAGE_KEY = "pcb-hw-study-studio:v2";
const defaults = { completed: [], bookmarks: [], theme: "dark", lastLesson: "study-map" };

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
    state = { ...state, ...JSON.parse(storage?.getItem(STORAGE_KEY) ?? "{}") };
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
    toggleComplete: (id) => toggleIn("completed", id),
    toggleBookmark: (id) => toggleIn("bookmarks", id),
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
