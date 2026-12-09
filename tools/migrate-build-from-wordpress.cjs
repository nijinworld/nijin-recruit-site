// WordPress から書き出した採用サイトの HTML を、recruit.nijin.co.jp の静的サイトに作り変える（1回だけ使う移しかえの道具）。
// 使い方: node build.cjs <書き出したhtmlのフォルダ> <画像などのフォルダ> <png-to-jpg.json> <出力フォルダ>
const fs = require('fs'), path = require('path');
const [HTML, ASSETS, MAPFILE, OUT] = process.argv.slice(2);
const OLD = 'https://nijin.co.jp/recruit', NEW = 'https://recruit.nijin.co.jp', HOST = 'recruit.nijin.co.jp';
const pngMap = JSON.parse(fs.readFileSync(MAPFILE, 'utf8'));
const report = { pages: 0, patched: {}, leftovers: {} };
const count = (k, n = 1) => { report.patched[k] = (report.patched[k] || 0) + n; };

function walk(d, o = []) { for (const f of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, f.name); f.isDirectory() ? walk(p, o) : o.push(p); } return o; }
function rep(s, from, to, key) { if (!s.includes(from)) return s; count(key, s.split(from).length - 1); return s.split(from).join(to); }
function reRep(s, re, to, key) {
  const n = (s.match(re) || []).length;
  if (!n) return s;
  count(key, n);
  return s.replace(re, to); // to が文字のときは $1 などの置き換えもきく
}

// 画像の PNG→JPG（生の文字・%エンコード（大文字・小文字）の3通り）
const pngPairs = [];
for (const [from, to] of Object.entries(pngMap)) {
  const enc = encodeURI(from), encTo = encodeURI(to);
  pngPairs.push([from, to]);
  // 構造化データ（JSON-LD）の中は「\/」の形。ここも置きかえないと、記事の画像が 404 のままになる（2026-12-09：137 枚）
  pngPairs.push([from.split('/').join('\\/'), to.split('/').join('\\/')]);
  if (enc !== from) { pngPairs.push([enc, encTo]); pngPairs.push([enc.replace(/%[0-9A-F]{2}/g, m => m.toLowerCase()), encTo.replace(/%[0-9A-F]{2}/g, m => m.toLowerCase())]); }
}
pngPairs.sort((a, b) => b[0].length - a[0].length); // 長い名前から（-300x200.png などの取り違えを防ぐ）

