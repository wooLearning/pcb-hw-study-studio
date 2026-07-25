const READ_KEY = "pcb-guide:v1:read";
const THEME_KEY = "pcb-guide:v1:theme";

function safeParse(value) {
  try {
    const parsed = JSON.parse(value ?? "[]");
    return Array.isArray(parsed) ? parsed.filter((item) => typeof item === "string") : [];
  } catch {
    return [];
  }
}

export function createProgressStore(storage = globalThis.localStorage) {
  let readIds;
  try {
    readIds = new Set(safeParse(storage?.getItem(READ_KEY)));
  } catch {
    readIds = new Set();
  }

  const persist = () => {
    try {
      storage?.setItem(READ_KEY, JSON.stringify([...readIds]));
    } catch {
      // Browsers with blocked storage still keep progress for this page session.
    }
  };

  return {
    getReadIds: () => new Set(readIds),
    isRead: (chapterId) => readIds.has(chapterId),
    toggle(chapterId) {
      if (readIds.has(chapterId)) {
        readIds.delete(chapterId);
      } else {
        readIds.add(chapterId);
      }
      persist();
      return readIds.has(chapterId);
    },
    percentage(total) {
      if (!Number.isFinite(total) || total <= 0) return 0;
      return Math.min(100, Math.round((readIds.size / total) * 100));
    },
  };
}

export function readStoredTheme(storage = globalThis.localStorage) {
  try {
    const value = storage?.getItem(THEME_KEY);
    return value === "dark" || value === "light" ? value : null;
  } catch {
    return null;
  }
}

export function storeTheme(theme, storage = globalThis.localStorage) {
  try {
    storage?.setItem(THEME_KEY, theme);
  } catch {
    // Theme still applies for the current page session.
  }
}
