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

## 公開の流れ
1. AI がブランチを作って直し、PR を出す
2. PR ごとに確認用のページ（Cloud Run のタグ付きの住所）ができる
3. 採用のリーダーが確認用のページを見て、PR を承認してマージ
4. main に入ると、自動で recruit.nijin.co.jp に出る

## 記事の CTA（2026-12-08 校長）
- 日本語の記事の CTA は「上・中・下の3つ」にそろえています（`.nj-cta3`）。記事を足したり直したりしたら `node tools/cta3.cjs` を走らせてください（何度走らせても同じ結果になります）。記事の中に自分で CTA を書き足さない。
- 見た目は `site/assets/nj-cta3.css`、計測は `site/assets/nj-cta3.js`。GA4 に `cta_view_top/mid/bottom`（見られた）と `cta_click_top/mid/bottom`（押された）が届きます。応募の `utm_content` は `<スラッグ>-cta-top/mid/bottom`。
- 文に、インタビューに無い言葉を「」で作って入れない。数字や「〜が多数」は、募集ページに書いてあることだけ。
