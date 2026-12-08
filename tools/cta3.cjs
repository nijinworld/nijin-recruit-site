// 日本語の記事の CTA を「上・中・下の3つ」にそろえる（2026-12-08 校長）。
// これまで記事ごとにばらばらだった応募・募集の CTA（nj-cta・nj-upcta・cta・cta-mini など20種類以上）を外し、
// 同じ見た目・同じ計測の3つ（.nj-cta3--top / --mid / --bottom）を入れ直す。何度走らせても同じ結果になる。
// 見た目：site/assets/nj-cta3.css　計測（GA4 の cta_view_<位置>・cta_click_<位置>）：site/assets/nj-cta3.js
// 使い方：node tools/cta3.cjs [--dry]
const fs = require("fs");
const path = require("path");

const SITE = path.join(__dirname, "..", "site");
const DRY = process.argv.includes("--dry");
const APPLY = "https://studio.nijin.app/recruit/apply";
const CAMPAIGN = "cta3_202612";

// 外す CTA の入れ物（いちばん外側のクラス名）。応募・募集のページへのリンクを含むときだけ外す。
const OLD = new Set(["nj-cta", "cta", "cta-mini", "nj-upcta", "x-cta", "nj-cta-inline", "nj-rv-cta", "info-cta", "sd-cta", "mid-cta", "nj-rw-cta", "first-cta", "ay-cta", "hn-cta", "sc-cta", "yk-cta", "nk-cta", "cta-early", "njtc-cta-box", "nj-cta3"]);
const RECRUIT_LINK = /studio\.nijin\.app\/recruit\/apply|href="(?:https:\/\/(?:recruit\.)?nijin\.co\.jp(?:\/recruit)?)?\/(?:positions|nijinacademy-teacher|nijinacademy-real|freeschool-kyoshitsucho-boshu|employment|engineer)?\/?(?:\?[^"]*)?"/;

// エンジニア向け・異業種から教育の仕事へ移りたい人向けの記事
const ENGINEER = /engineer/;
const CAREER = /(kyouiku-gyoukai|igyoushu|shousha|eigyou|hanbai|edu-startup|education-startup|kyouiku-startup|mikeiken|shakaijin|tazusawaritai|kyouiku-npo|marketing|pr-sns|recruitment-pr|ippan-kigyou)/;
// 教室を開く・運営する人向けの記事（→ リアル教室の教室長募集へ）。それ以外は先生の募集へ。
const OWNER = /(kaigyo|keiei|kigyo|dokuritsu|houjinka|launch|franchise|joto|shukyaku|setsuritsu|hojokin|shikin|bukken|bihin|shunyugen|ryoukin|riyouryou|kakutei-shinkoku|kiyaku|rental-space|akijikan|hiraku|shinki-jigyo|uriage|atsumaranai|shoshika|heisetsu|staff-atsumekata|staff-training|staff-first-day|staff-hikitsugi|staff-yakuwari|volunteer-ukeire|taikenkai|hinan-kunren|nenkan-keikaku|jikanwari|kengakugo|kobetsu-kengaku|trial-followup|hogosha-mendan-susumekata|kesseki-renraku|shashin-keisai|activity-photo|katsudou-kiroku|ichinichi-nagare|kayoi-hajime|shusseki-atsukai|katsudou-sanka|kyoshitsucho|open-local-free-school|support-ko|ibasho-zukuri|kodomo-shokudo|oya-kigyo)/;

const esc = s => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;");
const url = (base, slug, pos, extra = "") => esc(`${base}${base.includes("?") ? "&" : "?"}utm_source=recruit&utm_medium=article&utm_campaign=${CAMPAIGN}&utm_content=${slug}-cta-${pos}${extra}`);
const applyUrl = (slug, pos) => url(APPLY, slug, pos, `&article_id=${encodeURIComponent(`${slug}|${pos}`)}`);
const img = (src, alt) => `<div class="nj-cta3__media"><img class="nj-cta3__img" src="${src}" alt="${alt}" width="768" height="432" loading="lazy" decoding="async"></div>`;

