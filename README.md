# クリニック診察シミュレーション（学習用）

医師でない人が、架空の脳神経内科の医師になって、受付 → 問診 → 診察 → カルテ（SOAP）→ 判断 → 答え合わせ を一人称の 3D で体験する学習用のゲーム。

> 学習用の簡略化で、医療行為の判断には使わないでください。登場する人・病院はすべて架空です。

## 動かす

```sh
npm install
npm run dev      # http://localhost:5199
```

## 確かめる（ハーネス）

```sh
npm run check    # 型・テスト・oxlint・npm audit（high 以上で止める）をまとめて流す
```

- `npm test` には、安全の見張り `src/safety.test.ts` が入っている。次を変えるとテストが落ちる
  - HTML の直書き・eval・外への送信（fetch など）・外部 URL をコードに入れた
  - 開発用の `window.__*` を、開発中（`import.meta.env.DEV`）の外に出した
  - 学習用の注意書き・「開発版（サンプル）」の札を消した
  - 症例の人名から「（架空）」を外した
  - 本番ビルドの CSP（`vite.config.ts` の `cspOnBuild`）を外した・緩めた
- 医学的な内容は、仕様書の範囲から増やさない。足すときは、症例データ（`src/infrastructure/cases/`）だけを直し、医師の確認を通す

## 資料

- `docs/development.md`：開発のゴール（進み具合）とマニュアル
- `docs/agents.md`：作業の分担（エージェントと AI ツール）
- `docs/assets-credits.md`：3D 素材の出どころとライセンス
- `docs/rooms-plan.md`・`docs/clinic-research.md`：間取りと下調べ
