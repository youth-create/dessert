const fs = require("fs");
const paths = process.argv.slice(2);
for (const p of paths) {
  let t = fs.readFileSync(p, "utf8");
  const before = (t.match(/https?:\/\//g) || []).length;
  t = t.replace(/"https?:\/\/[^"]*"/g, '""');
  fs.writeFileSync(p, t, "utf8");
  const after = (t.match(/https?:\/\//g) || []).length;
  console.log(p, "links", before, "->", after);
}