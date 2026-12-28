// 募集ページなど（nj-cta-2612.js が無く、応募リンクがあるページ）に nj-from-2612.js を入れる道具（2026-12-28）。
//   node tools/from-2612.cjs
// 記事には要らない（nj-cta-2612.js が読みこむ）。カテゴリ・タグの一覧には入れない。何度動かしても同じ結果。
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', 'site');
const TAG = '<script defer src="/assets/nj-from-2612.js?v=1"></script>';
let n = 0;
for (const d of ['', ...fs.readdirSync(ROOT, { withFileTypes: true }).filter(e => e.isDirectory() && !/^(category|tag|wp-content|wp-includes|assets|images)$/.test(e.name)).map(e => e.name)]) {
  const f = path.join(ROOT, d, 'index.html'); if (!fs.existsSync(f)) continue;
  const h = fs.readFileSync(f, 'utf8');
  if (!h.includes('studio.nijin.app/recruit/apply') || h.includes('nj-cta-2612.js') || h.includes('nj-from-2612.js')) continue;
  const i = h.lastIndexOf('</body>'); if (i < 0) { console.error('</body> がない:', d); process.exitCode = 1; continue; }
  fs.writeFileSync(f, h.slice(0, i) + TAG + h.slice(i)); n++; console.log(d || 'top');
}
console.log(`入れたページ ${n}`);
