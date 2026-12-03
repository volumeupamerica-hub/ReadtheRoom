/* index.html is generated from src/ and data/; it must not drift */
const test = require("node:test");
const assert = require("node:assert/strict");
const { spawnSync } = require("node:child_process");
const path = require("node:path");
test("index.html is built from the current sources", () => {
  const p = spawnSync("node", [path.join(__dirname, "../tools/build.js"), "--check"], { encoding: "utf8" });
  assert.equal(p.status, 0, p.stderr);
});
