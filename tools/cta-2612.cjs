// 記事の CTA（応募への案内）を、全部の日本語の記事で同じ3つにそろえる道具（2026-12-08 校長）。
//   node tools/cta-2612.cjs            … 全部の日本語の記事を直す（何度動かしても同じ結果になる）
//   node tools/cta-2612.cjs <スラッグ>  … その記事だけ直す（新しい記事を足したときに使う）
//
// 校長の言葉（2026-12-08）：
//   「CTA がこれまで甘くて、ビジュアルが良くなかったりするので、しっかり全部変えていく」
//   「全ての記事の一番最初の CTA は NIJINアカデミー。キャッチコピーも練り上げて、いくつかパターンを作って、最終的に一番いいものに」
//   「真ん中ぐらいに社員のインタビュー記事に出会わせて、効果が高い人を3つぐらい。その人たちの記事から NIJINアカデミーに応募」
//   「株式会社NIJIN、教育問題を仕組みから解決する、みたいな感じで。それは最後でもいい」
//
// 入れるもの（どれも <!-- nj-cta2612:位置:start --> 〜 :end --> で囲む。次に動かすときは、まず囲みごと消してから入れ直す）：
//   上（top）   ：NIJINアカデミーの先生に応募。見出しは4つの案（A〜D）を assets/nj-cta-2612.js が人ごとに出し分け、
//                 応募ボタンの utm_content に案の印（top-A など）を付ける。Studio の応募の記録で、どの案から応募が来たか数えられる。
//   真ん中（mid）：社員インタビュー3人（GA4 の 9/9〜12/7 でいちばん読まれた3本：ハイジ・せれてぃー・いっさ）。
//   仕事（job） ：その記事を読む人に合う「仕事の中身」のページへ（2026-12-16 せれてぃー
//                 「記事を読んで『もっと知りたい』と思ったときに、その職種の詳細ページに飛びづらい・隠れている」）。
//                 在宅・子育ての文脈の記事 → /nijinacademy-teacher/（NIJINアカデミーの先生）
//                 転職・ビジネス・正社員・スタートアップの文脈の記事 → /employment/（株式会社NIJINの正社員）
//                 真ん中（インタビュー）のすぐ前に入れる。応募ボタンではなく「仕事の中身を見る」ボタン。
//   下（bottom）：株式会社NIJIN「教育問題を、仕組みから解決する。」エントリー・募集ポジション。
// 消すもの（前の CTA。ほかの部分はさわらない）：nj-upcta・nj-cta（上・真ん中・下）・x-cta・nj-ivcta・nj-ivcta2・nj-acad・nj-botcta と、
//   その直前にある「その CTA だけの <style>」・目印のコメント。
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', 'site');
const APPLY = 'https://studio.nijin.app/recruit/apply';
const CSS = '<link rel="stylesheet" href="/assets/nj-cta-2612.css?v=1">';
const JS = '<script defer src="/assets/nj-cta-2612.js?v=7"></script>';

// 真ん中に出す3人（GA4 の表示回数の多い順。2026-09-09〜12-07：ハイジ 487・せれてぃー 472・いっさ 456）。
// インタビューの記事の中では、その人の代わりに4番目（こばはる 353）を出す。
const PEOPLE = [
  { slug: 'interview-haiji', nick: 'ハイジ', name: '松本 真実さん', img: '/images/2026-12/haiji-avatar.jpg', before: '公立小中学校の教員を8年', now: 'メタバース担任・校舎長・広報', quote: '自分の挑戦を、子どもたちの幸せに。' },
  { slug: 'interview-seren', nick: 'せれてぃー', name: '菊地 世恋さん', img: '/wp-content/uploads/2026/08/緑-白-シンプル-副業-アイキャッチ-ブログバナー-150x150.jpg', before: '小学校の教員。5年目で退職', now: 'メタバース担任・企業連携', quote: '先生自身が挑戦し、子どもの世界を広げる。' },
  { slug: 'interview-issa', nick: 'いっさ', name: '伊佐 隆さん', img: '/wp-content/uploads/2026/05/採用HP-職種-17-150x150.jpg', before: '民間企業で働きながら（兼業）', now: '2クラスの担任・企業や自治体との共創', quote: '本業と教育の二刀流で、自分も成長できる。' },
  { slug: 'interview-kobaharu', nick: 'こばはる', name: '小林 遥さん', img: '/wp-content/uploads/2026/05/採用HP-職種-5-300x169.jpg', before: '高校・中学校・英語教室', now: '3児を育てながら在宅でメタバース担任', quote: '3人の育児も、一人ひとりへの教育も。' },
];

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const applyUrl = (slug, medium, content, job) => `${APPLY}?${job ? `job=${job}&amp;` : ''}utm_source=recruit&amp;utm_medium=${medium}&amp;utm_campaign=cta2612&amp;utm_content=${encodeURIComponent(content)}&amp;article_id=${encodeURIComponent(slug)}`;

