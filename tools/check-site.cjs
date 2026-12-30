// 公開の前に必ず通すチェック。1つでも「だめ」があれば、終了コード 1 で止まります。
//   node tools/check-site.cjs
// 見ること：
//   - サイトの中のリンク・画像・CSS・JS が、ファイルとしてあるか（無い＝リンク切れ）
//   - 古い住所（nijin.co.jp/recruit・WordPress の API）が残っていないか
//   - どのページにも <title> と canonical（recruit.nijin.co.jp の同じページ）があるか
//   - hreflang（日本語・英語・スペイン語の対応）の行き先があるか
//   - PR のぶつかりの印（<<<<<<< など）が残っていないか
//   - 応募リンクに article_id（どのページから応募したかの印）が付いているか
//   - 題名の頭の言葉が、決まり17番のとおりか（3本の役割分担が上書きされていないか）
//   - 新しい年度が出たのに、古い統計の数字が残っていないか
const fs = require('fs'), path = require('path');

// ───────────────────────────────────────────────────────────
// 【1】題名の頭の言葉（CLAUDE.md 17番）
//
// 下の3本は、検索での役割を分けるため、題名の頭の言葉が決まっています。
// 同じ言葉で始まる記事が2本あると、どちらも6〜7位で止まってしまいます
// （2026-12-21 せれてぃー）。実際に 12/24 の一括処理で上書きされて、
// 26日間だれも気づきませんでした。そのため、ここで見張ります。
//
// ★題名を変えたいときは、先に採用のリーダーに一声かけてから、
//   この表と CLAUDE.md 17番の両方を直してください。
// ★新しく「役割を決めた記事」が増えたら、ここに1行足してください。
const TITLE_HEADS = {
  '/teacher-career-outside-school/': '教育関係の仕事',
  '/kyouinnkeikennoikaserusigoto/': '教員経験を活かせる仕事',
  '/education-jobs-other-than-teacher/': '資格なしで教育に関わる仕事',
};

// ───────────────────────────────────────────────────────────
// 【2】古くなった統計の数字
//
// 新しい年度の調査が出たのに古い数字が残っていると、「過去最多」などが
// 事実と違ってしまいます（2026-12-28 に、不登校の数字が50ページで
// 古いままなのが見つかりました）。
//
// ★新しい調査が出たら、ここに「古い数字」を1つ足してください。
// ★わざと残すページ（前年との比較・年度つきのグラフ・年度の列がある表など）は
//   「残してよいページ」に住所を書いてください。書いていないページに
//   その数字があると「だめ」になります。
const OLD_NUMBERS = [
  {
    数字: '353,970',
    なにの数字か: '令和6年度の不登校（小・中学校のみ）。令和7年度は357,708人、特別支援学校（小・中学部）を合わせると359,424人（前年度355,401人）',
    残してよいページ: [
      '/aichi-nagoya-kyoin-tenshoku/',   // 愛知県・名古屋市・全国を並べた表。令和7年度の都道府県別データがまだ無い
      '/edu-startup-tenshoku/',          // 令和3〜7年度の移り変わりを見せる棒グラフの、令和6年度の棒
      '/freeschool-shukyaku/',           // 列の見出しが「令和6年度の結果」の表
      '/freeschool-shusseki-atsukai/',   // 同上
      '/futoko-ibasho-zukuri/',          // 「ひとつ前の令和6年度は…」と年度つきで前年と比べている
      '/futoukou-nicchu-juku-ibasho/',   // 表の「前の年度」の列
      '/jiki-gakushu-shidou-youryou/',   // 年度つきで前年と比べている
      '/juku-freeschool-heisetsu/',      // 棒グラフの令和6年度の棒
      '/juku-shinki-jigyo/',             // 列の見出しが「令和6年度の結果」の表
    ],
  },
];

const ROOT = path.join(__dirname, '..', 'site');
const HOST = 'https://recruit.nijin.co.jp';
const redirects = fs.readFileSync(path.join(__dirname, '..', 'nginx', 'redirects.conf'), 'utf8');
const redirectFrom = new Set([...redirects.matchAll(/^\s+"(\/[^"]*)"\s+"[^"]+";/gm)].map(m => m[1]));

// 題名の中の &amp; などを、ふつうの文字にもどす（頭の言葉をくらべるため）
function unescapeHtml(t) {
  return t.replace(/&#x([0-9a-f]+);/gi, (_, c) => String.fromCodePoint(parseInt(c, 16)))
          .replace(/&#(\d+);/g, (_, c) => String.fromCodePoint(+c))
          .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"')
          .replace(/&#39;|&apos;/g, "'").replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&');
}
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
  // 決まり17番：題名の頭の言葉（上の TITLE_HEADS）
  const titleText = unescapeHtml(((h.match(/<title>([^<]*)<\/title>/) || [])[1] || '').trim());
  if (titleText) {
    const mustStart = TITLE_HEADS[pagePath];
    if (mustStart && !titleText.startsWith(mustStart)) {
      add('題名の頭の言葉が決まりと違う（CLAUDE.md 17番）', rel, `「${mustStart}」で始めてください／今：「${titleText.slice(0, 30)}」`);
    }
    // 自分のものではない「役割の言葉」で始まっていないか（ほかの記事と競合する）
    for (const [owner, word] of Object.entries(TITLE_HEADS)) {
      if (owner !== pagePath && titleText.startsWith(word)) {
        add('ほかの記事の題名の言葉で始まっている（CLAUDE.md 17番）', rel, `「${word}」で始めてよいのは ${owner} だけです`);
      }
    }
  }
  // 古くなった統計の数字（上の OLD_NUMBERS）
  for (const n of OLD_NUMBERS) {
    if (!h.includes(n.数字)) continue;
    if (n.残してよいページ.includes(pagePath)) continue;
    add('古い統計の数字が残っている', rel, `${n.数字}（${n.なにの数字か}）`);
  }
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
  // 印は「有るか」だけでなく「中身が正しいか」も見る（2026-12-30 せれてぃー）。
  // 募集要項のページの応募ボタンに article_id=employment%7Cother のような値が 435本 残っていて、
  // Studio 側で記事を照合できていませんでした。スラッグ以外の字が入っていたら「だめ」にします。
  for (const m of h.matchAll(/href=(["'])https:\/\/studio\.nijin\.app\/recruit\/apply([^"']*)\1/g)) {
    const v = (m[2].match(/[?&;](?:amp;|#038;)?article_id=([^&"']*)/) || [])[1];
    if (!v) continue;
    let d = v; try { d = decodeURIComponent(v); } catch {}
    // カテゴリのスラッグには日本語が入る（category/子育て中 など）ので、字の種類では見ない。
    // 壊れ方は「|」から後ろに職種の名前の作りかけが付くこと。これだけを「だめ」にします。
    if (/[|\s]/.test(d)) add('応募リンクの article_id の中身が正しくない（node tools/applyid-2612.cjs で直る）', rel, d);
  }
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
