// 記事の上の CTA の見出しを4つの案（A〜D）から出し分け、どの案から応募が来たかを数えられるようにする（2026-12-08 校長
// 「キャッチコピーも練り上げて、いくつかパターンを作って、最終的に一番いいキャッチコピーにしていく」）。
// - 案は人ごとに1つ（ブラウザに覚えておく。同じ人には同じ案）。
// - 応募ボタンの utm_content を「スラッグ|top-案写真」（例 top-B3）にする → Studio の応募の記録（attribution.content）で案ごとに数えられる。
// - GA4 に nj_cta_view（見えた）・nj_cta_click（押した）を送る（位置・案・記事）。
// 勝った案が決まったら、tools/cta-2612.cjs の見出し（案A の場所）をその案にして、ここの VARIANTS をその1つにする。
(function () {
  var VARIANTS = {
    A: { h: '学校の外で、<wbr>もう一度「担任」に。', t: '不登校の小中学生が通うオンラインの学校「NIJINアカデミー」。8人のクラスを、自宅から受け持ちます。' },
    B: { h: '教員の経験は、<wbr>学校の外でこそ生きる。', t: '学校に行きづらい子が通う「NIJINアカデミー」で、8人のクラスの担任を。自宅からメタバースの校舎に入ります。' },
    C: { h: '8人のクラスを、<wbr>自宅から受け持つ。', t: 'NIJINアカデミーは、不登校の小中学生のためのメタバースの学校。一人ひとりに向き合える担任を募集しています。' },
    D: { h: '辞めるか、続けるか。<wbr>その間に、もう一つの道。', t: '教員を続けながら副業でも、辞めてからでも。NIJINアカデミーで、不登校の子の担任をしている先生がいます。' }
  };
  // 写真も見出しとは別に出し分ける（2026-12-08 校長「どの言葉・どの写真がいちばんクリック率がいいか、毎週追う」）。番号は utm_content の「top-A2」の 2。
  var PHOTOS = {
    1: { src: '/wp-content/uploads/2026/06/NIJINアカデミー-メタバース授業-768x576.jpg', alt: 'NIJINアカデミーのメタバースの授業', w: 768, h: 576, pos: '50% 50%' },
    2: { src: '/wp-content/uploads/2026/04/採用HP-職種-3-768x432.jpg', alt: '自宅からオンラインで授業をするNIJINアカデミーの先生', w: 768, h: 432, pos: '60% 40%' },
    3: { src: '/images/2026-12/nj26-children-600.jpg', alt: 'NIJINアカデミーの子どもたち', w: 600, h: 600, pos: '50% 45%' }
  };
  function pick(key, table) {
    var ks = Object.keys(table), x;
    try { x = localStorage.getItem(key); } catch (e) { x = null; }
    if (!table[x]) { x = ks[Math.floor(Math.random() * ks.length)]; try { localStorage.setItem(key, x); } catch (e) { /* 覚えられなくても出す */ } }
    return x;
  }
  var v = pick('nj26v', VARIANTS), ph = pick('nj26p', PHOTOS);
  function send(name, params) { try { if (typeof window.gtag === 'function') window.gtag('event', name, params); } catch (e) { /* 送れなくても画面はそのまま */ } }
  // Studio の「採用サイトの CTA」が GA4 のカスタムディメンションなしで位置・案ごとに数えられるように、
  // 位置と案をイベント名に入れたもの（cta_view_top_B3・cta_click_mid など）も送る（2026-12-08 校長「CTAのクリック率をアナリティクスで見られるようにして」）。
  function sendNamed(kind, p) { send('cta_' + kind + '_' + p.cta_position + (p.cta_variant ? '_' + p.cta_variant + p.cta_photo : ''), p); }
  function run() {
    var blocks = document.querySelectorAll('[data-nj26]');
    for (var i = 0; i < blocks.length; i++) (function (el) {
      var pos = el.getAttribute('data-nj26'), slug = el.getAttribute('data-slug') || '';
      var variant = pos === 'top' ? v : '';
      if (pos === 'top') {
        var h = el.querySelector('[data-nj26-h]'), t = el.querySelector('[data-nj26-t]'), a = el.querySelector('[data-nj26-apply]');
        if (h) h.innerHTML = VARIANTS[v].h;
        if (t) t.textContent = VARIANTS[v].t;
        var img = el.querySelector('img.nj26-photo'), P = PHOTOS[ph];
        if (img && P) { img.src = P.src; img.alt = P.alt; img.width = P.w; img.height = P.h; img.style.objectPosition = P.pos; }
        if (a) a.href = a.href.replace(/(utm_content=[^&]*%7Ctop-)[A-Z][0-9]?/, '$1' + v + ph);
      }
      var photo = pos === 'top' ? ph : '';
      var p = { cta_position: pos, cta_variant: variant, cta_photo: photo, article: slug };
      if ('IntersectionObserver' in window) {
        var io = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { send('nj_cta_view', p); sendNamed('view', p); io.disconnect(); } }, { threshold: 0.5 });
        io.observe(el);
      }
      el.addEventListener('click', function (e) {
        var link = e.target.closest ? e.target.closest('a') : null; if (!link) return;
        var cp = { cta_position: pos, cta_variant: variant, cta_photo: photo, article: slug, link_url: link.getAttribute('href') || '', interview: link.getAttribute('data-nj26-iv') || '' };
        send('nj_cta_click', cp); sendNamed('click', cp);
      });
    })(blocks[i]);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run); else run();
})();