function topBlock(slug) {
  // 見出しは案B（2026-12-21 いちばん押された案。JS が動かない人・検索エンジンにはこれが見える）。案は assets/nj-cta-2612.js の VARIANTS。
  return `<!-- nj-cta2612:top:start --><aside class="nj26 nj26-top" data-nj26="top" data-slug="${esc(slug)}" aria-label="NIJINアカデミーの先生の募集">
<img class="nj26-photo" src="/wp-content/uploads/2026/06/NIJINアカデミー-メタバース授業-768x576.jpg" alt="NIJINアカデミーのメタバースの授業" width="768" height="576" loading="lazy">
<div class="nj26-main"><p class="nj26-eyebrow">NIJINアカデミー　先生募集</p>
<p class="nj26-h" data-nj26-h>週3日から、<wbr>自宅で「担任」をもう一度。</p>
<p class="nj26-t" data-nj26-t>NIJINアカデミーは、不登校の小中学生が通うメタバースの学校。8人のクラスの担任を、フルリモート・副業OKで募集しています。</p>
<ul class="nj26-chips"><li>フルリモート</li><li>週3日から</li><li>副業・兼業OK</li><li>教員免許は不要</li></ul>
<div class="nj26-btns"><a class="nj26-btn" data-nj26-apply href="${applyUrl(slug, 'article_top', `${slug}|top-B`, 'academy-teacher')}">NIJINアカデミーの先生に応募する</a><a class="nj26-sub" href="/nijinacademy-teacher/">仕事の中身を見る →</a></div>
<p class="nj26-note">応募は約20〜30分。途中で保存して、あとから続けられます。</p></div>
</aside><!-- nj-cta2612:top:end -->`;
}

// ---- 「仕事の中身」へ案内する囲み（2026-12-16 せれてぃー）----
// どちらのページへ案内するかは、記事の題名・説明文・スラッグの言葉で決める。
//   A＝在宅・子育ての文脈 → /nijinacademy-teacher/　B＝転職・ビジネス・正社員の文脈 → /employment/
// 強い言葉は3点、弱い言葉は1点。同点なら A。どちらも0点の記事には入れない（むりに入れない）。
const JOB_A_STRONG = ['在宅', 'リモート', 'テレワーク', '自宅', '子育て', '育児', 'ママ', 'ワーママ', '主婦', '産休', '育休', '時短', '扶養', 'ダブルワーク'];
const JOB_A_WEAK = ['副業', '兼業', 'パート', '家庭', '不登校', 'フリースクール', '担任', '学童', '保育', 'すきま'];
const JOB_B_STRONG = ['正社員', 'スタートアップ', 'ベンチャー', 'ビジネス', '起業', '経営', 'マーケティング', 'エンジニア', '営業', '広報', '二刀流', '転職', '異業種', '第二新卒', '民間', '一般企業', '会社員'];
const JOB_B_WEAK = ['就職', '事業', 'キャリア', '年収', '給料', '昇給', '退職', '管理職', '面接', '職務経歴書', '志望動機', '求人', '社会人', '辞めたい', '辞める', 'やめたい', '向いてない', '休職', '復職', '働き方'];
// 子どもの現場で働く仕事の記事（放課後・支援員・スタッフなど）は、先生の案内を優先する
const JOB_A_SITE = ['放課後', '学童', 'アフタースクール', 'フリースクール', '支援員', '指導員', 'スタッフの仕事', 'スタッフ募集', '家庭教師', 'オンライン講師', '探究塾', 'マイクロスクール', '居場所'];

