/* 把 dist/ 的单页应用打包成根目录的单文件离线版 index.html
   用法：node tools/build-single.js
   - 内联所有 <link rel="stylesheet"> 与 <script src>
   - 把 dist/art/*.webp 编码成 data URI，注入 EMBEDDED_ART 表（atlas.js 会优先查表）
   - favicon 一并内联
*/
const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..");
const dist = path.join(root, "dist");
const read = p => fs.readFileSync(p, "utf8");

const MIME = {
  ".css": "text/css",
  ".js": "application/javascript",
  ".svg": "image/svg+xml",
  ".webp": "image/webp",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".woff2": "font/woff2"
};
function dataUri(file) {
  const mime = MIME[path.extname(file).toLowerCase()] || "application/octet-stream";
  return `data:${mime};base64,${fs.readFileSync(file).toString("base64")}`;
}

let html = read(path.join(dist, "index.html"));
const report = { styles: [], scripts: [], art: 0 };

// 1) 样式表内联
html = html.replace(/<link rel="stylesheet" href="([^"]+)">/g, (m, href) => {
  const file = path.join(dist, href);
  if (!fs.existsSync(file)) throw new Error("缺少样式文件: " + href);
  report.styles.push(href);
  return `<style>\n${read(file)}\n</style>`;
});

// 2) favicon 内联
html = html.replace(/<link rel="icon" href="([^"]+)" type="([^"]+)">/g, (m, href, type) => {
  const file = path.join(dist, href);
  if (!fs.existsSync(file)) return "";
  return `<link rel="icon" href="${dataUri(file)}" type="${type}">`;
});

// 3) 插画映射表
const artDir = path.join(dist, "art");
const art = {};
if (fs.existsSync(artDir)) {
  for (const name of fs.readdirSync(artDir)) {
    if (!/\.webp$/i.test(name)) continue;
    art[name] = dataUri(path.join(artDir, name));
  }
}
report.art = Object.keys(art).length;
const artScript = `/* 内联插画表：构建时生成，勿手改 */\nconst EMBEDDED_ART=${JSON.stringify(art)};`;

// 4) 脚本内联（EMBEDDED_ART 必须早于 atlas.js）
html = html.replace(/<script src="([^"]+)"><\/script>/g, (m, src) => {
  const file = path.join(dist, src);
  if (!fs.existsSync(file)) throw new Error("缺少脚本文件: " + src);
  report.scripts.push(src);
  let code = read(file).replace(/<\/script/gi, "<\\/script");
  if (src === "atlas.js") code = artScript + "\n" + code;
  return `<script>\n${code}\n</script>`;
});

const marker = "<!-- 单文件构建：";
html = html.replace(/<!-- 单文件构建：[\s\S]*?-->\n?/, "");
html = html.replace(
  "<head>",
  `<head>\n  ${marker}${path.basename(dist)} → index.html，生成于 ${new Date().toISOString().slice(0, 10)} -->`
);

const out = path.join(root, "index.html");
fs.writeFileSync(out, html, "utf8");

console.log("built:", out);
console.log("  size   :", (fs.statSync(out).size / 1024 / 1024).toFixed(2), "MB");
console.log("  styles :", report.styles.join(", "));
console.log("  scripts:", report.scripts.join(", "));
console.log("  art    :", report.art, "张 webp 已内联");