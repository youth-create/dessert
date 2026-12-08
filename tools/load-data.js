// Load the dataset files in one shared scope, exactly like the browser does.
const fs = require("fs");
const vm = require("vm");
const path = require("path");

const dir = path.join(__dirname, "..", "dist");
const files = process.argv.slice(2);
if (!files.length) files.push("data.js", "expanded-data.js", "world-data.js", "map-data.js");

const ctx = vm.createContext({ console });
for (const file of files) {
  const code = fs.readFileSync(path.join(dir, file), "utf8");
  try {
    vm.runInContext(code, ctx, { filename: file, displayErrors: true });
  } catch (err) {
    console.log("FAILED loading", file);
    console.log(err && err.stack ? err.stack.split("\n").slice(0, 6).join("\n") : err);
    process.exit(1);
  }
}
console.log("loaded:", files.join(", "));
const info = vm.runInContext("({ total: D.length, countries: new Set(D.map(d=>d.country)).size })", ctx);
console.log(info);