/** この記事に出す「仕事の中身」の案内（'A'・'B'・null）。 */
function jobVariant(slug, h) {
  // NIJIN 自身の仕事の記事・社員インタビューは、いつも NIJINアカデミーの先生の案内
  if (/^(interview|nijin)/.test(slug)) return 'A';
  const title = (h.match(/<title>([^<]*)<\/title>/) || [])[1] || '';
  const desc = (h.match(/<meta name="description" content="([^"]*)"/) || [])[1] || '';
  const t = slug + ' ' + title + ' ' + desc;
  const n = ks => ks.filter(k => t.includes(k)).length;
  // 子どもの現場の仕事の記事は、強いビジネスの言葉がないかぎり先生の案内
  if (JOB_A_SITE.some(k => t.includes(k)) && !n(JOB_B_STRONG)) return 'A';
  const a = 3 * n(JOB_A_STRONG) + n(JOB_A_WEAK), b = 3 * n(JOB_B_STRONG) + n(JOB_B_WEAK);
  if (!a && !b) return null;
  return a >= b ? 'A' : 'B';
}

const JOBS = {
  A: {
    label: 'NIJINアカデミーの先生の仕事',
    href: '/nijinacademy-teacher/',
    img: '/images/2026-12/kyouin-menkyo-zaitaku-work-rw1.jpg',
    alt: '自宅からオンラインで授業をする先生',
    w: 1200, h: 675,
    eyebrow: 'NIJINアカデミーの先生　仕事の中身',
    head: '自宅から、<wbr>8人のクラスの担任を。',
    text: '一日の流れ、必要な時間帯、報酬の目安、選考の進み方まで。先生の仕事の中身を、1ページにまとめています。',
    chips: ['一日の流れ', '必要な時間帯', '報酬の目安', '選考の進み方'],
    btn: '先生の仕事の中身を見る',
    note: '読むのに5分ほど。応募の前に、仕事の中身だけ見られます。',
  },
  B: {
    label: '株式会社NIJINの正社員の仕事',
    href: '/employment/',
    img: '/wp-content/uploads/2026/10/edu-startup-tenshoku-small-office-standing-desk-tablet-morning.jpg',
    alt: 'オフィスでパソコンに向かって働く人たち',
    w: 1024, h: 576,
    eyebrow: '株式会社NIJIN　正社員募集',
    head: '教えて、つくる。<wbr>教育とビジネスの二刀流。',
    text: '子どもの担任をしながら、事業づくり・企業連携・広報にも関わる正社員の仕事です。一日の流れと条件を、1ページにまとめています。',
    chips: ['年収400万〜1,000万円', '東京駅周辺に出社', 'フレックス（1日8時間）', '2027年4月入社'],
    btn: '正社員の仕事の中身を見る',
    note: '読むのに5分ほど。応募の前に、仕事の中身だけ見られます。',
  },
};

function jobBlock(slug, v) {
  const j = JOBS[v];
  const chips = j.chips.map(c => `<li>${esc(c)}</li>`).join('');
  return `<!-- nj-cta2612:job:start --><aside class="nj26 nj26-top nj26-job" data-nj26="job" data-slug="${esc(slug)}" aria-label="${esc(j.label)}">
<img class="nj26-photo" src="${j.img}" alt="${esc(j.alt)}" width="${j.w}" height="${j.h}" loading="lazy">
<div class="nj26-main"><p class="nj26-eyebrow">${esc(j.eyebrow)}</p>
<p class="nj26-h">${j.head}</p>
<p class="nj26-t">${esc(j.text)}</p>
<ul class="nj26-chips">${chips}</ul>
<div class="nj26-btns"><a class="nj26-btn" href="${j.href}">${esc(j.btn)}</a><a class="nj26-sub" href="/positions/">ほかの募集も見る →</a></div>
<p class="nj26-note">${esc(j.note)}</p></div>
</aside><!-- nj-cta2612:job:end -->`;
}

