// Validate the atlas dataset the same way the browser loads it.
const fs = require("fs");
const vm = require("vm");
const path = require("path");

const dir = path.join(__dirname, "..", "dist");
const ctx = vm.createContext({ console });
for (const file of ["data.js", "expanded-data.js", "world-data.js", "map-data.js"]) {
  const code = fs.readFileSync(path.join(dir, file), "utf8");
  vm.runInContext(code, ctx, { filename: file });
}

const report = vm.runInContext(`(() => {
  const problems = [];
  const ids = new Map();
  for (const d of D) {
    if (ids.has(d.id)) problems.push("duplicate id: " + d.id);
    ids.set(d.id, true);
    if (!COUNTRY[d.cc]) problems.push("unknown country: " + d.id + " " + d.cc);
    for (const tag of d.flavors) if (!FLAVORS[tag]) problems.push("unknown tag: " + d.id + " " + tag);
    for (const field of ["name", "en", "note", "ingredients", "source"]) {
      if (typeof d[field] !== "string") problems.push("bad field " + field + ": " + d.id);
    }
    if (!Array.isArray(d.steps) || !d.steps.length) problems.push("no steps: " + d.id);
    if (!Array.isArray(d.equipment) || !d.equipment.length) problems.push("no equipment: " + d.id);
    if (!(d.sweet >= 1 && d.sweet <= 5)) problems.push("sweet range: " + d.id);
    if (!(d.level >= 1 && d.level <= 5)) problems.push("level range: " + d.id);
    if (!Number.isFinite(d.cook) || !Number.isFinite(d.rest)) problems.push("time: " + d.id);
  }
  const byCont = {};
  const byCountry = {};
  for (const d of D) {
    byCont[d.continent] = (byCont[d.continent] || 0) + 1;
    byCountry[d.country] = (byCountry[d.country] || 0) + 1;
  }
  const geo = new Set(GEO.map(g => g[0]));
  const empty = [...geo].filter(code => !D.some(d => d.cc === code)).map(code => code + ":" + GEO.find(g => g[0] === code)[1]);
  const countries = Object.keys(byCountry).sort((a, b) => byCountry[b] - byCountry[a]);
  return {
    total: D.length,
    countries: countries.length,
    flavors: Object.keys(FLAVORS).length,
    byCont,
    top: countries.slice(0, 14).map(c => c + " " + byCountry[c]),
    africaRows: Object.entries(byCountry).filter(([c]) => D.find(d => d.country === c).continent === "非洲").sort((a, b) => b[1] - a[1]),
    unsampled: empty,
    problems: problems.slice(0, 40),
    problemCount: problems.length
  };
})()`, ctx);

console.log("total desserts:", report.total);
console.log("countries:", report.countries);
console.log("flavors:", report.flavors);
console.log("by continent:", report.byCont);
console.log("top countries:", report.top.join(" | "));
console.log("africa:", report.africaRows.map(([c, n]) => c + " " + n).join(", "));
console.log("unsampled territories (" + report.unsampled.length + "):", report.unsampled.join(", "));
console.log("problems:", report.problemCount);
for (const p of report.problems) console.log("  -", p);