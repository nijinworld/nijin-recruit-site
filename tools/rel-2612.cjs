#!/usr/bin/env node
// 「あわせて読みたい」（.nj-rel2）を、スマホだけ「短い一言＋横に流れるカード」にする（2026-12-10 採用チームの依頼）。
// パソコンは今の見た目のまま。一言は site/data/rel-2612.json（スラッグ → {s:一言, k:ラベル}）。
// 使い方：node tools/rel-2612.cjs        … 全ページ
//         node tools/rel-2612.cjs <スラッグ> … そのページだけ
// 何度動かしても同じ結果になる。
const fs = require('fs'), path = require('path');
const SITE = path.join(__dirname, '..', 'site');
const DATA = JSON.parse(fs.readFileSync(path.join(SITE, 'data', 'rel-2612.json'), 'utf8'));
const LINK = '<!--njr-l--><link rel="stylesheet" id="nj-rel-2612-css" href="/assets/nj-rel-2612.css?v=1"><!--/njr-l-->';
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function slugOf(href) { return href.split('?')[0].split('#')[0].replace(/\/+$/, '').split('/').pop(); }

function fixBlock(block) {
  // 1. いったん元の形に戻す（何度動かしても同じにするため）
  block = block.replace(/<span class="nj-rel2__dup"[^>]*>[\s\S]*?<\/span><!--\/njr-dup-->/g, '');
  block = block.replace(/<div class="nj-rel2__track">/g, '').replace(/<\/div><!--\/njr-track-->/g, '');
  block = block.replace(/<i class="nj-rel2__s">[\s\S]*?<\/i><em class="nj-rel2__k">[\s\S]*?<\/em>/g, '');
  // 2. カードに一言とラベルを足す
  const cards = [];
  block = block.replace(/<a class="nj-rel2__c" href="([^"]+)">([\s\S]*?)<\/a>/g, (m, href, inner) => {
    const d = DATA[slugOf(href)];
    let out = m;
    if (d) out = m.replace('<span class="nj-rel2__b">', `<span class="nj-rel2__b"><i class="nj-rel2__s">${esc(d.s)}</i><em class="nj-rel2__k">${esc(d.k)}</em>`);
    cards.push(out);
    return out;
  });
  if (!cards.length) return block;
  // 3. カードを流すための箱と、つなぎ目用の写し（読み上げ・Tabでは飛ばす）
  const first = block.indexOf(cards[0]);
  const lastEnd = block.lastIndexOf(cards[cards.length - 1]) + cards[cards.length - 1].length;
  const dup = cards.map(c => c.replace('<a class="nj-rel2__c"', '<a class="nj-rel2__c" tabindex="-1"')).join('');
  return block.slice(0, first) + '<div class="nj-rel2__track">' + block.slice(first, lastEnd) +
    `<span class="nj-rel2__dup" aria-hidden="true">${dup}</span><!--/njr-dup--></div><!--/njr-track-->` + block.slice(lastEnd);
}

function matchingDivEnd(s, a) {
  // a は '<div class="nj-rel2">' の位置。対になる </div> の終わりの位置を返す
  const re = /<div\b|<\/div>/g; re.lastIndex = a; let depth = 0, m;
  while ((m = re.exec(s))) { depth += m[0] === '</div>' ? -1 : 1; if (depth === 0) return m.index + 6; }
  return -1;
}

function fixPage(file) {
  const orig = fs.readFileSync(file, 'utf8');
  if (!orig.includes('<div class="nj-rel2">')) return false;
  let s = '', i = 0;
  while (true) {
    const a = orig.indexOf('<div class="nj-rel2">', i);
    if (a < 0) { s += orig.slice(i); break; }
    const e = matchingDivEnd(orig, a);
    if (e < 0) { s += orig.slice(i); break; }
    // ブロックの中身（最後の </div> の手前まで）を直す
    s += orig.slice(i, a) + fixBlock(orig.slice(a, e - 6)) + '</div>';
    i = e;
  }
  if (!s.includes('id="nj-rel-2612-css"')) s = s.replace('</head>', LINK + '</head>');
  if (s !== orig) { fs.writeFileSync(file, s); return true; }
  return false;
}

const arg = process.argv[2];
let files;
if (arg) files = [path.join(SITE, arg, 'index.html')];
else {
  files = [];
  (function walk(d) { for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    if (e.isDirectory()) { if (!['wp-content', 'assets', 'images', 'data'].includes(e.name)) walk(p); }
    else if (e.name === 'index.html') files.push(p);
  } })(SITE);
}
let n = 0, missing = new Set();
for (const f of files) {
  const s = fs.readFileSync(f, 'utf8');
  for (const m of s.matchAll(/<a class="nj-rel2__c" href="([^"]+)"/g)) if (!DATA[slugOf(m[1])]) missing.add(slugOf(m[1]));
  if (fixPage(f)) n++;
}
console.log(`あわせて読みたい：${n} ページを直しました` + (missing.size ? `／一言がない記事 ${missing.size} 本：${[...missing].slice(0, 10).join(', ')}` : ''));