function midBlock(slug) {
  const people = PEOPLE.filter(p => p.slug !== slug).slice(0, 3);
  const cards = people.map(p => `<li class="nj26-card"><a href="/${p.slug}/" data-nj26-iv="${p.slug}"><img src="${esc(p.img)}" alt="${esc(p.nick)}（${esc(p.name)}）" width="72" height="72" loading="lazy"><span class="nj26-card-b"><span class="nj26-card-q">${esc(p.quote)}</span><span class="nj26-card-n">${esc(p.nick)}<small>${esc(p.name)}</small></span><span class="nj26-card-m">前職：${esc(p.before)}<br>いま：${esc(p.now)}</span><span class="nj26-card-l">インタビューを読む →</span></span></a></li>`).join('');
  return `<!-- nj-cta2612:mid:start --><aside class="nj26 nj26-mid" data-nj26="mid" data-slug="${esc(slug)}" aria-label="NIJINで働く先生のインタビュー">
<p class="nj26-eyebrow">先生たちの、次の一歩</p>
<p class="nj26-h">学校を離れて、<wbr>いまNIJINアカデミーで担任をしている人たち</p>
<ul class="nj26-cards">${cards}</ul>
<div class="nj26-btns"><a class="nj26-btn nj26-btn-o" href="${applyUrl(slug, 'article_middle', `${slug}|mid`, 'academy-teacher')}">同じ働き方に応募する</a></div>
</aside><!-- nj-cta2612:mid:end -->`;
}

function bottomBlock(slug) {
  return `<!-- nj-cta2612:bottom:start --><aside class="nj26 nj26-bottom" data-nj26="bottom" data-slug="${esc(slug)}" aria-label="株式会社NIJINの採用">
<p class="nj26-eyebrow">株式会社NIJIN　採用情報</p>
<p class="nj26-h">教育問題を、<wbr>仕組みから解決する。</p>
<p class="nj26-t">不登校・地域の格差・先生の働き方。学校だけでは解けない教育の課題に、仕組みで取り組む教育スタートアップです。</p>
<ul class="nj26-points"><li><b>仕組みで解く</b>不登校の子のための学校を、オンラインと全国60以上の教室でつくっています。</li><li><b>どこからでも</b>メタバースとオンラインの学校なので、全国・海外から働けます。</li><li><b>先生のまま、ビジネスも</b>授業に加えて、企業連携・広報・事業づくりにも関われます。</li></ul>
<div class="nj26-btns"><a class="nj26-btn" href="${applyUrl(slug, 'article_bottom', `${slug}|bottom`, '')}">エントリーする</a><a class="nj26-sub" href="/positions/">募集ポジションを見る →</a></div>
</aside><!-- nj-cta2612:bottom:end -->`;
}

// ---- HTML の中の1つの要素の終わりを探す（同じ名前のタグの入れ子を数える） ----
function elementEnd(h, start, tag) {
  const re = new RegExp(`<(/?)${tag}\\b[^>]*>`, 'gi'); re.lastIndex = start;
  let depth = 0, m;
  while ((m = re.exec(h))) { if (m[1]) { depth--; if (depth === 0) return re.lastIndex; } else if (!m[0].endsWith('/>')) depth++; }
  return -1;
}
const OLD = ['nj-upcta', 'nj-cta', 'x-cta', 'nj-ivcta', 'nj-ivcta2', 'nj-acad', 'nj-botcta', 'nj-cta3'];
// 名前がありふれた古い CTA（cta・cta-mini など）は、応募・募集のページへのリンクを含むときだけ消す（12/8 の別案 tools/cta3.cjs の一覧を引きつぐ）
const OLD_IF_RECRUIT = ['cta', 'cta-mini', 'nj-cta-inline', 'nj-rv-cta', 'info-cta', 'sd-cta', 'mid-cta', 'nj-rw-cta', 'first-cta', 'ay-cta', 'hn-cta', 'sc-cta', 'yk-cta', 'nk-cta', 'cta-early', 'njtc-cta-box'];
const RECRUIT_LINK = /studio\.nijin\.app\/recruit\/apply|href="(?:https:\/\/(?:recruit\.)?nijin\.co\.jp(?:\/recruit)?)?\/(?:positions|nijinacademy-teacher|nijinacademy-real|freeschool-kyoshitsucho-boshu|employment|engineer)?\/?(?:\?[^"]*)?"/;
const oldRe = new RegExp(`<(div|aside|section)\\b[^>]*class="(${[...OLD, ...OLD_IF_RECRUIT].join('|')})(?:[ "])[^>]*>`, 'g');

