<img src="public/favicon.svg" width="96" align="right" alt="">

# クリニック診察シミュレーション

医師でない人が、架空の脳神経内科クリニックの医師になり、**受付 → 問診 → 診察 → カルテ（SOAP）→ 判断 → 答え合わせ**を一人称の 3D で体験する、ブラウザ上の学習用ゲームです。

医療アプリの開発者など、「クリニックで医師が何をしているか」を手を動かして理解したい人を想定しています。

> 学習用の簡略化です。医療行為の判断には使わないでください。登場する人・病院はすべて架空です。

## 特徴

- 一人称で診察室を歩き回り、患者の入退室・問診・診察の動きを体験できる
- 選択式の問診と、ボタン操作の診察（患者のふるえ・歩行・顔の動きなどがアニメーションで再現される）
- 問診と所見がたまり、カルテ（SOAP）に整理して、判断と答え合わせまで通して遊べる
- 症例は 3 件（パーキンソン症状、本態性振戦、ベル麻痺）。すべて架空の患者
- 3D の見た目は、手作りの簡易表示と CC0 素材（glTF）を切り替えられる
- デスクトップ、縦向き、横向きの画面で、操作欄と 3D 画面が重ならないよう確認している

## 技術的な工夫

- **層を分けた構成**：`domain`（症例の型・採点）、`application`（ゲームの進行）、`infrastructure`（症例データ）、`presentation`（3D と UI）に分け、画面に依存しない採点ロジックを単体でテストしている
- **症例をデータで持つ**：症例は JSON で、zod のスキーマで読み込み時に検証する。症例を増やすときはデータだけを足せばよい
- **安全の自動チェック**：`src/safety.test.ts` が、外部への送信・HTML の直書き・`eval` の混入、学習用の注意書きや「（架空）」表記の欠落、本番ビルドの CSP の緩みを検出してテストを落とす
- **本番ビルドに CSP を付与**：Vite の設定で、ビルド時だけ Content-Security-Policy を `index.html` に差し込む
- **3D の描画失敗に備える**：`SceneBoundary` で 3D 部分のエラーを受け止め、画面全体が落ちないようにしている
- **画面配置の自動確認**：Chrome で複数の画面サイズを開き、重なりを調べて画像に残すスクリプトを用意している（`scripts/check-layout.mjs`）

## 動かし方

```sh
npm install
npm run dev      # http://localhost:5199
```

```sh
npm test         # テスト（Vitest）
npm run lint     # oxlint
npm run build    # 型チェックと本番ビルド（dist/）
npm run check    # 型・テスト・lint・npm audit をまとめて実行
```

## 構成

| 場所 | 中身 |
|---|---|
| `src/domain/` | 症例の型・採点など、画面に依存しない決まり |
| `src/application/` | ゲームの進み具合（zustand のストア）、ガイド、ショートカット |
| `src/infrastructure/cases/` | 症例データ（JSON）と読み込み・検証 |
| `src/presentation/scene/` | 3D の診察室、人物、患者の流れ |
| `src/presentation/ui/` | サイドバー、カルテ、答え合わせなどの画面 |
| `scripts/` | 画面配置の確認などの補助スクリプト |
| `docs/` | 開発メモ、3D 素材のクレジット、間取りの下調べ |

## 技術

React 19 / TypeScript / Vite / three.js（@react-three/fiber, drei）/ zustand / zod / Vitest / oxlint

## 素材

3D モデルは Quaternius・Kenney の CC0 素材を使っています。出どころは [docs/assets-credits.md](docs/assets-credits.md) に記録しています。

## ライセンス

[MIT License](LICENSE)
