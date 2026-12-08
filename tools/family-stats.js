// 统计 family 分布（用于 3D 模型路由）
const fs = require("fs");
const vm = require("vm");
const path = require("path");

const dir = path.join(__dirname, "..", "dist");
const ctx = vm.createContext({ console });
for (const file of ["data.js", "expanded-data.js", "world-data.js"]) {
  vm.runInContext(fs.readFileSync(path.join(dir, file), "utf8"), ctx, { filename: file });
}
const out = vm.runInContext(`
  (() => {
    const m = {};
    for (const d of D) m[d.family] = (m[d.family] || 0) + 1;
    return Object.entries(m).sort((a, b) => b[1] - a[1]);
  })()
`, ctx);
for (const [k, v] of out) console.log(String(k).padEnd(16), v);