/** 前の CTA を消す。消した場所（文字の位置）と、どれだったか（上・真ん中・下）を返す。 */
function removeOld(h) {
  const spots = [];
  for (;;) {
    oldRe.lastIndex = 0; let m, e;
    while ((m = oldRe.exec(h))) {
      e = elementEnd(h, m.index, m[1]); if (e < 0) throw new Error('終わりのタグが見つからない：' + m[0]);
      if (OLD.includes(m[2]) || RECRUIT_LINK.test(h.slice(m.index, e))) break;
    }
    if (!m) break;
    let s = m.index;
    const cls = m[0].match(/class="([^"]+)"/)[1], base = m[2];
    // 直後の目印のコメント
    const after = h.slice(e).match(/^\s*<!--\s*[a-z0-9-]+:end\s*-->/); if (after) e += after[0].length;
    // 直前の目印のコメントと、その CTA だけの <style>
    for (;;) {
      const before = h.slice(0, s);
      const c = before.match(/<!--\s*[a-z0-9-]+:start\s*-->\s*$/); if (c) { s -= c[0].length; continue; }
      const st = before.match(/<style[^>]*>([^<]*)<\/style>\s*$/);
      if (st) { const classes = [...st[1].matchAll(/\.([a-z][\w-]*)/gi)].map(x => x[1]); if (classes.length && classes.every(x => x.startsWith(base))) { s -= st[0].length; continue; } }
      break;
    }
    const where = /nj-cta-middle|nj-cta3--mid/.test(cls) ? 'mid' : /nj-cta-bottom|x-final|nj-botcta|nj-cta3--bottom/.test(cls) ? 'bottom' : /nj-cta-top|nj-upcta|nj-cta3--top/.test(cls) ? 'top' : 'other';
    spots.push(where);
    h = h.slice(0, s) + `\u0001O:${where}\u0001` + h.slice(e);
  }
  return { h, spots };
}

