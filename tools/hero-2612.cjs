// 各ページのヒーロー（最初の画面）を縦長にそろえる（2026-12-08 校長）。
//   node tools/hero-2612.cjs            → site/ の全ページに当てる
//   node tools/hero-2612.cjs <スラッグ>  → そのページだけ（例：node tools/hero-2612.cjs interview-riku）
// 何度動かしても同じ結果になる（前に足した部品は <!--njh-…--> の印で見つけて、外してから足し直す）。
// 見た目は site/assets/nj-hero-2612.css。このファイルは HTML に部品を足すだけ。
//   - 全ページの <head> に nj-hero-2612.css を読みこませる
//   - 記事（題名・カテゴリ・アイキャッチ）を 1 つのヒーロー（njh）にまとめる。スタッフインタビューは写真を大きく、ほかの記事は写真をカードに
//   - ヒーローの無いページ（一覧・英語のインタビューなど）に、題名と写真のヒーローを足す
//   - 国の責任者のページ（njg-hero）とよくある質問（njf-head）に背景の写真を足す
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', 'site');
const CSS_V = '1';
const LINK = `<!--njh-l--><link rel="stylesheet" id="nj-hero-2612-css" href="/assets/nj-hero-2612.css?v=${CSS_V}"><!--/njh-l-->`;

function walk(d, o = []) {
  for (const f of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, f.name);
    if (f.isDirectory()) { if (f.name !== 'wp-content' && f.name !== 'assets' && f.name !== 'images') walk(p, o); }
    else if (f.name === 'index.html') o.push(p);
  }
  return o;
}
const strip = (h) => h.replace(/<!--njh-([a-z])-->[\s\S]*?<!--\/njh-\1-->/g, '');
const esc = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const unesc = (s) => s.replace(/&amp;/g, '&').replace(/&#0?38;/g, '&');
// 背景のぼかし用は小さい画像で足りる（srcset のいちばん小さいもの）
function smallest(imgTag) {
  const ss = (imgTag.match(/srcset="([^"]*)"/) || [])[1];
  if (ss) {
    const c = ss.split(',').map(s => s.trim().split(/\s+/)).filter(a => a[0]).map(a => [a[0], parseInt(a[1]) || 9999]).sort((a, b) => a[1] - b[1]);
    const ok = c.find(x => x[1] >= 300) || c[0];
    if (ok) return ok[0];
  }
  return (imgTag.match(/\sdata-src="([^"]*)"/) || imgTag.match(/\ssrc="([^"]*)"/) || [])[1];
}
const localUrl = (u) => u ? u.replace(/^https?:\/\/recruit\.nijin\.co\.jp/, '') : u;
const bgImg = (src, cls = 'njh__bg') => `<div class="${cls}" aria-hidden="true"><img src="${esc(unesc(src))}" alt="" decoding="async" fetchpriority="high"></div>`;

// 国の責任者のページ → その国のチームの写真（無い国はリモートで働く先生の写真）
const COUNTRY_IMG = { australia: 'au', canada: 'ca', india: 'in', kenya: 'ke', 'new-zealand': 'nz', philippines: 'ph', uk: 'uk', us: 'us', ireland: 'eu', espana: 'eu' };
function njgImage(slug) {
  const m = slug.match(/^nijin-academy-(.+?)-(country-head|director-de-pais)$/);
  const k = m && COUNTRY_IMG[m[1]];
  return k ? `/wp-content/uploads/2026/11/nj-team-${k}-hero.jpg` : '/wp-content/uploads/2026/11/nj-team-remote.jpg';
}
const FAQ_IMG = '/wp-content/uploads/2026/03/02-1024x684.jpg';
// 一覧の表紙：写真がはっきり見えるように、決めた写真を使う（ぼかさない）（2026-12-13 採用チームの依頼）
const LIST_IMG = [
  [/^category\/career-tips\/career-change(\/|$)/, '/wp-content/uploads/2026/05/採用HP-職種-17-1536x864.jpg', '58% 28%'], // 先生から転職したい：いっささん
  [/^category\/(workplace\/)?子育て中(\/|$)/, '/wp-content/uploads/2026/05/採用HP-職種-5-1536x864.jpg', '30% 30%'], // 子育て中：こばはるさん
  [/^category\/career-tips(\/|$)/, '/wp-content/uploads/2026/03/02-1024x684.jpg', '50% 45%'], // 教育キャリアコラム：みんなの集合写真
];
// もともとヒーローがあるページ（CSS だけで縦長にする）
const OWN_HERO = /class="[^"]*\b(rt2-hero|njv-hero|njg-hero|at-hero|ar-hero|as-hero|njj-hero|nijin-fv|nijin-mv|njf-head)\b|nijin-hero-slider-wrapper|class="rnx"/;

