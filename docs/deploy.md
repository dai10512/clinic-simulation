# 公開（AWS Amplify Hosting）

`npm run build` でできる `dist/` を zip にして、Amplify Hosting に上げる。Git とはつながない（手動デプロイ）。

パスワード（ベーシック認証）をかけた限定公開にする。だれでも見られる形にするかは、まだ決めていない（[development.md](development.md) の「決めていないこと」）。

デプロイは、本人の OK を取ってから行う。

## 最初の1回だけ

1. AWS アカウントを作る（✅ 2026-12-21 に Organizations で作成）
2. 予算のアラートを作る（例：月 1 ドルを超えたらメール）。Billing → Budgets
3. CLI 用のログインを用意する（IAM Identity Center か IAM ユーザー）。権限は `AdministratorAccess-Amplify` で足りる
4. `aws configure sso`（または `aws configure`）で、プロファイルを作る。例：`clinic-simulation`

## パスワードをかける

初回は下の「公開する」のコマンドで、アプリとブランチだけができる。保護が未設定なら、ビルドとアップロードの前に止まる。

1. AWS Amplify Hosting の `clinic-simulation` を開き、**Hosting → Access control → Manage access** を選ぶ
2. **Manage access for all branches** を有効にし、ユーザー名とパスワードを設定して保存する
3. 同じコマンドをもう一度実行する。表示された URL をプライベートブラウズで開き、設定した認証情報で開けることを確かめる

画面の設定手順は [AWS Amplify Hosting の公式ガイド](https://docs.aws.amazon.com/amplify/hosting/userguide/access-control.html) にある。

## 公開する

```sh
AWS_PROFILE=clinic-simulation scripts/deploy-amplify.sh
```

- 最初の実行で、アプリ `clinic-simulation` とブランチ `main` を作る。2回目からは新しい版を上げるだけ
- 配信ジョブの完了を待ち、トップページ・`index.html`・`favicon.svg` へのパスワードなしのアクセスにすべて HTTP 401 が返ったら URL を表示する
- 地域は東京（`ap-northeast-1`）。変えるときは `AWS_REGION` を付ける

## 公開したあとに確かめること

- 3D の画面まで進めるか（ブラウザの開発ツールに、CSP で止められた読み込みが出ていないか）
- 「学習用の簡略化」と「開発版（サンプル）」の札が出ているか

## やめるとき

```sh
aws amplify delete-app --app-id <アプリID> --region ap-northeast-1
```
