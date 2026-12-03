/* the balance report's checks are part of the test suite */
const test = require("node:test");
const assert = require("node:assert/strict");
const { spawnSync } = require("node:child_process");
const path = require("node:path");

test("balance: every check passes for every data file", () => {
  const p = spawnSync("node", [path.join(__dirname, "../tools/balance.js"), "--json"], { encoding: "utf8" });
  const reports = JSON.parse(p.stdout);
  assert.ok(reports.length >= 1);
  reports.forEach(r => {
    assert.deepEqual(r.errors, [], r.file);
    r.checks.forEach(c => assert.ok(c.pass, `${r.file}: ${c.label} ${c.detail}`));
  });
});