function transform(h, slug) {
  let out = strip(h);

  // 1. CSS
  out = out.replace('</head>', LINK + '</head>');

  // 2. 記事：題名＋カテゴリ＋アイキャッチ → ヒーロー
  const hs = out.indexOf('<div class="p-articleHead c-postTitle">');
  if (hs >= 0) {
    const pc = out.indexOf('<div class="post_content">', hs);
    if (pc > hs) {
      let chunk = out.slice(hs, pc);
      const fi = chunk.indexOf('<figure class="p-articleThumb">');
      const fe = fi >= 0 ? chunk.indexOf('</figure>', fi) + 9 : -1;
      const text = (fi >= 0 ? chunk.slice(0, fi) : chunk).trimEnd();
      const fig = fi >= 0 ? chunk.slice(fi, fe) : '';
      const rest = fi >= 0 ? chunk.slice(fe) : '';
      const isInterview = /href="\/category\/staff-interview\//.test(text);
      let bg = '';
      if (fig) bg = smallest(fig.match(/<img[^>]*>/)[0]);
      else bg = localUrl((out.match(/<meta property="og:image" content="([^"]*)"/) || [])[1]);
      const kind = fig ? (isInterview ? 'photo' : 'card') : 'card njh--nofig';
      const open = `<!--njh-a--><div class="njh njh--post njh--${kind}">${bg && kind !== 'photo' ? bgImg(bg) : ''}<div class="njh__in"><!--/njh-a-->`;
      const mid = `<!--njh-b--><p class="njh__more" aria-hidden="true">${/lang="(en|es)/.test(out.slice(0, 400)) ? 'SCROLL' : 'スクロールして読む'}</p></div><!--/njh-b-->`;
      const end = `<!--njh-c--></div><!--/njh-c-->`;
      chunk = open + text + mid + fig + end + rest;
      out = out.slice(0, hs) + chunk + out.slice(pc);
    }
  } else if (!OWN_HERO.test(out)) {
    // 3. ヒーローの無いページ：一覧（カテゴリ・タグ）と、英語のインタビューなど
    const m = out.match(/<h1 class="c-pageTitle"[^>]*>[\s\S]*?<\/h1>/);
    if (m) {
      const isList = /^(category|tag)\//.test(slug);
      let bg;
      if (isList) {
        const t = out.slice(m.index).match(/<img[^>]*class="c-postThumb__img[^"]*"[^>]*>/);
        bg = t ? smallest(t[0]) : null;
      } else bg = localUrl((out.match(/<meta property="og:image" content="([^"]*)"/) || [])[1]);
      const hit = isList ? LIST_IMG.find(([rx]) => rx.test(slug)) : null;
      const kind = isList ? (hit ? 'list njh--clear' : 'list') : 'page';
      const eyebrow = isList ? '' : `<p class="njh__eyebrow">NIJIN ${/^(en|es)\//.test(slug) ? (slug.startsWith('es/') ? 'Trabaja con nosotros' : 'Careers') : '採用情報'}</p>`;
      const bgHtml = hit ? `<div class="njh__bg" aria-hidden="true"><img src="${esc(hit[1])}" alt="" decoding="async" fetchpriority="high" style="object-position:${hit[2]}"></div>` : (bg ? bgImg(bg) : '');
      const open = `<!--njh-a--><div class="njh njh--${kind}">${bgHtml}<div class="njh__in">${eyebrow}<!--/njh-a-->`;
      const end = `<!--njh-b--></div></div><!--/njh-b-->`;
      out = out.slice(0, m.index) + open + m[0] + end + out.slice(m.index + m[0].length);
    }
  }

  // 4. 国の責任者：背景の写真
  out = out.replace(/<div class="njg-hero">/, (s) => s + `<!--njh-d--><img class="njh-img" src="${njgImage(slug)}" alt="" aria-hidden="true" decoding="async" fetchpriority="high"><!--/njh-d-->`);
  // 5. よくある質問：背景の写真
  out = out.replace(/<header class="njf-head">/, (s) => s + `<!--njh-e--><img class="njh-img" src="${FAQ_IMG}" alt="" aria-hidden="true" decoding="async" fetchpriority="high"><!--/njh-e-->`);
  return out;
}

const only = process.argv[2];
const files = only ? [path.join(ROOT, only, 'index.html')] : walk(ROOT);
const count = {};
let changed = 0;
for (const f of files) {
  if (!fs.existsSync(f)) { console.error('ありません: ' + f); process.exitCode = 1; continue; }
  const slug = path.relative(ROOT, path.dirname(f)).split(path.sep).join('/');
  const h = fs.readFileSync(f, 'utf8');
  const o = transform(h, slug);
  const k = (o.match(/class="njh njh--[a-z]+(?: njh--[a-z]+){0,2}/) || ['css-only'])[0].replace('class="njh ', '');
  count[k] = (count[k] || 0) + 1;
  if (o !== h) { fs.writeFileSync(f, o); changed++; }
}
console.log(`ページ ${files.length}・書きかえ ${changed}`);
console.log(count);

// 2026-12-24：題名を変えたら、X のシェアボタンに入る文も同じ題名にそろえる（tools/share-2612.cjs）。
require('child_process').execFileSync(process.execPath, [path.join(__dirname, 'share-2612.cjs'), ...process.argv.slice(2)], { stdio: 'inherit' });