const COPY = {
  teacher: {
    top: { img: ["/wp-content/uploads/2026/04/採用HP-職種-3-768x432.jpg", "自宅からオンラインで授業をするNIJINアカデミーの先生"], eyebrow: "株式会社NIJIN 採用情報", title: "先生の経験を、学校の外で生かす仕事があります", text: "不登校の子どものためのオンラインの学校で、担任の先生を募集しています。在宅OK・全国や海外からも働けます。", btn: ["/nijinacademy-teacher/", "仕事の内容を見る →", "job"] },
    mid: { img: ["/wp-content/uploads/2026/05/採用HP-職種-17-768x432.jpg", "NIJINで働くメンバー"], eyebrow: "働く人の声", title: "学校の外で、子どもの担任を続けている人たちがいます", text: "教員を辞めたあと、NIJINで子どもを受け持っている先生たちが、いまの働き方をインタビューで話しています。", btns: [["/category/staff-interview/", "インタビューを読む →", "interview"], [APPLY, "エントリーする", "apply"]] },
    bottom: { img: ["/wp-content/uploads/2026/03/02-1024x684.jpg", "NIJINの先生と仲間たちの集合写真"], eyebrow: "株式会社NIJIN 採用情報", title: "その経験を、次の教育に。", text: "教育の課題を仕組みから解決する教育スタートアップです。先生の経験に、ビジネスの力を足しませんか。", points: ["在宅OK", "全国・海外から", "教員の経験を生かせる", "兼業からも"], btns: [[APPLY, "エントリーする →", "apply"], ["/positions/", "募集ポジションを見る", "positions"]], note: "エントリーは約20〜30分。途中で保存して、あとから続けられます。" },
  },
  career: {
    top: { img: ["/wp-content/uploads/2026/06/EDIX-NIJINアカデミー-プレゼン-768x433.jpg", "展示会でNIJINアカデミーを紹介するNIJINのメンバー"], eyebrow: "株式会社NIJIN 採用情報", title: "教員でなくても、教育の仕事はできます", text: "営業・企画・広報・人事など、ほかの業界での経験を教育に。正社員・兼業の仕事を募集しています。", btn: ["/positions/", "募集中の仕事を見る →", "positions"] },
    mid: { img: ["/wp-content/uploads/2026/05/採用HP-職種-17-768x432.jpg", "NIJINで働くメンバー"], eyebrow: "働く人の声", title: "ほかの業界から来たメンバーの話", text: "営業・エンジニアなど、教育の外で働いてきたメンバーが、NIJINに入ったきっかけや今の仕事をインタビューで話しています。", btns: [["/category/staff-interview/", "インタビューを読む →", "interview"], ["/employment/", "正社員募集を見る", "employment"]] },
    bottom: { img: ["/wp-content/uploads/2026/03/02-1024x684.jpg", "NIJINの先生と仲間たちの集合写真"], eyebrow: "株式会社NIJIN 採用情報", title: "教育×ビジネスの二刀流で、教育を変える。", text: "教育の課題を仕組みから解決する教育スタートアップです。あなたの経験を、次の教育に生かしませんか。", points: ["在宅OK", "全国・海外から", "教員免許なしの仕事も", "兼業からも"], btns: [[APPLY, "エントリーする →", "apply"], ["/positions/", "募集ポジションを見る", "positions"]], note: "エントリーは約20〜30分。途中で保存して、あとから続けられます。" },
  },
  engineer: {
    top: { img: ["/wp-content/uploads/2026/04/エンジニア-1024x576.png", "NIJINの教育AIエンジニアの仕事"], eyebrow: "株式会社NIJIN エンジニア募集", title: "ITの力で、子どもの学びを支える", text: "教育AIエンジニアを募集しています。週10時間程度から・フルリモート・教員経験は問いません。", btn: ["/engineer/", "エンジニア募集を見る →", "engineer"] },
    mid: { img: ["/wp-content/uploads/2026/09/エンジニア後ろ姿-768x512.jpg", "NIJINのエンジニアの仕事のようす"], eyebrow: "働く人の声", title: "昼はメーカーの設計、夜と休日はNIJINのエンジニア", text: "本業を続けながら、教育のプロダクトをつくっているメンバーのインタビューです。", btns: [["/interview-shota/", "インタビューを読む →", "interview"], ["/engineer/", "エンジニア募集を見る", "engineer"]] },
    bottom: { img: ["/wp-content/uploads/2026/03/02-1024x684.jpg", "NIJINの先生と仲間たちの集合写真"], eyebrow: "株式会社NIJIN エンジニア募集", title: "教育×エンジニアリングの二刀流。", text: "不登校・地域格差など、学校だけでは届かない子どもたちの学びを、ITの力で支えます。", points: ["フルリモート", "週10時間程度から", "教員経験は不問"], btns: [[APPLY, "エントリーする →", "apply"], ["/engineer/", "エンジニア募集を見る", "engineer"]], note: "エントリーは約20〜30分。途中で保存して、あとから続けられます。" },
  },
  owner: {
    top: { img: ["/wp-content/uploads/2026/05/リアル-名古屋中村校②-768x512.jpg", "NIJINアカデミーのリアル教室の教室長と子どもたち"], eyebrow: "株式会社NIJIN 教室長募集", title: "あなたのまちで、NIJINアカデミーのリアル教室を", text: "不登校の子どもたちの学びの場を、地域でひらく教室長を募集しています。週1日から・教員免許は不要です。", btn: ["/nijinacademy-real/", "教室長募集を見る →", "owner"] },
    mid: { img: ["/wp-content/uploads/2026/05/リアル-名古屋中村校-768x512.jpg", "NIJINアカデミーのリアル教室のようす"], eyebrow: "教室長の声", title: "教室をひらいた教室長の話", text: "名古屋や札幌などで教室をひらいた教室長が、始めたきっかけや教室のようすを話しています。", btns: [["/nijinacademy-real/", "教室長の声を読む →", "owner"], [APPLY, "エントリーする", "apply"]] },
    bottom: { img: ["/wp-content/uploads/2026/03/02-1024x684.jpg", "NIJINの先生と仲間たちの集合写真"], eyebrow: "株式会社NIJIN 教室長募集", title: "あなたの教室と得意を、子どもたちの力に。", text: "物件さがし・地域への周知から、教室の運営と子どもの学びの伴走まで。まずは募集の内容を見てみてください。", points: ["週1日から", "教員免許は不要", "いまの教室を生かせる"], btns: [["/nijinacademy-real/", "教室長募集を見る →", "owner"], [APPLY, "エントリーする", "apply"]], note: "エントリーは約20〜30分。途中で保存して、あとから続けられます。" },
  },
};