function fixPage(file, slug) {
  let h = fs.readFileSync(file, 'utf8');
  const before = h;
  const ps = h.indexOf('<div class="post_content">'); if (ps < 0) return 'skip:本文なし';
  const pe = elementEnd(h, ps, 'div'); if (pe < 0) return 'skip:本文の終わりなし';
  const head = h.slice(0, ps), tail = h.slice(pe);
  let body = h.slice(ps, pe);
  // 前にこの道具で入れたものを消し、その場所を覚える（もう一度動かしても同じ場所に入る）
  // 消した場所には目印の文字（\u0001M:上など）をいったん置き、ほかの部分を消し終えてから場所を数える（消すたびに場所がずれないように）
  body = body.replace(/<!-- nj-cta2612:job:start -->[\s\S]*?<!-- nj-cta2612:job:end -->/g, ''); // 「仕事の中身」はいつも真ん中の前に入れ直すので、場所は覚えない
  body = body.replace(/<!-- nj-cta2612:(top|mid|bottom):start -->[\s\S]*?<!-- nj-cta2612:\1:end -->/g, (_, w) => `\u0001M:${w}\u0001`);
  const r = removeOld(body); body = r.h;
  body = body.replace(/<!--\s*nj-upcta:(?:start|end)\s*-->\n?/g, ''); // 中身のない目印だけ残ったもの
  const mine = [], olds = [];
  body = body.replace(/\u0001([MO]):(top|mid|bottom|other)\u0001/g, (all, k, w, off, str) => {
    const at = off - (str.slice(0, off).match(/\u0001[MO]:(?:top|mid|bottom|other)\u0001/g) || []).join('').length;
    (k === 'M' ? mine : olds).push({ where: w, at });
    return '';
  });
  const firstSpot = w => ((mine.length ? mine : olds).find(x => x.where === w) || {}).at;
  // 上：前の上の CTA の場所 → なければ最初の h2 の前 → なければ本文の頭
  const h2s = [...body.matchAll(/<h2\b/g)].map(m => m.index);
  let top = firstSpot('top'); if (top === undefined) top = h2s.length ? h2s[0] : body.indexOf('>') + 1;
  // 真ん中：前の真ん中の CTA の場所 → なければ真ん中あたりの h2 の前（h2 が3つ以上のとき）
  let mid = firstSpot('mid'); if (mid === undefined && h2s.length >= 3) mid = h2s[Math.floor(h2s.length / 2)];
  // 見出しが少ない記事：上と終わりのまん中にいちばん近い h2・h3 の前（なければ段落の終わりのあと）
  if (mid === undefined) {
    const end = body.length - '</div>'.length, half = (top + end) / 2;
    // 本文のいちばん外側の要素の頭だけを候補にする（囲みの中に入らないように）
    const outer = [], VOID = /^(img|br|hr|input|meta|link|source|wbr|col|embed|area|track|param)$/i;
    let depth = 0;
    for (const m of body.matchAll(/<!--[\s\S]*?-->|<(\/?)([a-z][a-z0-9]*)\b[^>]*?(\/?)>/gi)) {
      if (!m[2]) continue;
      if (m[1]) { depth--; continue; }
      if (depth === 1) outer.push({ at: m.index, tag: m[2].toLowerCase() });
      if (!VOID.test(m[2]) && !m[3]) depth++;
    }
    const inRange = x => x.at > top + 200 && x.at < end - 200;
    let cands = outer.filter(x => inRange(x) && /^h[23]$/.test(x.tag)).map(x => x.at);
    if (!cands.length) cands = outer.filter(inRange).map(x => x.at);
    if (cands.length) mid = cands.reduce((a, b) => Math.abs(b - half) < Math.abs(a - half) ? b : a);
  }
  // 下：いつも本文の終わり（閉じタグの前）。前の下の CTA は記事の途中にあることもあったので、その場所は使わない。
  const bottom = body.length - '</div>'.length;
  const hasMid = mid !== undefined && mid > top;
  const jv = jobVariant(slug, h); // 「仕事の中身」の案内（A＝先生・B＝正社員・null＝入れない）
  const ins = [
    { at: top, html: topBlock(slug) },
    ...(hasMid ? [{ at: mid, html: midBlock(slug) }] : []),
    ...(jv && hasMid ? [{ at: mid, html: jobBlock(slug, jv) }] : []),
    { at: Math.max(bottom, top), html: bottomBlock(slug) },
  ].sort((a, b) => b.at - a.at);
  for (const x of ins) body = body.slice(0, x.at) + x.html + body.slice(x.at);
  h = head + body + tail;
  h = h.replace(/<link[^>]*id="nj-cta3-css"[^>]*><script[^>]*id="nj-cta3-js"[^>]*><\/script>\n?/, ''); // 12/8 の別案（nj-cta3）の読みこみを外す
  if (!h.includes('/assets/nj-cta-2612.css')) h = h.replace('</head>', `${CSS}\n${JS}\n</head>`);
  if (h === before) return 'same';
  fs.writeFileSync(file, h);
  return `ok:消した${r.spots.length}・真ん中${hasMid ? 'あり' : 'なし'}・仕事の中身${jv && hasMid ? jv : 'なし'}`;
}

// 記事（投稿）かどうかは、WordPress から写したときの印 post_type":"post" で見る（固定ページ・一覧は直さない）。
function isJapanesePost(h) { return /<html lang="ja"/.test(h) && /post_type":"post"/.test(h); }

const only = process.argv[2];
const dirs = only ? [only] : fs.readdirSync(ROOT).filter(d => fs.existsSync(path.join(ROOT, d, 'index.html')));
const tally = {};
for (const d of dirs) {
  const f = path.join(ROOT, d, 'index.html');
  const h = fs.readFileSync(f, 'utf8');
  if (!isJapanesePost(h)) { tally['日本語の記事でない'] = (tally['日本語の記事でない'] || 0) + 1; continue; }
  const res = fixPage(f, d); const k = res.split(':')[0];
  tally[k] = (tally[k] || 0) + 1;
  if (only || k === 'skip') console.log(d, res);
}
console.log(tally);
// 2026-12-17：CTA を入れた記事には、監修の人（採用チーム4人）と会社の構造化データも必ずそろえる（tools/author-2612.cjs）。
require('child_process').execFileSync(process.execPath, [require('path').join(__dirname, 'author-2612.cjs'), ...process.argv.slice(2)], { stdio: 'inherit' });
// 2026-12-28（ぞの）：どの記事から応募が来たか数えられるように、応募リンクの article_id の付け忘れを必ず直す（tools/applyid-2612.cjs）。
require('child_process').execFileSync(process.execPath, [require('path').join(__dirname, 'applyid-2612.cjs'), ...process.argv.slice(2)], { stdio: 'inherit' });
