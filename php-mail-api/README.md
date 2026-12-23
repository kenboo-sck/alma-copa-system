# COPA ALMA PHP Mail API

お名前.comレンタルサーバーに置く、PHPMailerベースのメール送信APIです。

想定URL:

```text
https://mail.copa-alma.com/api/send-entry-mail.php
```

DNS反映前はこのURLで疎通できない可能性があります。設置作業だけ先に進め、疎通テストは `mail.copa-alma.com` が開けるようになってから行ってください。

## フォルダ構成

```text
php-mail-api/
  composer.json
  config.sample.php
  config.php
  send-entry-mail.php
  test-send.html
  test-send.php
  vendor/
```

`config.php` と `vendor/` は設置前に作成します。

## お名前.comへの設置手順

1. 手元のPC、またはComposerが使える環境で `php-mail-api` フォルダへ移動します。

```bash
cd php-mail-api
composer install --no-dev --optimize-autoloader
```

2. `config.sample.php` をコピーして `config.php` を作成します。

```bash
cp config.sample.php config.php
```

Windows PowerShellの場合:

```powershell
Copy-Item config.sample.php config.php
```

3. `config.php` のSMTP設定を、お名前.comで作成したメールアカウントに合わせて編集します。

4. お名前.comレンタルサーバーのファイルマネージャー、またはFTP/SFTPで、`mail.copa-alma.com` の公開フォルダに `api` フォルダを作ります。

5. 以下を `api` フォルダへアップロードします。

```text
send-entry-mail.php
test-send.html
test-send.php
config.php
vendor/
```

6. ブラウザで次を開きます。

```text
https://mail.copa-alma.com/api/test-send.html
```

PHPだけで同じサーバー上のAPIを確認する場合:

```text
https://mail.copa-alma.com/api/test-send.php
```

7. 宛先メールアドレスを入力して送信し、JSONレスポンスとメール受信を確認します。

## config.php の設定値

```php
return [
    'PHP_MAIL_API_TOKEN' => 'change-me',
    'SMTP_HOST' => 'smtp.example.com',
    'SMTP_PORT' => 587,
    'SMTP_USER' => 'mail@example.com',
    'SMTP_PASSWORD' => 'change-me',
    'MAIL_FROM_ADDRESS' => 'noreply@example.com',
    'MAIL_FROM_NAME' => 'COPA ALMA',
    'CORS_ALLOWED_ORIGINS' => [
        'https://copa-alma.com',
        'https://*.vercel.app',
    ],
    'MAIL_API_DEBUG' => false,
];
```

`PHP_MAIL_API_TOKEN`: このAPIを呼べる相手を確認するための合言葉です。32文字以上のランダムな文字列にし、Next.js側（Vercel）の環境変数 `PHP_MAIL_API_TOKEN` と同じ値を設定します。未設定・短すぎる場合は `503`、一致しない場合は `401` を返し、メールは送信しません。

合言葉の作成例（PowerShell）:

```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

`SMTP_HOST`: お名前.comのSMTPサーバー名です。メールアカウント作成画面やメール設定情報に表示されるSMTPサーバーを入れます。

`SMTP_PORT`: SMTPポートです。通常は `587` を使います。サーバー設定でSSL/TLSの `465` が指定されている場合は `465` を使います。

`SMTP_USER`: SMTP認証に使うメールアカウントです。例: `noreply@copa-alma.com`

`SMTP_PASSWORD`: `SMTP_USER` のメールパスワードです。Gitにはコミットせず、サーバー上の `config.php` だけに保存します。

`MAIL_FROM_ADDRESS`: 送信元として表示するメールアドレスです。迷惑メール判定を避けるため、`SMTP_USER` と同じドメインのアドレスを推奨します。

`MAIL_FROM_NAME`: メールの送信者名です。例: `COPA ALMA`

`CORS_ALLOWED_ORIGINS`: ブラウザからこのAPIを直接呼べるサイトです。本番は `https://copa-alma.com`、Vercel preview検証用に `https://*.vercel.app` を許可しています。

`MAIL_API_DEBUG`: `true` にすると、エラー時のレスポンスに `method` / `contentType` / SMTP設定有無 / JSON parse結果などのデバッグ情報を含めます。`SMTP_PASSWORD` の値は出力しません。調査後は `false` に戻してください。`?debug=1` を付けても同じ情報を返します。どちらも、正しい合言葉を付けたリクエストにだけ返します。

## 合言葉（トークン）の導入手順

