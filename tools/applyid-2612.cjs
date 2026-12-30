// どのページから応募されたかを分かるようにする道具（2026-12-13）。
//   node tools/applyid-2612.cjs          … 全ページ
//   node tools/applyid-2612.cjs <スラッグ> … そのページだけ
// 応募の管理画面で「参照ページ不明」が 166件中58件ありました。
// 記事の CTA（cta-2612）には article_id が付いていますが、
// ヘッダーの「エントリー」・スマホメニュー・横の列の「エントリーする」には付いていませんでした。
// この道具は、ページの中の応募リンク（studio.nijin.app/recruit/apply）のうち article_id が無いものに、
// そのページのスラッグを article_id として足します。utm_* はそのまま残します。
// 何も付いていない応募リンク（横の列）には utm_* も足します。何度動かしても同じ結果です。
// 2026-12-28：新しい記事のメニューに付け忘れが出ていたので、cta-2612・en-2612 のあとに必ず一緒に動くようにした。付け忘れは check-site が「だめ」にする。
// 2026-12-30：この道具は article_id が「無い」リンクにしか足さないので、
//   article_id=employment%7Cother のように中身が壊れたリンクを素通りしていました（140ページ・435本）。
//   募集要項のページの応募ボタンに集中していて、Studio 側で記事を照合できていませんでした。
//   「|」から後ろは職種の名前の作りかけで、job= と utm_content に同じものが入っているため、情報は増えていません。
//   そこで「|」から後ろを切ります。前の部分（トップの recruit-top など）はそのまま残します。
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', 'site');
const APPLY = 'https://studio.nijin.app/recruit/apply';

function walk(d, o = []) { for (const f of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, f.name); f.isDirectory() ? walk(p, o) : o.push(p); } return o; }

// site/<スラッグ>/index.html → スラッグ（トップは top、英語は en/xxx のまま）
function slugOf(file) {
  const rel = path.relative(ROOT, path.dirname(file)).split(path.sep).join('/');
  return rel === '' ? 'top' : rel;
}

// 中身が壊れた article_id を直す（2026-12-30）。href が " でも ' でも効くようにします。
// 古い記事には手で書かれた応募ボタンが ' で書かれていて、" しか見ない道具から漏れていました。
function clean(html) {
  let cleaned = 0;
  const out = html.replace(/href=(["'])https:\/\/studio\.nijin\.app\/recruit\/apply([^"']*)\1/g, (all, qt, qs) => {
    if (!/[?&;]article_id=/.test(qs)) return all;
    return all.replace(/((?:[?&;])(?:amp;|#038;)?article_id=)([^&"']*)/, (whole, head, val) => {
      const cut = val.replace(/(?:%7[Cc]|\|).*$/, '');
      if (cut === val) return whole;
      cleaned++;
      return head + cut;
    });
  });
  return { out, cleaned };
}

function fix(html, slug) {
  const id = encodeURIComponent(slug);
  let n = 0;
  const out = html.replace(/href="https:\/\/studio\.nijin\.app\/recruit\/apply(\?[^"]*)?"/g, (all, q) => {
    if (q && /[?&;]article_id=/.test(q)) return all;
    n++;
    if (!q) {
      return `href="${APPLY}?utm_source=recruit&amp;utm_medium=sidebar&amp;utm_campaign=sidebar_jobs&amp;utm_content=${encodeURIComponent(slug + '|sidebar')}&amp;article_id=${id}"`;
    }
    const amp = q.includes('&#038;') ? '&#038;' : '&amp;';
    return `href="${APPLY}${q}${amp}article_id=${id}"`;
  });
  return { out, n };
}

const only = process.argv.slice(2);
let files = walk(ROOT).filter(f => f.endsWith('index.html'));
if (only.length) files = only.map(s => path.join(ROOT, s, 'index.html'));
let pages = 0, links = 0, fixedPages = 0, fixedLinks = 0;
for (const f of files) {
  if (!fs.existsSync(f)) { console.error('ありません:', f); process.exitCode = 1; continue; }
  const h = fs.readFileSync(f, 'utf8');
  const c = clean(h);
  const { out, n } = fix(c.out, slugOf(f));
  if (n || c.cleaned) { fs.writeFileSync(f, out); if (n) { pages++; links += n; } if (c.cleaned) { fixedPages++; fixedLinks += c.cleaned; } }
}
console.log(`article_id を足したページ ${pages}・リンク ${links}／中身を直したページ ${fixedPages}・リンク ${fixedLinks}`);
