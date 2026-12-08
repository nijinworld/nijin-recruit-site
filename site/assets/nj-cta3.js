/* 記事の CTA（上・中・下）が「見られた」「押された」を GA4 に送る。2026-12-08
   イベント名：cta_view_top / cta_view_mid / cta_view_bottom、cta_click_top / cta_click_mid / cta_click_bottom
   （位置をイベント名に入れて、GA4 の設定を足さなくても位置ごとの数とクリック率が出せるようにしている） */
(function () {
  var slug = location.pathname.split("/").filter(Boolean).pop() || "top";
  function send(kind, el, extra) {
    if (typeof window.gtag !== "function") return;
    var pos = el.getAttribute("data-cta-pos");
    var params = { cta_position: pos, cta_variant: el.getAttribute("data-cta-variant") || "", article_slug: slug };
    for (var k in extra) params[k] = extra[k];
    window.gtag("event", kind + "_" + pos, params);
  }
  function start() {
    var els = [].slice.call(document.querySelectorAll(".nj-cta3[data-cta-pos]"));
    if (!els.length) return;
    if ("IntersectionObserver" in window) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          if (!e.isIntersecting) return;
          io.unobserve(e.target);
          send("cta_view", e.target, {});
        });
      }, { threshold: 0.5 });
      els.forEach(function (el) { io.observe(el); });
    }
    els.forEach(function (el) {
      el.addEventListener("click", function (ev) {
        var a = ev.target && ev.target.closest ? ev.target.closest("a") : null;
        if (!a) return;
        send("cta_click", el, { cta_label: a.getAttribute("data-cta-label") || "", link_url: a.href, transport_type: "beacon" });
      });
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
