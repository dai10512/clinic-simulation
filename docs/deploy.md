# 公開（AWS Amplify）

`npm run build` でできる `dist/` を、新しい AWS Amplify（`aws amplifygen3`）で公開する。Git とはつながない。

だれでも開ける形で公開する（ログインなし）。サーバー側に保存するものはなく、無料の Basic プランで足りる。

デプロイは、本人の OK を取ってから行う。

## 最初の1回だけ

1. AWS アカウントを作る（✅ 2026-12-21 に Organizations で作成）
2. 予算のアラートを作る（例：月 1 ドルを超えたらメール）。Billing → Budgets
3. `aws configure sso --profile clinic-simulation` で、プロファイルを作る（✅ 2026-12-21 に登録。対話式なので、Claude Code の外のターミナルで打つ）
4. AWS CLI v2 を最新にする。`aws amplifygen3 help` が `invalid choice` になるなら古い（[インストール手順](https://docs.aws.amazon.com/cli/latest/userguide/getting-started-install.html)）

## 公開する

```sh
AWS_PROFILE=clinic-simulation scripts/deploy-amplify.sh
```

- 最初の実行で、アプリ `clinic-simulation` ができる。2回目からは新しい版を上げるだけ
- 手元でビルドし、`dist/` だけを上げる
- 完了まで待ち、URL（`Visit:`）を表示する。失敗したら 0 以外で終わる
- 既定は `production` 環境・東京（`ap-northeast-1`）。変えるときは `ENVIRONMENT`・`AWS_REGION` を付ける

## 公開したあとに確かめること

- 3D の画面まで進めるか（ブラウザの開発ツールに、CSP で止められた読み込みが出ていないか）
- 「学習用の簡略化」と「開発版（サンプル）」の札が出ているか

## 見る人を絞りたくなったら

新しい Amplify に共有パスワードはない。IAM Identity Center か OIDC でのログインになる（[Access control](https://docs.aws.amazon.com/amplify/latest/userguide/access-control.html)）。

## やめるとき

```sh
aws amplifygen3 app delete --app clinic-simulation --yes
```
