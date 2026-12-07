// Studio の「数字」を言語で分けるときに読む、英語・スペイン語のページの一覧（site/data/lang-pages.json）を作る。
// WordPress の REST API（/wp-json/wp/v2）の代わり。Studio 側は ranius-prototype/lib/recruiting-lang-pages.ts。
// パスは GA4 に送っている形（/recruit/<slug>/）で書く（tools/ga-continuity.cjs と同じ考え）。
// 使い方：node tools/gen-lang-pages.cjs（英語・スペイン語の記事を足したら、もう一度動かす）
const fs = require('fs'), path = require('path');
const SOURCES = { en: { prefix: '/en/', pageIds: [7111, 7112, 7113, 7114, 7115, 7141], categorySlugs: ['english'] },
                  es: { prefix: '/es/', pageIds: [7116, 7117, 7118, 7119, 7120, 7142], categorySlugs: ['espanol'] } };
const site = path.join(__dirname, '..', 'site');
const read = p => fs.readFileSync(p, 'utf8');
// 記事のページの HTML から言語（<html lang>）を読む。en-US / es-ES など。
const out = { generatedAt: new Date().toISOString(), langs: {} };
const byLang = { en: new Set(), es: new Set() };
(function walk(d, rel) { for (const e of fs.readdirSync(d, { withFileTypes: true })) {
  if (e.isDirectory()) { if (!['wp-content', 'wp-includes', 'data', 'category', 'tag', 'page', 'author'].includes(e.name)) walk(path.join(d, e.name), rel + e.name + '/'); continue; }
  if (e.name !== 'index.html' || rel === '') continue;
  const m = read(path.join(d, e.name)).match(/<html[^>]*\slang="([a-z]{2})/i); if (!m) continue;
  const lang = m[1].toLowerCase(); if (byLang[lang]) byLang[lang].add('/recruit/' + rel);
} })(site, '');
for (const [lang, src] of Object.entries(SOURCES)) {
  const prefix = '/recruit' + src.prefix;
  out.langs[lang] = { prefix, paths: [...byLang[lang]].filter(p => !p.startsWith(prefix)).sort() };
}
fs.writeFileSync(path.join(site, 'data', 'lang-pages.json'), JSON.stringify(out, null, 1) + '\n');
console.log(Object.fromEntries(Object.entries(out.langs).map(([k, v]) => [k, v.paths.length])));