// ごみ箱に入れた記事（2026-12-07 に WordPress の管理画面で確かめた。どれも今のサイトで 404）
const TRASHED = ['career-kyouiku-shakaijin-koushi', 'freelance-kyoushi', 'kaishain-startup-kengyou', 'kyouiku-customer-success', 'kyouiku-gyoukai-eigyou-kitsui', 'kyouiku-gyoukai-shokumu-keirekisho', 'kyouiku-gyoukai-tenshoku-muzukashii', 'kyouin-kara-jinji', 'kyouin-shakaijin-keiken-nai', 'kyouin-tenshoku-seikourei', 'minkan-kara-kyouiku-modoru', 'minkanjin-kouchou', 'school-manager', 'shakai-kouken-fukugyou', 'tokubetsu-menkyojo-shakaijin'];
const DEAD_LINK = new RegExp('<a\\b[^>]*href="/(?:' + TRASHED.join('|') + ')/?(#[^"]*)?"[^>]*>([\\s\\S]*?)</a>', 'g');
function transform(h) {
  // 1) 住所を新しいドメインへ（ふつう・JSON の \/ ・%エンコード・末尾スラッシュなし）
  h = rep(h, OLD + '/', NEW + '/', 'url');
  h = rep(h, 'https:\\/\\/nijin.co.jp\\/recruit\\/', 'https:\\/\\/recruit.nijin.co.jp\\/', 'url-json');
  h = reRep(h, /https%3A%2F%2Fnijin\.co\.jp%2Frecruit%2F/gi, 'https%3A%2F%2Frecruit.nijin.co.jp%2F', 'url-encoded');
  h = reRep(h, /https:\/\/nijin\.co\.jp\/recruit(?=["'#?\s<])/g, NEW + '/', 'url-noslash');
  h = rep(h, '//nijin.co.jp/recruit/', '//recruit.nijin.co.jp/', 'url-protocol-relative');

  // 1b) もとの記事にあった「画像の住所が2つつながった」こわれた住所（…jpghttps://…jpg）を1つに
  h = reRep(h, /(\.(?:jpe?g|png|webp))https?:\/\/[^"'\s,]+?\.(?:jpe?g|png|webp)/g, '$1', 'broken-double-url');
  // 2) 画像 PNG→JPG
  for (const [a, b] of pngPairs) if (h.includes(a)) h = rep(h, a, b, 'png-to-jpg');

  // 3) WordPress だけのもの（API・フィード・短縮URL・編集用・問い合わせフォームの部品）を外す
  h = reRep(h, /<link rel="https:\/\/api\.w\.org\/"[^>]*>\s*/g, '', 'rm-api-link');
  h = reRep(h, /<link rel="alternate"[^>]*type="application\/(json|rss\+xml|json\+oembed)"[^>]*>\s*/g, '', 'rm-alt-feed');
  h = reRep(h, /<link rel="alternate"[^>]*type="text\/xml\+oembed"[^>]*>\s*/g, '', 'rm-oembed');
  h = reRep(h, /<link rel=['"](EditURI|shortlink|pingback)['"][^>]*>\s*/g, '', 'rm-wp-link');
  h = reRep(h, /<meta name="generator"[^>]*>\s*/g, '', 'rm-generator');
  h = reRep(h, /<link[^>]+id=['"]contact-form-7-css['"][^>]*>\s*/g, '', 'rm-cf7-css');
  h = reRep(h, /<script[^>]+id=['"](contact-form-7|swv|googlesitekit-events-provider-contact-form-7)[^'"]*['"][^>]*>[\s\S]*?<\/script>\s*/g, '', 'rm-cf7-js');
  // 4) テーマの設定（swellVars）の WordPress 向けの住所：API・ajax を使わない設定にする
  h = reRep(h, /"restUrl":"[^"]*"/g, '"restUrl":""', 'swell-rest');
  h = reRep(h, /"ajaxUrl":"[^"]*"/g, '"ajaxUrl":""', 'swell-ajax');
  h = reRep(h, /"usePvCount":"1"/g, '"usePvCount":""', 'swell-pv');
  h = reRep(h, /"ajaxNonce":"[^"]*"/g, '"ajaxNonce":""', 'swell-nonce');

  // 5) サイト内検索：WordPress の検索の代わりに Google のサイト内検索へ
  h = reRep(h, /(<form[^>]*class="c-searchForm"[^>]*action=")https:\/\/recruit\.nijin\.co\.jp\/("[^>]*>)/g, (m, a, b) => a + 'https://www.google.com/search' + b + '<input type="hidden" name="as_sitesearch" value="' + HOST + '">', 'search-form');
  h = reRep(h, /(<input[^>]*class="c-searchForm__s[^"]*"[^>]*name=")s(")/g, '$1q$2', 'search-input');
  h = reRep(h, /(<input[^>]*name=")s("[^>]*class="c-searchForm__s)/g, '$1q$2', 'search-input2');

  // 6) ページの中のスクリプトが「/recruit/」の道を前提にしているところを、新しい住所でも同じに動くようにする
  h = rep(h, '/\\/recruit\\/(en|es)\\//.test(location.pathname)', '/^\\/(en|es)\\//.test(location.pathname)', 'js-lang-hide');
  h = rep(h, "if(w.location.hostname!=='nijin.co.jp')return;", "if(w.location.hostname!=='nijin.co.jp'&&w.location.hostname!=='" + HOST + "')return;", 'js-cv-host');
  h = rep(h, "from.hostname!=='nijin.co.jp'||!recruitPath(from.pathname)", "!(from.hostname==='" + HOST + "'||(from.hostname==='nijin.co.jp'&&recruitPath(from.pathname)))", 'js-cv-decorate');
  h = rep(h, 'if(rules.recruitPath(w.location.pathname)){', "if(w.location.hostname==='" + HOST + "'||rules.recruitPath(w.location.pathname)){", 'js-cv-scan');
  // 応募の記録（article_id）は、これまでと同じ「/recruit/…」の形で残す（Studio の集計が続くように）
  h = rep(h, 'var p = location.pathname;', "var p = (location.hostname === '" + HOST + "' ? '/recruit' : '') + location.pathname;", 'js-article-id');
  h = reRep(h, /'\/recruit\/'(\s*:\s*'ja')/g, "'/'$1", 'js-lang-ja');
  h = reRep(h, /'\/recruit\/(en|es)\/'(\s*:)/g, "'/$1/'$2", 'js-lang-enes');
  // WordPress の API を読んでいた部品は、静的な JSON（site/data/…）を読む
  h = rep(h, "fetch('/recruit/wp-json/wp/v2/posts?categories='+D.cat+amp+'per_page=8'+amp+'_fields=id,link,title')", "fetch('/data/category-posts/'+D.cat+'.json')", 'js-catposts');
  h = rep(h, "const origin = 'https://nijin.co.jp';\n  const api = origin + '/recruit/wp-json/wp/v2/';", "const origin = location.origin;\n  const api = '/data/staff/';", 'js-staff-api');
  h = rep(h, "fetch(api + endpoint + '?' + query,", "fetch(api + endpoint + '.json',", 'js-staff-fetch');
  h = rep(h, "!destination.pathname.startsWith('/recruit/')", "!destination.pathname.startsWith('/')", 'js-staff-path');
  // 英語・スペイン語のページのスクリプト（メニューの書きかえ・英語のインタビューだけを見せる）
  h = rep(h, "url.hostname === 'nijin.co.jp' && url.pathname === '/recruit/positions/'", "((url.hostname === 'nijin.co.jp' && url.pathname === '/recruit/positions/') || (url.origin === window.location.origin && url.pathname === '/positions/'))", 'js-en-positions');
  h = reRep(h, /'\/recruit\/(en|es)\/staff\/'/g, "'/$1/staff/'", 'js-staff-lang');
  h = reRep(h, /indexOf\('\/recruit\/(en|es)\/'\)/g, "indexOf('/$1/')", 'js-path-lang');
  // 本文の中の「nijin.co.jp/recruit」という文字（リンクの文字）
  h = rep(h, 'nijin.co.jp/recruit/', 'recruit.nijin.co.jp/', 'text-url');
  // 先読みのルール（speculationrules）
  h = reRep(h, /"\/recruit\/\*"/g, '"/*"', 'spec');
  h = reRep(h, /"\/recruit\/(wp-[^"]*|\*\\\\\?\(\.\+\))"/g, '"/$1"', 'spec2');

  // 7) 同じサイトの中のリンク・画像は「/」から始まる形に（確認用の住所でも動くように）。canonical・hreflang・OGP・構造化データは絶対の住所のまま
  h = h.replace(/<(a|img|script|source|iframe|video|audio|form|link)\b[^>]*>/g, tag => {
    if (/^<link\b/.test(tag) && /rel=["'](canonical|alternate)["']/.test(tag)) return tag;
    return tag.replace(/\b(href|src|srcset|data-src|data-srcset|poster|action)=(["'])([^"']*)\2/g, (m, attr, q, val) => {
      // もとのサイトの「/recruit/…」（同じサイトの中へのリンク）は「/…」に
      if (/^\/recruit(\/|$)/.test(val)) { count('root-relative'); val = val.replace(/^\/recruit\/?/, '/'); m = attr + '=' + q + val + q; }
      if (!val.includes(NEW + '/')) return m;
      count('relative');
      return attr + '=' + q + val.split(NEW + '/').join('/') + q;
    });
  });
  h = reRep(h, /url\((["']?)https:\/\/recruit\.nijin\.co\.jp\//g, 'url($1/', 'relative-css');
  // 8) WordPress でごみ箱に入れた（消した）記事へのリンクは、文字だけ残してリンクを外す（今のサイトでも 404 になっている）
  h = reRep(h, DEAD_LINK, '$2', 'unlink-trashed');
  return h;
}

const files = walk(HTML).filter(f => f.endsWith('.html'));
for (const f of files) {
  let rel = path.relative(HTML, f).split(path.sep).join('/');
  if (rel === 'index/index.html') rel = 'index.html';
  const out = path.join(OUT, rel);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  const h = transform(fs.readFileSync(f, 'utf8'));
  fs.writeFileSync(out, h);
  report.pages++;
  for (const [k, re] of Object.entries({ 'old-domain': /nijin\.co\.jp\/recruit/g, 'old-domain-json': /nijin\.co\.jp\\\/recruit/g, 'wp-json': /wp-json/g, 'admin-ajax': /admin-ajax/g })) {
    const n = (h.match(re) || []).length; if (n) { report.leftovers[k] = report.leftovers[k] || { n: 0, files: [] }; report.leftovers[k].n += n; if (report.leftovers[k].files.length < 5) report.leftovers[k].files.push(rel); }
  }
}
// 画像・CSS・JS をそのまま写す（CSS の中の住所も直す）
let copied = 0;
for (const f of walk(ASSETS)) {
  const rel = path.relative(ASSETS, f);
  const out = path.join(OUT, rel);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  if (/\.(css|js)$/i.test(f)) { let t = fs.readFileSync(f, 'utf8'); t = t.split(OLD + '/').join('/'); fs.writeFileSync(out, t); }
  else fs.copyFileSync(f, out);
  copied++;
}
report.assets = copied;
console.log(JSON.stringify(report, null, 1));
