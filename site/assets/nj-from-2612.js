// 「どの記事を読んでエントリーしたか」を残す（2026-12-28 ぞの）。
// 記事 → 募集ページ → エントリーと進むと、応募の記録（article_id）が募集ページの名前になり、最初の記事が分からなくなっていた。
// - 記事を開いたら、その記事のスラッグをこのブラウザに覚える（7日間。最後に読んだ1本だけ。名前などは覚えない）。
// - 募集ページ・トップ・インタビューの応募リンクを押したとき、article_id を「記事|via-押したページ」にする。
//   例：futoko-volunteer|via-nijinacademy-teacher
// - 記事の中の応募リンクは変えない（もう記事のスラッグが付いている）。utm_* も変えない。
// 記事では nj-cta-2612.js が、募集ページでは tools/from-2612.cjs が入れた <script> が、このファイルを読みこむ。
(function () {
  if (window.__njFrom2612) return; window.__njFrom2612 = 1;
  var KEY = 'nj26from', DAYS = 7;
  var slug = location.pathname.replace(/^\/+|\/+$/g, '') || 'top';
  try { slug = decodeURIComponent(slug); } catch (e) { /* そのまま */ }
  // 記事＝応募の案内（data-nj26）があるページ。スタッフインタビューは、記事を読んだあとに見る人が多いので記事に数えない。
  var isArticle = !!document.querySelector('[data-nj26]') && !/^interview-/.test(slug);
  if (isArticle) {
    try { localStorage.setItem(KEY, JSON.stringify({ s: slug, t: Date.now() })); } catch (e) { /* 覚えられなくても画面はそのまま */ }
    return;
  }
  function from() {
    try {
      var x = JSON.parse(localStorage.getItem(KEY) || 'null');
      return x && typeof x.s === 'string' && Date.now() - x.t < DAYS * 86400000 ? x.s : '';
    } catch (e) { return ''; }
  }
  function mark(e) {
    var a = e.target && e.target.closest ? e.target.closest('a[href]') : null; if (!a) return;
    var u; try { u = new URL(a.href, location.href); } catch (err) { return; }
    if (u.hostname !== 'studio.nijin.app' || u.pathname.replace(/\/+$/, '') !== '/recruit/apply') return;
    var s = from(); if (!s) return;
    u.searchParams.set('article_id', (s + '|via-' + slug).slice(0, 160));
    a.href = u.href;
  }
  ['pointerdown', 'click', 'auxclick'].forEach(function (n) { document.addEventListener(n, mark, true); });
})();
