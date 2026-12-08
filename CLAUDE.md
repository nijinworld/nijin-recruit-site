# 採用サイト（recruit.nijin.co.jp）を AI で直すときの決まり

このリポジトリは NIJIN の採用サイトです。2026-12-07 に WordPress（nijin.co.jp/recruit/）から移しました。
ページはすべて `site/` の中の HTML ファイルです。サーバーはそのファイルを返すだけです（ログイン画面・データベース・PHP はありません）。

## 返事
- 採用チームのメンバーは、エンジニアではありません。返事は日本語で、やさしい言葉で書いてください。
- 直したら、確認用のページのアドレスを必ず伝えてください。

## ファイルの場所
- ページ：`site/<スラッグ>/index.html`（例：`site/interview-issa/index.html` → https://recruit.nijin.co.jp/interview-issa/）
- トップ：`site/index.html`
- 英語・スペイン語：`site/en/…`・`site/es/…`
- カテゴリの一覧：`site/category/<名前>/index.html`（2ページ目以降は `page/2/` など）
- 画像：`site/wp-content/uploads/年/月/…`。新しい画像は `site/images/年-月/` に入れてください。
- 古い住所からの転送：`nginx/redirects.conf`
- 見た目（テーマ）：`site/wp-content/themes/swell/`・`swell_child/`。全ページに効くので、ここは原則さわらない。

## 直すときの決まり
1. **1つの変更 = 1つの PR**。main に直接 push しない（main への反映は、採用のリーダーが PR を確かめてから）。
2. 公開の前に必ず `node tools/check-site.cjs` を通す。「だめ 0件」になるまで直す。
3. 応募ボタンは `https://studio.nijin.app/recruit/apply?…` に向ける。`utm_source`・`utm_medium`・`utm_campaign`・`utm_content` は消さない（どのページから応募があったかの記録に使っています）。
4. Google アナリティクスのタグ（`googletagmanager.com/gtag/js` と `gtag('config', …)`）は消さない。
5. ページを新しく作るとき・題名を変えるときは、`<title>`・`<meta name="description">`・`<link rel="canonical">`・OGP（`og:title`・`og:description`・`og:url`・`og:image`）・構造化データ（`application/ld+json`）を、そのページに合わせて全部そろえる。canonical と og:url は `https://recruit.nijin.co.jp/<スラッグ>/`。
6. 新しい記事を足したら、`site/sitemap.xml` と、その記事が出るべき一覧（トップの新着・カテゴリの一覧）にも足す。
7. スラッグ（住所）を変えたり、ページを消したりしたら、`nginx/redirects.conf` に「古い住所 → 新しい住所」を足す（検索から来る人が迷子にならないように）。
8. 子ども・保護者・応募者の名前やメールアドレス、写真の使用許可が取れていない写真は載せない。
9. パスワード・APIキー・トークンは、このリポジトリに絶対に入れない（このリポジトリは公開されています）。
10. 下書き（まだ出さない記事）は、このリポジトリに入れない（公開リポジトリなので、だれでも読めてしまいます）。下書きは Google ドライブで作り、出すときに PR にする。
11. 記事の応募への案内（CTA）は、どの記事も同じ3つにそろえる（2026-12-08 校長）：上＝NIJINアカデミーの先生に応募、真ん中＝社員インタビュー3人、下＝株式会社NIJIN「教育問題を、仕組みから解決する。」。新しい記事を足したら、必ず `node tools/cta-2612.cjs <スラッグ>` を動かす（何度動かしても同じ結果）。本文に別の応募ボタンや CTA の囲みを手で書かない。上の見出しの案（A〜D）は `site/assets/nj-cta-2612.js`。
12. 検索順位を上げるリライト（毎朝4本・B→A を2本、C→B を2本）は `tools/rewrite-guide.md` のとおりに。記事は `node tools/rewrite-pick.cjs` で選ぶ。1本＝1つの PR で、変えるのはその記事・`site/sitemap.xml`・記録ファイルだけ。ほかのページに出る題名は、週に1回 `node tools/sync-titles.cjs` でまとめて直す。
13. **記事が被らないようにする**（2026-12-08 こっちゃん）：新しい記事を書く前に、`site/` の日本語の記事すべての `<title>`・`<meta name="description">` と、まだマージされていない PR（`gh api repos/nijinworld/nijin-recruit-site/pulls`）の題名を見て、同じ検索語・同じ読者をねらう記事がないか確かめる。あれば新しく書かず、その記事のリライトか、ちがう読者・ちがう検索語に変えて書く。PR の本文には「ねらう検索語」と「似ている記事（あれば）と、どうちがうか」を書く。似ている記事どうしは、本文でお互いにリンクして役割を分ける。

## 公開の流れ
1. AI がブランチを作って直し、PR を出す
2. PR ごとに確認用のページ（Cloud Run のタグ付きの住所）ができる
3. 採用のリーダーが確認用のページを見て、PR を承認してマージ
4. main に入ると、自動で recruit.nijin.co.jp に出る