const link = (slug, pos, [href, label, key], sub) => `<a class="nj-cta3__btn${sub ? " nj-cta3__btn--sub" : ""}" data-cta-label="${key}" href="${href === APPLY ? applyUrl(slug, pos) : url(href, slug, pos)}">${label}</a>`;

function block(variant, pos, slug) {
  const c = COPY[variant][pos];
  const head = `<aside class="nj-cta3 nj-cta3--${pos}" data-cta-pos="${pos}" data-cta-variant="${variant}" aria-label="${variant === "owner" ? "教室長募集" : variant === "engineer" ? "エンジニア募集" : "採用情報"}">`;
  const eyebrow = `<p class="nj-cta3__eyebrow">${c.eyebrow}</p>`;
  if (pos === "top") return `${head}${img(...c.img)}<div class="nj-cta3__body">${eyebrow}<p class="nj-cta3__title">${c.title}</p><p class="nj-cta3__text">${c.text}</p><div class="nj-cta3__btns">${link(slug, pos, c.btn)}</div></div></aside>`;
  if (pos === "mid") return `${head}${img(...c.img)}<div class="nj-cta3__body">${eyebrow}<p class="nj-cta3__title">${c.title}</p><p class="nj-cta3__text">${c.text}</p><div class="nj-cta3__btns">${c.btns.map((b, i) => link(slug, pos, b, i > 0)).join("")}</div></div></aside>`;
  return `${head}${img(...c.img)}<div class="nj-cta3__body">${eyebrow}<p class="nj-cta3__title">${c.title}</p><p class="nj-cta3__text">${c.text}</p><ul class="nj-cta3__points">${c.points.map(p => `<li>${p}</li>`).join("")}</ul><div class="nj-cta3__btns">${c.btns.map((b, i) => link(slug, pos, b, i > 0)).join("")}</div><p class="nj-cta3__note">${c.note}</p></div></aside>`;
}

