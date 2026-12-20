# WordNote 英単語帳

HTML/CSS/JavaScriptのみで動作する、無料利用を優先した英単語学習PWA。

## GitHub Pages
ZIPを展開し、index.html・style.css・app.js・manifest.webmanifest・sw.js・アイコン画像・.nojekyllをGitHubリポジトリのルートに置きます。Settings > Pages で Deploy from a branch、main / (root) を選び、公開されたHTTPS URLを開きます。ビルドやAPIキーは不要です。

iPhoneはSafariで開き共有メニューから「ホーム画面に追加」。MacはSafari・Chromeで開けます。PWAは初回読み込み後に基本画面と内蔵辞書をオフライン利用できます（端末・ブラウザの仕様によります）。

## データ・API
- LocalStorageに単語・学習記録を保存（同一ブラウザ・同一オリジン）。自動同期ではありません。記録画面のJSONバックアップで移行・復元してください。
- 英日自動翻訳: 内蔵40語を優先し、未知語はMyMemory（匿名無料枠）へ問い合わせます。入力した文字列を外部サービスへ送信します。機密情報は入力しないでください。
- 例文: 内蔵例文またはFree Dictionary APIの例文が存在する場合に取得。ない場合は手入力可能です。
- APIの利用上限、通信障害、CORS、翻訳品質に依存します。失敗時は日本語訳を手入力してください。
- 発音: Web Speech API。音声の可用性はOS・ブラウザに依存します。
- 将来App Store向けにはCapacitor等でネイティブ化するかSwiftで移植し、保存の移行・プライバシー表示・審査要件を別途確認してください。現状はWebアプリです。

## 確認
JS構文検査。クラウドChromeで内蔵・外部翻訳、手動修正、登録・編集、カード表示、苦手復習、習得率と記録、リロード後の永続化を確認。iPhone・Mac実機の音声やオフライン動作は未確認。
