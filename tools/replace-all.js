const fs = require("fs");
const file = process.argv[2];
const pairs = JSON.parse(fs.readFileSync(process.argv[3], "utf8"));
let t = fs.readFileSync(file, "utf8");
let changed = 0;
for (const [from, to] of pairs) {
  const parts = t.split(from);
  if (parts.length > 1) {
    changed += parts.length - 1;
    t = parts.join(to);
  }
}
fs.writeFileSync(file, t, "utf8");
console.log("replaced", changed);