// start の位置にある <tag ...> から、対応する </tag> の終わりまでの位置を返す
function blockEnd(h, start, tag) {
  const re = new RegExp(`<${tag}[\\s>]|</${tag}>`, "g");
  re.lastIndex = start;
  let depth = 0, m;
  while ((m = re.exec(h))) {
    depth += m[0].startsWith("</") ? -1 : 1;
    if (depth === 0) return m.index + m[0].length;
  }
  return -1;
}

function contentRange(h) {
  const start = h.indexOf('<div class="post_content">');
  if (start < 0) return null;
  const end = blockEnd(h, start, "div");
  return end < 0 ? null : { start, end };
}

function removeOld(h, stats) {
  for (;;) {
    const r = contentRange(h);
    if (!r) return h;
    const re = /<(div|aside|section)\b[^>]*\bclass="([^"\s]+)[^"]*"[^>]*>/g;
    re.lastIndex = r.start + 1;
    let m, hit = null;
    while ((m = re.exec(h)) && m.index < r.end) {
      if (!OLD.has(m[2])) continue;
      const end = blockEnd(h, m.index, m[1]);
      if (end < 0 || end > r.end) continue;
      if (m[2] !== "nj-cta3" && !RECRUIT_LINK.test(h.slice(m.index, end))) continue;
      hit = { start: m.index, end, cls: m[2] };
      break;
    }
    if (!hit) break;
    let after = hit.end;
    const tail = /^\s*<!-- nj-upcta:end -->/.exec(h.slice(after));
    if (tail) after += tail[0].length;
    h = h.slice(0, hit.start) + h.slice(after);
    stats[hit.cls] = (stats[hit.cls] || 0) + 1;
  }
  // 古い CTA 専用の <style>（中身が CTA のクラスだけのもの）も外す
  return h.replace(/<style>\s*\.nj-upcta[^<]*<\/style>\s*/g, "");
}

function insertNew(h, variant, slug) {
  let r = contentRange(h);
  const inner = h.slice(r.start, r.end);
  const h2s = [...inner.matchAll(/<h2[\s>]/g)].map(m => r.start + m.index);
  const bodyOpen = r.start + '<div class="post_content">'.length;
  const closeAt = r.end - "</div>".length;
  const spots = [];
  spots.push({ at: h2s.length ? h2s[0] : bodyOpen, pos: "top" });
  if (h2s.length >= 3) spots.push({ at: h2s[Math.floor(h2s.length / 2)], pos: "mid" });
  else if (h2s.length === 2) spots.push({ at: h2s[1], pos: "mid" });
  spots.push({ at: closeAt, pos: "bottom" });
  for (const s of spots.sort((a, b) => b.at - a.at)) h = h.slice(0, s.at) + block(variant, s.pos, slug) + "\n" + h.slice(s.at);
  return { h, count: spots.length };
}

const HEAD = '<link rel="stylesheet" id="nj-cta3-css" href="/assets/nj-cta3.css?v=20261208"><script id="nj-cta3-js" src="/assets/nj-cta3.js?v=20261208" defer></script>';

const totals = { pages: 0, teacher: 0, owner: 0, career: 0, engineer: 0, removed: {}, noMid: [] };
for (const dir of fs.readdirSync(SITE)) {
  const file = path.join(SITE, dir, "index.html");
  if (!fs.existsSync(file)) continue;
  let h = fs.readFileSync(file, "utf8");
  if (!/<html lang="ja"/.test(h) || !h.includes("p-articleFoot") || !h.includes('<div class="post_content">')) continue;
  const variant = ENGINEER.test(dir) ? "engineer" : OWNER.test(dir) ? "owner" : CAREER.test(dir) ? "career" : "teacher";
  h = removeOld(h, totals.removed);
  const { h: out, count } = insertNew(h, variant, dir);
  h = out;
  if (count < 3) totals.noMid.push(dir);
  if (!h.includes('id="nj-cta3-css"')) h = h.replace("</head>", `${HEAD}\n</head>`);
  totals.pages++; totals[variant]++;
  if (!DRY) fs.writeFileSync(file, h);
}
console.log(JSON.stringify(totals, null, 1));
