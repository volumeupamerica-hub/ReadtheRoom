#!/usr/bin/env node
/* Fills index.html's generated blocks from their sources, so the game is one static file
   that opens anywhere (no server, no fetch) while src/ and data/ stay the only sources.
     <!-- @inline src/x.js -->      …  <!-- @end src/x.js -->      → <script>…</script>
     <!-- @inline data/x.json -->   …  <!-- @end data/x.json -->   → <script type="application/json" data-scenario>…</script>
   Usage: node tools/build.js          rewrite index.html
          node tools/build.js --check  exit 1 if index.html is out of date */
const fs = require("fs"), path = require("path");
const ROOT = path.join(__dirname, ".."), FILE = path.join(ROOT, "index.html");
const check = process.argv.includes("--check");
const html = fs.readFileSync(FILE, "utf8");
let count = 0;
const out = html.replace(/<!-- @inline (\S+) -->[\s\S]*?<!-- @end \1 -->/g, (m, rel) => {
  count++;
  let src = fs.readFileSync(path.join(ROOT, rel), "utf8").trim();
  let tag;
  if (rel.endsWith(".json")) {
    JSON.parse(src);                                  // fail the build on bad JSON
    src = src.replace(/<\//g, "<\\/");                // safe inside <script>, still valid JSON
    tag = `<script type="application/json" data-scenario>\n${src}\n</script>`;
  } else {
    if (/<\/script/i.test(src)) throw new Error(rel + " contains </script");
    tag = `<script>\n${src}\n</script>`;
  }
  return `<!-- @inline ${rel} -->\n${tag}\n<!-- @end ${rel} -->`;
});
if (check) {
  if (out !== html) { console.error("index.html is out of date: run node tools/build.js"); process.exit(1); }
  console.log(`index.html is up to date (${count} blocks)`);
} else {
  fs.writeFileSync(FILE, out);
  console.log(`built index.html (${count} blocks, ${(out.length / 1024).toFixed(0)} KB)`);
}
