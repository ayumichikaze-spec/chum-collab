# CHUM「コラボTシャツ 100の出会い」サイト構築指示書（最終版）

Claude Code 向け。`~/projects/` に新規プロジェクトとして構築する。チャムの news / menu サイトと同じ静的サイト構成・同じデプロイフロー。

## 0. このサイトの目的とコンセプト
チャムの「100社コラボTシャツ企画」の専用ページ。

100枚ぶんのTシャツ枠がグリッドに並ぶ。**コラボ済**の枠にはそのコラボTシャツ、**未コラボ**の枠には無地のTシャツ（3色）が入り、**一部の枠は空き**。コラボが決まるたび、無地が実際のコラボTシャツに置き換わる（＝1枚“解放”される）。Tシャツをクリックすると詳細ページに飛び、デザインと企業紹介・コラボの経緯をしっかり見せる。

運用：データ（JSON）に1社追加するだけで1枠埋まる。

## 1. 技術スタック
- 静的サイト：HTML + CSS + Vanilla JavaScript（フレームワーク不使用）
- データ：`data/collaborators.json` で一元管理
- ビルド工程なし（プレーン配信）
- ホスティング：GitHub（ayumichikaze-spec）→ Cloudflare Pages（web@chum-apt.net）
- 公開URL：**collab.chum-apt.net**

## 2. ディレクトリ構成
```
chum-collab/
├── index.html
├── css/style.css
├── js/app.js
├── data/collaborators.json
└── images/
    ├── logo/chum-mark.png          ← 段ボールハウス型ロゴ
    ├── grid/
    │   ├── matayoshi.png           ← コラボTシャツ（牛＋ハート）
    │   ├── aguro.png               ← コラボTシャツ（コーヒーカップ）
    │   ├── blank-cream.png         ← 未コラボ用・無地（クリーム）
    │   ├── blank-gold.png          ← 未コラボ用・無地（金茶）
    │   └── blank-red.png           ← 未コラボ用・無地（深紅）
    └── detail/
        ├── matayoshi-character.png ← 詳細用・キャラ（又吉インスタ）
        └── aguro-design.png        ← 詳細用・実物スタンプデザイン
```

## 3. データ構造（collaborators.json）
1社 = 1オブジェクト。末尾に追加するだけで1枠埋まる。座標は持たせない（配置はプログラムが自動算出）。

```json
{
  "collaborators": [
    {
      "id": "matayoshi",
      "name": "株式会社 又吉牧場",
      "brand": "黒島アーサ牛",
      "initial": { "kana": "ま", "alpha": "M" },
      "grid_image": "images/grid/matayoshi.png",
      "detail_images": ["images/detail/matayoshi-character.png"],
      "intro": "（紹介文）",
      "story": "（コラボの経緯）",
      "instagram": "https://www.instagram.com/mataboku.hanshoku/",
      "website": null
    }
  ]
}
```
フィールド定義：
- `id` … URL用スラッグ（詳細ハッシュ `#collab/matayoshi`）。一度決めたら変えない
- `name` / `brand` … 企業名 / ブランド名（brand は null 可）
- `initial.kana` `initial.alpha` … 頭文字フィルターの判定キー
- `grid_image` … グリッドに表示する1枚絵。コラボ済は「色Tシャツの胸元に実物デザインを小さく合成」した画像（A案準拠）。細部は読めなくてよい＝コラボ済の目印
- `detail_images` … 詳細ページに出す画像の配列（先頭が主役・大きく表示）。実物デザインをドーンと大きく見せる。1〜複数可
- `intro` … 企業紹介文 / `story` … コラボの経緯
- `instagram` … 公式リンク / `website` … 無ければ null（詳細で非表示）

## 4. トップページ（グリッド）

### ヘッダー
- 左：段ボールハウス型ロゴ + 「Chum / APARTMENT」ワードマーク
- 右ナビ：ABOUT / HOW TO / COLLABORATORS / NEWS（NEWS はボタン風 → `https://news.chum-apt.net`）
- ABOUT / HOW TO / COLLABORATORS のリンク先は未定。今は `#` で可

### タイトル周り
- 見出し：「コラボTシャツ 100の出会い」（Noto Serif JP / 深紅アクセント）
- サブコピー：「企業とのコラボが決まるたびに、1枚ずつTシャツが埋まっていきます。」
- カウンター（右上）：「COLLECTED {n} / 100」… {n} はコラボ済件数から自動算出

### 頭文字フィルターバー
- かな：「あ か さ た な は ま や ら わ」／英字トグル：「A K S T N H M Y R W」（同じ行を指す）
- 「すべて」でリセット

### グリッド本体（C案準拠・重要）
- 100セル固定。列数はレスポンシブ（PC 約10列 / タブレット 約7列 / モバイル 約5列）
- **薄いグリッド線（方眼）で100マスを区切る**。線はごく淡く（クリーム地にブラウン寄りの細線）
- 各セルは次のいずれか：
  - **コラボ済**：その企業の `grid_image`（色Tシャツの胸元に実物デザインを小さく合成した1枚絵）を表示
  - **未コラボ**：無地Tシャツ（`blank-cream` / `blank-gold` / `blank-red` の3色いずれか）
  - **空セル**：Tシャツなし（余白）
