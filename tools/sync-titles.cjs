// リライトで変えた題名・説明文を、ほかのページ（人気記事の欄・カテゴリの一覧・「あわせて読みたい」のカードなど）にまとめて写す道具（2026-12-08）。
//   node tools/sync-titles.cjs          … 置きかえる（何度動かしても同じ結果）
//   node tools/sync-titles.cjs --dry    … 置きかえずに、どのページが変わるかだけ出す
//
// なぜ分けるか：題名は約900ページのサイドバーに出るので、リライトの PR ごとに置きかえると PR が大きくなり、
//   同じ日の PR どうしがぶつかる。そこで、リライトの PR はその記事だけを直し、ほかのページは週に1回この道具でまとめて直す。
//
// 使うもの：tools/data/rewrites/*.json の oldTitle → newTitle（あれば oldDescription → newDescription も）。
//   main にマージされた記録だけが使われます。その記事のページ自身（site/<スラッグ>/index.html）はさわりません。
//   置きかえるのは、題名がそっくりそのまま書かれているところだけ（HTML で &amp; などに直された形も探します）。
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', 'site');
const LOG_DIR = path.join(__dirname, 'data', 'rewrites');
const dry = process.argv.includes('--dry');

function walk(d, o = []) { for (const f of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, f.name); f.isDirectory() ? walk(p, o) : (f.name.endsWith('.html') && o.push(p)); } return o; }
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const escLite = s => s.replace(/&/g, '&amp;');

// 古い順に並べる（同じ記事を2回リライトしたとき、1回目→2回目の順に置きかえる）
const logs = fs.existsSync(LOG_DIR) ? fs.readdirSync(LOG_DIR).filter(f => f.endsWith('.json')).sort()
  .map(f => JSON.parse(fs.readFileSync(path.join(LOG_DIR, f), 'utf8'))) : [];
const pairs = [];
for (const e of logs) {
  for (const [o, n] of [[e.oldTitle, e.newTitle], [e.oldDescription, e.newDescription]]) {
    if (!o || !n || o === n) continue;
    for (const [a, b] of [[o, n], [esc(o), esc(n)], [escLite(o), escLite(n)]]) {
      if (!pairs.some(p => p.from === a && p.slug === e.slug)) pairs.push({ slug: e.slug, from: a, to: b });
    }
  }
}

let changedFiles = 0, changes = 0;
const bySlug = {};
for (const f of walk(ROOT)) {
  const rel = path.relative(ROOT, f).split(path.sep).join('/');
  let h = fs.readFileSync(f, 'utf8'), n = 0;
  for (const p of pairs) {
    if (rel === `${p.slug}/index.html`) continue;
    const parts = h.split(p.from);
    if (parts.length > 1) { n += parts.length - 1; bySlug[p.slug] = (bySlug[p.slug] || 0) + parts.length - 1; h = parts.join(p.to); }
  }
  if (n) { changedFiles++; changes += n; if (!dry) fs.writeFileSync(f, h); }
}
console.log(`${dry ? '（ためし）' : ''}置きかえ ${changes} か所・ページ ${changedFiles}`);
for (const [s, c] of Object.entries(bySlug)) console.log(`  ${s}: ${c} か所`);
