#!/usr/bin/env node
// Keeps index.html a single self-contained file: replaces everything between
//   /* @inline <path> */  and  /* @end <path> */
// with the current contents of <path>. Run after editing anything in src/.
// Usage: node tools/inline.js [--check]   (--check exits 1 if index.html is stale)
const fs = require("fs"), path = require("path");
const root = path.join(__dirname, ".."), file = path.join(root, "index.html");
const html = fs.readFileSync(file, "utf8");
const re = /\/\* @inline (\S+) \*\/\n[\s\S]*?\/\* @end \1 \*\//g;
let n = 0;
const out = html.replace(re, (m, p) => { n++;
  const src = fs.readFileSync(path.join(root, p), "utf8").replace(/\s+$/, "");
  if (src.includes("</script")) throw new Error(p + " contains </script");
  return `/* @inline ${p} */\n${src}\n/* @end ${p} */`; });
if (process.argv.includes("--check")) {
  if (out !== html) { console.error("index.html is out of date: run node tools/inline.js"); process.exit(1); }
  console.log(`index.html is up to date (${n} inlined files)`);
} else { fs.writeFileSync(file, out); console.log(`inlined ${n} files into index.html`); }
