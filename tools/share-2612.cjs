// X（旧Twitter）のシェアボタンに入る文を、その記事の今の題名にそろえる（2026-12-24 せれてぃー）。
//   node tools/share-2612.cjs            → 全ページ
//   node tools/share-2612.cjs <スラッグ>  → そのページだけ
// 何度動かしても同じ結果。
//
// なぜ要るか：記事の題名を書き直しても、シェアボタンの中に埋めこまれた文（text=…）は
// 自動では変わらない。そのため、X でシェアすると古い題名が出てしまう記事がたくさんあった。
// 画面の見た目や検索には出ないので、人の目では気づきにくい。
//
// やること：ページの中の https://twitter.com/intent/tweet?...&text=… の text= を、
// そのページの <title>（末尾のサイト名は外す）に合わせて入れ直す。url= と hashtags= はさわらない。
// 日本語・英語・スペイン語、どのページでも同じように動く（題名はそのページのものを使う）。
const fs = require("fs"), path = require("path");
const SITE = path.join(__dirname, "..", "site");
const SUFFIX = " - NIJINの採用情報｜教育スタートアップ"; // 一部のページの <title> の末尾に付くサイト名

// HTML の書き方（&amp; など）を、ふつうの文字にもどす
function unescapeHtml(s) {
  return s.replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
          .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
          .replace(/&lt;/g, "<").replace(/&gt;/g, ">")
          .replace(/&quot;/g, '"').replace(/&#0?39;/g, "'")
          .replace(/&nbsp;/g, " ").replace(/&amp;/g, "&");
}

function run(file) {
  let h = fs.readFileSync(file, "utf8");
  const before = h;
  const t = h.match(/<title>([\s\S]*?)<\/title>/);
  if (!t) return false;
  let title = unescapeHtml(t[1]).replace(/\s+/g, " ").trim();
  if (title.endsWith(SUFFIX)) title = title.slice(0, -SUFFIX.length).trim();
  if (!title) return false;
  const text = encodeURIComponent(title);
  // &#038; でも &amp; でも & でもつながれているので、どれでもそのまま残す
  h = h.replace(/(twitter\.com\/intent\/tweet\?url=[^"&]*(?:&(?:#038;|amp;)?)text=)([^"&]*)/g, (all, head, now) => {
    // 中身が同じなら書きかえない（+ と %20 の違いだけ、といった差で全ページが変わらないように）
    let same = false;
    try { same = decodeURIComponent(now.replace(/\+/g, "%20")) === title; } catch { same = false; }
    return same ? all : head + text;
  });
  if (h === before) return false;
  fs.writeFileSync(file, h);
  return true;
}

const args = process.argv.slice(2);
const files = args.length ? args.map(s => path.join(SITE, s.replace(/^\/|\/$/g, ""), "index.html")) :
  (function walk(d, out = []) {
    for (const f of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, f.name);
      if (f.isDirectory()) { if (!/^(wp-content|images|assets)$/.test(f.name)) walk(p, out); }
      else if (f.name === "index.html") out.push(p);
    }
    return out;
  })(SITE);
let n = 0;
for (const f of files) {
  if (!fs.existsSync(f)) { console.log("ない:", f); continue; }
  if (run(f)) n++;
}
console.log("シェアの文を直したページ", n);
