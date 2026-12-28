// 公開の前に必ず通すチェック。1つでも「だめ」があれば、終了コード 1 で止まります。
//   node tools/check-site.cjs
// 見ること：
//   - サイトの中のリンク・画像・CSS・JS が、ファイルとしてあるか（無い＝リンク切れ）
//   - 古い住所（nijin.co.jp/recruit・WordPress の API）が残っていないか
//   - どのページにも <title> と canonical（recruit.nijin.co.jp の同じページ）があるか
//   - hreflang（日本語・英語・スペイン語の対応）の行き先があるか
//   - PR のぶつかりの印（<<<<<<< など）が残っていないか
//   - 応募リンクに article_id（どのページから応募したかの印）が付いているか
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', 'site');
const HOST = 'https://recruit.nijin.co.jp';
const redirects = fs.readFileSync(path.join(__dirname, '..', 'nginx', 'redirects.conf'), 'utf8');
const redirectFrom = new Set([...redirects.matchAll(/^\s+"(\/[^"]*)"\s+"[^"]+";/gm)].map(m => m[1]));

function walk(d, o = []) { for (const f of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, f.name); f.isDirectory() ? walk(p, o) : o.push(p); } return o; }
const files = walk(ROOT);
const exists = new Set(files.map(f => '/' + path.relative(ROOT, f).split(path.sep).join('/')));
function resolves(u) {
  let p = u.split('#')[0].split('?')[0];
  if (!p || p === '/') return true;
  try { p = decodeURI(p); } catch { /* そのまま */ }
  if (exists.has(p)) return true;
  if (exists.has(p.replace(/\/?$/, '/') + 'index.html')) return true;
  if (redirectFrom.has(p) || redirectFrom.has(p.replace(/\/?$/, '/'))) return true;
  return false;
}
const problems = {};
const add = (kind, file, detail) => { (problems[kind] = problems[kind] || []).push(`${file}: ${detail}`); };
let pages = 0;
for (const f of files.filter(f => f.endsWith('.html'))) {
  const rel = '/' + path.relative(ROOT, f).split(path.sep).join('/');
  const h = fs.readFileSync(f, 'utf8');
  pages++;
  if (rel === '/404.html') continue;
  // Google Search Console の所有権確認ファイル（中身は Google が決めた1行だけ。題名や canonical は入れない）
  if (/^\/google[0-9a-f]+\.html$/.test(rel)) continue;
  const pagePath = rel.replace(/index\.html$/, '');
  if (!/<title>[^<]+<\/title>/.test(h)) add('タイトルが無い', rel, '');
  // PR のぶつかりを直しきれずに残った印（<<<<<<< / >>>>>>>）。そのまま公開すると、題名や本文が2つずつ出てしまう
  if (/^(<{7}|>{7})( |$)/m.test(h)) add('ぶつかりの印が残っている', rel, '<<<<<<< や >>>>>>> の行');
  const canon = (h.match(/<link rel="canonical" href="([^"]+)"/) || [])[1];
  if (!canon) add('canonical が無い', rel, '');
  // canonical がほかのページを指すのは、同じ中身の正式なページを決めているとき（WordPress の設定どおり）。行き先が無いときだけ「だめ」
  else if (decodeURI(canon) !== HOST + decodeURI(pagePath) && !(canon.startsWith(HOST) && resolves(canon.slice(HOST.length)))) add('canonical の行き先が無い', rel, canon);
  // GA4 に今までの住所で送る1行（tools/ga-continuity.cjs）だけは、わざと古い住所を書いている。
  const hNoGa = h.split('page_location:"https://nijin.co.jp/recruit"+').join('');
  if (/nijin\.co\.jp\/recruit|nijin\.co\.jp\\\/recruit/.test(hNoGa)) add('古い住所が残っている', rel, (hNoGa.match(/.{0,40}nijin\.co\.jp\\?\/recruit.{0,40}/) || [''])[0]);
  if (/wp-json|admin-ajax/.test(h)) add('WordPress の API が残っている', rel, (h.match(/.{0,40}(wp-json|admin-ajax).{0,20}/) || [''])[0]);
  // 印が無いと、その記事から来た応募が「参照ページ不明」になる（2026-12-28 ぞの）
  const noId = [...h.matchAll(/href="https:\/\/studio\.nijin\.app\/recruit\/apply([^"]*)"/g)].filter(m => !/[?&;]article_id=[^&"]/.test(m[1])).length;
  if (noId) add('応募リンクに article_id が無い（node tools/applyid-2612.cjs で直る）', rel, `${noId}か所`);
  for (const m of h.matchAll(/\b(?:href|src|data-src)=["'](\/[^"'\s]*)["']/g)) {
    if (m[1].startsWith('//')) continue;
    if (!resolves(m[1])) add('リンク切れ（サイトの中）', rel, m[1]);
  }
  for (const m of h.matchAll(/\b(?:srcset|data-srcset)=["']([^"']+)["']/g)) {
    for (const part of m[1].split(',')) { const u = part.trim().split(/\s+/)[0]; if (u.startsWith('/') && !u.startsWith('//') && !resolves(u)) add('画像切れ（srcset）', rel, u); }
  }
  for (const m of h.matchAll(/<link rel="alternate" hreflang="[^"]+" href="([^"]+)"/g)) {
    if (m[1].startsWith(HOST) && !resolves(m[1].slice(HOST.length))) add('hreflang の行き先が無い', rel, m[1]);
  }
}
let bad = 0;
for (const [kind, list] of Object.entries(problems)) {
  bad += list.length;
  console.log(`\n■ ${kind}：${list.length}件`);
  for (const line of [...new Set(list)].slice(0, 15)) console.log('  ' + line);
}
console.log(`\nページ ${pages}・ファイル ${files.length}・だめ ${bad}件`);
process.exit(bad ? 1 : 0);
