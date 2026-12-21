<img src="public/favicon.svg" width="96" align="right" alt="">

# クリニック診察シミュレーション

架空の脳神経内科クリニックの医師になり、**受付 → 問診 → 診察 → カルテ（SOAP）→ 判断 → 答え合わせ**を一人称の 3D で体験する、ブラウザ上の学習用ゲームです。

医療アプリの開発者など、「クリニックで医師が何をしているか」を手を動かして理解したい、医師でない人を想定しています。

> 学習用の簡略化です。医療行為の判断には使わないでください。登場する人・病院はすべて架空です。

![問診の画面。左の操作欄で質問を選ぶと、3D の患者が答える](docs/screenshots/interview.png)

## 遊び方の流れ

| 段階 | 画面 |
|---|---|
| **1. 受付**：患者の名前・年齢・主訴を見て、診察室に呼ぶ | <img src="docs/screenshots/reception.png" width="420" alt="受付の画面"> |
| **2〜3. 問診・診察**：質問を選び、手のふるえ・歩き方などの診察をボタンで行う。患者の動きはアニメーションで見られる | <img src="docs/screenshots/interview.png" width="420" alt="問診の画面"> |
| **4. カルテ**：集めた答えと所見を、S（患者が話したこと）と O（診察で分かったこと）に振り分ける | <img src="docs/screenshots/chart.png" width="420" alt="カルテの画面"> |
| **5〜6. 判断・答え合わせ**：考えられることと次にすることを選び、聞き逃した質問ややらなかった診察を振り返る | <img src="docs/screenshots/result.png" width="420" alt="答え合わせの画面"> |

<img src="docs/screenshots/portrait.png" width="200" align="right" alt="スマートフォンの縦向きの画面">

## 特徴

- 一人称で診察室を歩き、患者の入退室・問診・診察を体験できる
- 症例は 3 件（パーキンソン症状、本態性振戦、ベル麻痺）。すべて架空の患者
- キーボードの数字キーで、問診・診察を選べる
- 3D の見た目は、手作りの簡易表示と CC0 素材（glTF）を切り替えられる
- パソコンの画面と、スマートフォンの縦向き・横向きの画面に対応している（右の画像は縦向き）

<br clear="right">

## 技術的な工夫

- **層を分けた構成**：`domain`（症例の型・採点）、`application`（ゲームの進行）、`infrastructure`（症例データ）、`presentation`（3D と UI）に分け、画面に依存しない採点を単体でテストしている
- **症例をデータで持つ**：症例は JSON で、zod のスキーマで読み込み時に検証する。症例を増やすときはデータを足すだけでよい
- **安全の自動チェック**：`src/safety.test.ts` が、外部への送信・HTML の直書き・`eval` の混入、注意書きや「（架空）」表記の欠落、本番ビルドの CSP の緩みを見つけるとテストを落とす
- **本番ビルドに CSP を付ける**：ビルドのときだけ Content-Security-Policy を `index.html` に差し込む
- **3D の描画の失敗に備える**：`SceneBoundary` で 3D 部分のエラーを受け止め、画面全体が落ちないようにしている
- **画面配置の自動確認**：`npm run check:layout` で、Chrome で 3 つの画面サイズを開き、操作欄と 3D 画面の重なりを調べて画像に残す（上の画像もこれで撮った）

## 動かし方

```sh
npm install
npm run dev           # http://localhost:5199
```

```sh
npm test              # テスト（Vitest）
npm run lint          # oxlint
npm run build         # 型チェックと本番ビルド（dist/）
npm run check         # 型・テスト・lint・npm audit をまとめて実行
npm run check:layout  # 画面配置の確認（開発サーバーと Chrome が必要。画像は tmp/layout-review/）
```

## 構成

| 場所 | 中身 |
|---|---|
| `src/domain/` | 症例の型・採点など、画面に依存しない決まり |
| `src/application/` | ゲームの進み具合（zustand のストア）、ガイド、ショートカット |
| `src/infrastructure/cases/` | 症例データ（JSON）と読み込み・検証 |
| `src/presentation/scene/` | 3D の診察室、人物、患者の流れ |
| `src/presentation/ui/` | 操作欄、カルテ、答え合わせなどの画面 |
| `scripts/` | 画面配置の確認スクリプト |
| `docs/` | 開発メモ、3D 素材のクレジット、間取りの下調べ、スクリーンショット |

## 技術

React 19 / TypeScript / Vite / three.js（@react-three/fiber, drei）/ zustand / zod / Vitest / oxlint

## 素材とライセンス

- 3D モデルは Quaternius・Kenney の CC0 素材です。出どころは [docs/assets-credits.md](docs/assets-credits.md) に記録しています
- コードは [MIT License](LICENSE) です
