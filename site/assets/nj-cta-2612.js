// 記事の上の CTA の見出しを4つの案（A〜D）から出し分け、どの案から応募が来たかを数えられるようにする（2026-12-08 校長
// 「キャッチコピーも練り上げて、いくつかパターンを作って、最終的に一番いいキャッチコピーにしていく」）。
// - 案は人ごとに1つ（ブラウザに覚えておく。同じ人には同じ案）。
// - 応募ボタンの utm_content を「スラッグ|top-案」にする → Studio の応募の記録（attribution.content）で案ごとに数えられる。
// - GA4 に nj_cta_view（見えた）・nj_cta_click（押した）を送る（位置・案・記事）。
// 勝った案が決まったら、tools/cta-2612.cjs の見出し（案A の場所）をその案にして、ここの VARIANTS をその1つにする。
(function () {
  var VARIANTS = {
    A: { h: '学校の外で、<wbr>もう一度「担任」に。', t: '不登校の小中学生が通うオンラインの学校「NIJINアカデミー」。8人のクラスを、自宅から受け持ちます。' },
    B: { h: '教員の経験は、<wbr>学校の外でこそ生きる。', t: '学校に行きづらい子が通う「NIJINアカデミー」で、8人のクラスの担任を。自宅からメタバースの校舎に入ります。' },
    C: { h: '8人のクラスを、<wbr>自宅から受け持つ。', t: 'NIJINアカデミーは、不登校の小中学生のためのメタバースの学校。一人ひとりに向き合える担任を募集しています。' },
    D: { h: '辞めるか、続けるか。<wbr>その間に、もう一つの道。', t: '教員を続けながら副業でも、辞めてからでも。NIJINアカデミーで、不登校の子の担任をしている先生がいます。' }
  };
  var KEY = 'nj26v', keys = Object.keys(VARIANTS), v;
  try { v = localStorage.getItem(KEY); } catch (e) { v = null; }
  if (!VARIANTS[v]) { v = keys[Math.floor(Math.random() * keys.length)]; try { localStorage.setItem(KEY, v); } catch (e) { /* 覚えられなくても出す */ } }
  function send(name, params) { try { if (typeof window.gtag === 'function') window.gtag('event', name, params); } catch (e) { /* 送れなくても画面はそのまま */ } }
  function run() {
    var blocks = document.querySelectorAll('[data-nj26]');
    for (var i = 0; i < blocks.length; i++) (function (el) {
      var pos = el.getAttribute('data-nj26'), slug = el.getAttribute('data-slug') || '';
      var variant = pos === 'top' ? v : '';
      if (pos === 'top') {
        var h = el.querySelector('[data-nj26-h]'), t = el.querySelector('[data-nj26-t]'), a = el.querySelector('[data-nj26-apply]');
        if (h) h.innerHTML = VARIANTS[v].h;
        if (t) t.textContent = VARIANTS[v].t;
        if (a) a.href = a.href.replace(/(utm_content=[^&]*%7Ctop-)[A-Z]/, '$1' + v);
      }
      var p = { cta_position: pos, cta_variant: variant, article: slug };
      if ('IntersectionObserver' in window) {
        var io = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { send('nj_cta_view', p); io.disconnect(); } }, { threshold: 0.5 });
        io.observe(el);
      }
      el.addEventListener('click', function (e) {
        var link = e.target.closest ? e.target.closest('a') : null; if (!link) return;
        send('nj_cta_click', { cta_position: pos, cta_variant: variant, article: slug, link_url: link.getAttribute('href') || '', interview: link.getAttribute('data-nj26-iv') || '' });
      });
    })(blocks[i]);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run); else run();
})();
