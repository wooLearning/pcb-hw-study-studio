export function parseRoute(hash = globalThis.location?.hash ?? "") {
  const path = hash.replace(/^#\/?/, "").split("?")[0];
  const [kind = "lesson", id = "study-map"] = path.split("/");
  if (kind === "tools") return { kind: "tools", id: id || "formulas" };
  return { kind: "lesson", id: id || "study-map" };
}

export function createRouter(onRoute) {
  const handler = () => onRoute(parseRoute());
  globalThis.addEventListener?.("hashchange", handler);
  return {
    start() {
      if (!globalThis.location.hash) globalThis.location.hash = "#/lesson/study-map";
      handler();
    },
    stop() { globalThis.removeEventListener?.("hashchange", handler); },
  };
}
