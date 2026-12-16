// 履歴データの保存・書き出し・読み込み
const HK = "dartsHistory";
function loadHist() {
    try {
        return JSON.parse(localStorage.getItem(HK)) || [];
    } catch (e) {
        return [];
    }
}
function saveHist(a) {
    try {
        localStorage.setItem(HK, JSON.stringify(a));
        return true;
    } catch (e) {
        return false;
    }
}
function fmtDate(ts) {
    if (!ts) return "-";
    const d = new Date(ts);
    return `${d.getFullYear()}/${d.getMonth() + 1}/${d.getDate()}`;
}
function migrateLegacy() {
    try {
        if (localStorage.getItem(HK) !== null) return;
        const old = JSON.parse(localStorage.getItem("dartsTop5") || "[]");
        if (!old.length) return;
        const list = old.map((x, i) => ({
            id: "L" + x.gid + "-" + i,
            mode: "cu",
            ts: x.gid || Date.parse(x.date) || 0,
            legacy: true,
            players: [{ name: x.name, score: x.score, hits: x.hits || {} }],
        }));
        list.sort((a, b) => a.ts - b.ts);
        if (saveHist(list)) localStorage.removeItem("dartsTop5");
    } catch (e) {}
}
function topFromHist() {
    const rows = [];
    loadHist()
        .filter((g) => g.mode === "cu")
        .sort((a, b) => a.ts - b.ts)
        .forEach((g) =>
            g.players.forEach((p) =>
                rows.push({
                    id: g.id,
                    name: p.name,
                    score: p.score,
                    date: fmtDate(g.ts),
                    hits: p.hits,
                })
            )
        );
    return rows.sort((a, b) => b.score - a.score);
}
function exportData() {
    const blob = new Blob(
        [
            JSON.stringify(
                {
                    app: "darts",
                    version: 1,
                    exported: new Date().toISOString(),
                    history: loadHist(),
                },
                null,
                1
            ),
        ],
        { type: "application/json" }
    );
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download =
        "darts-data-" + new Date().toISOString().slice(0, 10) + ".json";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
function importData(file, done) {
    const r = new FileReader();
    r.onload = () => {
        try {
            const j = JSON.parse(r.result);
            if (!j || j.app !== "darts" || !Array.isArray(j.history)) throw 0;
            const cur = loadHist(),
                ids = new Set(cur.map((g) => g.id));
            let add = 0;
            j.history.forEach((g) => {
                if (
                    g &&
                    g.id &&
                    g.mode &&
                    Array.isArray(g.players) &&
                    !ids.has(g.id)
                ) {
                    cur.push(g);
                    ids.add(g.id);
                    add++;
                }
            });
            cur.sort((a, b) => a.ts - b.ts);
            saveHist(cur);
            done(
                `${add}ゲームを追加しました（重複${
                    j.history.length - add
                }件はスキップ）`
            );
        } catch (e) {
            done("読み込めませんでした。書き出したファイルを選んでください");
        }
    };
    r.onerror = () => done("ファイルを読めませんでした");
    r.readAsText(file);
}
migrateLegacy();
