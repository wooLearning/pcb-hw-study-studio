import test from "node:test";
import assert from "node:assert/strict";
import { createProgressStore } from "../scripts/progress.js";

function memoryStorage() {
  const values = new Map();
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, String(value)),
  };
}

test("progress store toggles and persists read chapter ids", () => {
  const storage = memoryStorage();
  const store = createProgressStore(storage);

  assert.equal(store.toggle("voltage"), true);
  assert.deepEqual([...store.getReadIds()], ["voltage"]);
  assert.equal(createProgressStore(storage).isRead("voltage"), true);
  assert.equal(store.toggle("voltage"), false);
});

test("progress percentage is bounded and based on unique ids", () => {
  const store = createProgressStore(memoryStorage());
  store.toggle("a");
  store.toggle("b");
  assert.equal(store.percentage(4), 50);
  assert.equal(store.percentage(0), 0);
});
