// 転送の一覧（nginx の設定）を作る：WordPress の転送スニペット・自動転送・?p=番号 の短縮URL。
const fs = require('fs');
const [JSONDIR, OUTFILE] = process.argv.slice(2);
const NEWHOST = 'https://recruit.nijin.co.jp';
const pathOf = link => decodeURI(new URL(link).pathname.replace(/^\/recruit/, '') || '/');
const lines = [];
// 1) 記事を統合したときの転送（WordPress の Code Snippets「統合した記事の301リダイレクト」と同じ）
const inside = { 'karin-jichitai-renkei-intern': 'staff', 'interview-shimejun': 'staff', 'online-education-jobs-from-home': 'zaitaku-kyoiku-shigoto-shunyu', 'stuff': 'staff' };
const outside = {
  'edupreneur-towa': 'https://kigyojuku.nijin.co.jp/edupreneur-towa/',
  'kigyoujuku-erabikata': 'https://kigyojuku.nijin.co.jp/kigyoujuku-erabikata/',
  'internship': 'https://university.nijin.co.jp/', // 「インターン募集をNIJIN Collegeへ301転送」
};
const exact = [];
for (const [a, b] of Object.entries(inside)) exact.push([`/${a}/`, `/${b}/`]);
for (const [a, b] of Object.entries(outside)) exact.push([`/${a}/`, b]);
// 2) スラッグを変えたときの WordPress の自動転送（書き出しのときに見つけたもの）
exact.push(['/教師しか経験がないを転職の壁にしない/', '/tennshokunokabe/']);
lines.push('# この設定は tools/gen-redirects.cjs で作りました（WordPress からの移しかえ・2026-12-07）。');
lines.push('# 1) 古い住所 → 新しい住所（301）。「/古い/ /新しい/;」の形で足していけます。');
lines.push('map $uri $redirect_to {');
lines.push('    default "";');
for (const [a, b] of exact) {
  lines.push(`    "${a}" "${b}";`);
  lines.push(`    "${a.replace(/\/$/, '')}" "${b}";`);
  const enc = encodeURI(a);
  if (enc !== a) lines.push(`    "${enc}" "${b}";`);
}
lines.push('}');
// 3) ?p=番号・?page_id=番号（WordPress の短縮URL）→ その記事・ページ
const items = [...JSON.parse(fs.readFileSync(JSONDIR + '/posts.json', 'utf8')), ...JSON.parse(fs.readFileSync(JSONDIR + '/pages.json', 'utf8'))];
lines.push('# 2) WordPress の短縮URL（?p=番号・?page_id=番号）→ その記事・ページ');
lines.push('map $arg_p $redirect_p {');
lines.push('    default "";');
for (const it of items) lines.push(`    "${it.id}" "${encodeURI(pathOf(it.link))}";`);
lines.push('}');
lines.push('map $arg_page_id $redirect_page_id {');
lines.push('    default "";');
for (const it of items) lines.push(`    "${it.id}" "${encodeURI(pathOf(it.link))}";`);
lines.push('}');
fs.writeFileSync(OUTFILE, lines.join('\n') + '\n');
console.log('exact', exact.length, 'ids', items.length);
