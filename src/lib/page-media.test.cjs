const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { publishPageMedia } = require("./page-media.cjs");

const tmp = (name) => fs.mkdtempSync(path.join(os.tmpdir(), name));

test("publishPageMedia copies videos and posters, and skips other files", () => {
  const content = tmp("content-");
  const out = tmp("public-");
  const dir = path.join(content, "pages", "media");
  fs.mkdirSync(dir, { recursive: true });
  for (const name of ["demo.mp4", "demo-poster.webp", "notes.txt", "Bad Name.mp4"]) {
    fs.writeFileSync(path.join(dir, name), name);
  }
  assert.deepEqual(publishPageMedia(content, out), ["demo-poster.webp", "demo.mp4"]);
  assert.deepEqual(fs.readdirSync(path.join(out, "media")).sort(), ["demo-poster.webp", "demo.mp4"]);
});

test("publishPageMedia does nothing when content has no media folder", () => {
  const out = tmp("public-");
  assert.deepEqual(publishPageMedia(tmp("content-"), out), []);
  assert.equal(fs.existsSync(path.join(out, "media")), false);
});