- **見え方の狙い（C案）**：コラボ済が色で引き立つよう、無地は主張しすぎない密度に。目安は「空セル約2割／無地はクリーム多め・金茶中くらい・深紅少なめ」。賑やかさと余白のバランスを取る
- **凡例（コラボ未定/決定/スペシャル等）は置かない**

### フッター
- 「Thank you!」手書き風 + 小鳥イラスト
- 「これからも、たくさんの『うれしい』コラボをお楽しみに！」
- 段ボールハウス型ロゴ（chum-mark.png）
- © CHUM APARTMENT INC. / PRIVACY POLICY / CONTACT（未定は `#` で可）

## 5. 配置アルゴリズム（最重要・既存を動かさない）
- 0〜99 のセル番号を**固定シード**の Fisher–Yates でシャッフルした配列 `slotOrder` を作る（毎回同じ並び）
- `collaborators[i]` を `slotOrder[i]` のセルへ配置 → 企業を末尾に追加しても**既存Tシャツの位置は動かない**
- **残りの未コラボセル**：同じ固定シードのPRNGで、各セルに「空 / クリーム / 金茶 / 深紅」を割り当てる（上記の目安比率）。これも毎回同じ結果＝リロードしても無地の並びがブレない
- シードはコード内に固定値で持つ（例：mulberry32 等の seedable PRNG）

## 6. ゆらゆら演出
- 表示中の全Tシャツ（コラボ済＋無地）が少しずつ違うリズムで揺れる
- CSS keyframes：rotate ±2〜3deg + translateY 数px、duration 3〜5s、ease-in-out、infinite
- 各要素の animation-duration / animation-delay を **セル位置から決定論的に**散らす（リロードしても同じ揺れ方）
- `prefers-reduced-motion: reduce` のときは揺れを止める

## 7. 頭文字フィルター（方式1）
- バーの頭文字クリック → その行(gyō)に属する**コラボ済**Tシャツが「ふわっと浮き上がって光る」。それ以外（非該当のコラボ済＋無地すべて）は薄く沈む
  - 該当：scale 1.1前後 + 金茶(#B8923D)の glow（drop-shadow）+ opacity 1 + 軽くせり上げ
  - 非該当：opacity 0.2前後 + ややグレースケール
  - transition 0.3〜0.5s でふわっと
- かな ⇄ 英字トグルは同じ行を指す。判定は `initial.kana`（または alpha）の属する行で突き合わせ
- 「すべて」で通常表示に戻す

## 8. 企業詳細
- コラボ済Tシャツのクリックで詳細を開く（無地・空セルはクリック無効）。**ハッシュ遷移**（`index.html#collab/{id}`）で実装すること
  - 理由：企業ごとのHTMLを作らずデータ駆動にする（あゆみさんはJSONに1件足すだけ）。かつ共有可能URL・ブラウザの戻るに対応できる
- 表示内容：
  - `detail_images` を順に表示（先頭を大きく主役に。複数あればギャラリー的に）
  - `name`（brand あれば併記）
  - `intro`（紹介文）
  - `story`（コラボの経緯）
  - Instagram リンク（`website` が null ならその行は出さない）
  - 「一覧に戻る」
- ホバー／タップ時のミニカード（任意・C案準拠）：企業名 + 1行 + 「詳細ページへ →」。PCは hover、モバイルは tap

## 9. デザイントークン（news / menu と統一）
- 配色：クリーム `#F5F0E8` / ブラウン `#2C1F1A` / 深紅 `#8B2D2D` / 金茶 `#B8923D`
- 書体：見出し Noto Serif JP・Cormorant Garamond / 本文 Noto Sans JP（Google Fonts）
- 世界観：A案の手描き・温かみ・余白多め。装飾は上品に控えめ

## 10. 品質・レスポンシブ
- モバイル〜PCで崩れないこと。タップ領域は十分に
- 画像は `loading="lazy"`、`alt` 適切
- 外部依存は最小（Google Fonts のみ）。軽量・高速

## 11. デプロイ（既存と同じ）
1. GitHub リポジトリ `chum-collab` を作成（gh CLI 可）
2. Cloudflare Pages に接続（ビルドコマンド無し / 出力ディレクトリはルート）
3. 公開後、`collab.chum-apt.net` を棚橋さんへDNS依頼（CNAME 1行）

## 受け入れ基準
- JSONに1社追加するだけで新しいコラボTシャツが点灯し、既存の配置（コラボ済・無地・空き）が動かない
- 無地3色＋空きがC案のようにまばらに散り、コラボ済が引き立つ
- ゆらゆら揺れ・頭文字フィルター（方式1）が滑らかに動く
- 詳細が共有可能URLで開き、ブラウザの戻るで一覧に戻れる
- モバイルで崩れない
