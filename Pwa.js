// サービスワーカーの登録（オフライン対応・ホーム画面に追加用）
if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
        navigator.serviceWorker.register("sw.js").catch(() => {});
    });
}
