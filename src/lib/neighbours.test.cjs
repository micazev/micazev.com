const { test } = require("node:test");
const assert = require("node:assert/strict");
const { neighbours } = require("./neighbours.cjs");

const list = ["a", "b", "c"].map((slug) => ({
  slug,
  path: `/${slug}/`,
  titles: { en: slug.toUpperCase() },
  langs: ["en"],
}));

test("neighbours returns the entries on both sides", () => {
  const { prev, next } = neighbours(list, "b");
  assert.equal(prev.path, "/a/");
  assert.equal(next.titles.en, "C");
});

test("neighbours is empty at the ends and for an entry not in the list", () => {
  assert.equal(neighbours(list, "a").prev, null);
  assert.equal(neighbours(list, "c").next, null);
  assert.deepEqual(neighbours(list, "nope"), { prev: null, next: null });
});
