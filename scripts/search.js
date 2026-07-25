export const normalize = (text) =>
  String(text ?? "")
    .normalize("NFKC")
    .toLocaleLowerCase("ko")
    .trim()
    .replace(/\s+/g, " ");

export function searchChapters(rows, query) {
  const terms = normalize(query).split(" ").filter(Boolean);
  if (!terms.length) return [];

  return rows
    .map((row) => {
      const title = normalize(row.title);
      const haystack = normalize(`${row.title} ${row.summary ?? ""} ${row.searchText ?? ""}`);
      if (!terms.every((term) => haystack.includes(term))) return null;

      const score = terms.reduce((total, term) => {
        if (title === term) return total + 8;
        if (title.startsWith(term)) return total + 5;
        if (title.includes(term)) return total + 3;
        return total + 1;
      }, 0);

      return { ...row, score };
    })
    .filter(Boolean)
    .sort((a, b) => b.score - a.score || a.title.localeCompare(b.title, "ko"));
}