メールが止まる時間を短くするため、次の順番で行います。

1. 合言葉を作成し、Vercelの環境変数 `PHP_MAIL_API_TOKEN` に設定します。
2. Next.jsをデプロイします（古いPHPは合言葉を無視するため、この時点では従来どおり送信されます）。
3. サーバー上の `config.php` に、同じ合言葉と現在のSMTP設定をすべて記入します。
4. `send-entry-mail.php`、`test-send.html`、`test-send.php` を新しいものに置き換えます。
5. `test-send.html` で、合言葉が正しいときだけ送信できることを確認します。

## API仕様

リクエストヘッダー `X-Mail-Api-Token` に合言葉を付けます。

POST JSON:

```json
{
  "to": "customer@example.com",
  "subject": "COPA ALMA テストメール",
  "html": "<p>HTML本文です。</p>",
  "text": "テキスト本文です。"
}
```

成功:

```json
{
  "success": true
}
```

失敗:

```json
{
  "success": false,
  "error": "Required fields: to, subject, html, text."
}
```

設定不足:

```json
{
  "success": false,
  "error": "SMTP configuration is incomplete: SMTP_HOST, SMTP_PASSWORD"
}
```

## curlでのテスト

```bash
curl -i -X POST "https://mail.copa-alma.com/api/send-entry-mail.php" \
  -H "Content-Type: application/json" \
  -H "X-Mail-Api-Token: $PHP_MAIL_API_TOKEN" \
  -d '{
    "to": "your-address@example.com",
    "subject": "COPA ALMA メールAPIテスト",
    "html": "<p>COPA ALMA メールAPIのHTMLテストです。</p>",
    "text": "COPA ALMA メールAPIのテキストテストです。"
  }'
```

デバッグ付き:

```bash
curl -i -X POST "https://mail.copa-alma.com/api/send-entry-mail.php?debug=1" \
  -H "Content-Type: application/json" \
  -H "X-Mail-Api-Token: $PHP_MAIL_API_TOKEN" \
  -d '{
    "to": "your-address@example.com",
    "subject": "COPA ALMA メールAPIデバッグテスト",
    "html": "<p>COPA ALMA メールAPIのHTMLテストです。</p>",
    "text": "COPA ALMA メールAPIのテキストテストです。"
  }'
```

PowerShell:

```powershell
$body = @{
  to = "your-address@example.com"
  subject = "COPA ALMA メールAPIテスト"
  html = "<p>COPA ALMA メールAPIのHTMLテストです。</p>"
  text = "COPA ALMA メールAPIのテキストテストです。"
} | ConvertTo-Json

Invoke-RestMethod `
  -Uri "https://mail.copa-alma.com/api/send-entry-mail.php" `
  -Method POST `
  -ContentType "application/json" `
  -Headers @{ "X-Mail-Api-Token" = $env:PHP_MAIL_API_TOKEN } `
  -Body $body
```

## fetchでのテスト

```js
await fetch("https://mail.copa-alma.com/api/send-entry-mail.php", {
  method: "POST",
  headers: {
    "Content-Type": "application/json",
    "X-Mail-Api-Token": process.env.PHP_MAIL_API_TOKEN,
  },
  body: JSON.stringify({
    to: "your-address@example.com",
    subject: "COPA ALMA メールAPIテスト",
    html: "<p>COPA ALMA メールAPIのHTMLテストです。</p>",
    text: "COPA ALMA メールAPIのテキストテストです。",
  }),
}).then((response) => response.json());
```

## 本番切替前チェックリスト

- `mail.copa-alma.com` のDNSが反映済み
- `https://mail.copa-alma.com/api/test-send.html` が開ける
- `config.php` の `SMTP_HOST` / `SMTP_PORT` / `SMTP_USER` / `SMTP_PASSWORD` が正しい
- `MAIL_FROM_ADDRESS` が実在し、SMTP認証アカウントと同じドメイン
- `config.php` とVercelの `PHP_MAIL_API_TOKEN` が同じ値
- `test-send.html` から `{ "success": true }` が返る
- 宛先にテストメールが届く
- Next.jsの `PHP_MAIL_API_URL` が `https://mail.copa-alma.com/api/send-entry-mail.php`
- Next.jsの `MAIL_PROVIDER=php` は、本番疎通確認後に設定する
- Stripe Checkout の success/cancel URL が `https://copa-alma.com` ベース
- paid/failed更新が `/payment/success` と `/payment/cancel` で動作する
- Firebase Admin SDKやservice account keyを追加していない
