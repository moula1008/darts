// 分析・記録・レーティング（stats.js の成績ビューから呼ばれる）
function gamesOf(name, mode) {
    const out = [];
    loadHist().forEach((g) => {
        if (mode && g.mode !== mode) return;
        g.players.forEach((p, i) => {
            if (p.name === name) out.push({ g, p, i });
        });
    });
    return out.sort((a, b) => a.g.ts - b.g.ts);
}
function lscore(l) {
    if (l === "ミス") return 0;
    if (l === "BULL") return 25;
    if (l === "D-BULL") return 50;
    const m = l[0] === "T" ? 3 : l[0] === "D" ? 2 : 1;
    return (m > 1 ? +l.slice(1) : +l) * m;
}
const isBull = (l) => l === "BULL" || l === "D-BULL";
function roundsOf(e) {
    const log = e.g.log;
    if (!log) return [];
    const n = e.g.players.length,
        out = [];
    for (let t = 0; t * 3 < log.length; t++) {
        if (t % n !== e.i) continue;
        const d = log.slice(t * 3, t * 3 + 3);
        if (d.length === 3)
            out.push({
                sum: d.reduce((a, l) => a + lscore(l), 0),
                bulls: d.every(isBull),
            });
    }
    return out;
}
const cd = (t, v, s) =>
    `<div class="sc"><span>${t}</span><b>${v}</b>${
        s ? `<span>${s}</span>` : ""
    }</div>`;

// ---- レーティング（独自指標。DARTSLIVEの公式Rtとは別物）----
function ratingOf(name) {
    const cu = gamesOf(name, "cu")
        .map((e) => e.p.score)
        .filter(Number.isFinite);
    const o1 = gamesOf(name, "01")
        .filter((e) => e.p.turns)
        .map((e) => ((e.p.start || e.g.start) - e.p.rem) / e.p.turns);
    const rc = (a) => 1 + Math.max(0, a - 200) / 40,
        r1 = (a) => Math.max(1, (a - 15) / 3.2),
        cl = (v) => Math.min(30, v);
    const f = (a, fn) => {
        if (!a.length) return null;
        const recent = a.slice(-10),
            prev = a.slice(-20, -10),
            v = cl(fn(mean(recent)));
        return {
            v,
            n: recent.length,
            d: prev.length ? v - cl(fn(mean(prev))) : null,
        };
    };
    return { cu: f(cu, rc), o1: f(o1, r1) };
}
function ratingHtml(name) {
    const r = ratingOf(name),
        vals = [r.cu, r.o1].filter(Boolean);
    if (!vals.length) return "";
    const tot = mean(vals.map((x) => x.v));
    const card = (t, x) =>
        x
            ? cd(
                  `${t}（直近${x.n}ゲーム）`,
                  "Rt." + x.v.toFixed(1),
                  x.d == null
                      ? ""
                      : (x.d >= 0 ? "▲ " : "▼ ") + Math.abs(x.d).toFixed(1)
              )
            : cd(t, "-", "記録なし");
    return `<div class="panel"><div class="rh"><b>総合レーティング</b><span class="mut">独自指標</span></div>
    <div class="rt"><b>Rt.${tot.toFixed(
        1
    )}</b><div class="bar"><i style="width:${((tot / 30) * 100).toFixed(
        0
    )}%"></i></div></div>
    <p class="leg">カウントアップの平均点と、01の3投平均から計算しています（直近10ゲーム、30が上限）。DARTSLIVEの公式Rtとは別物です。</p></div>
    <div class="sg2">${card("カウントアップ", r.cu)}${card("01", r.o1)}</div>`;
}

// ---- ハイスコア・記録 ----
function recordsHtml(name, mode) {
    if (mode === "cr") return "";
    if (mode === "cu") {
        const E = gamesOf(name, "cu").filter((e) => Number.isFinite(e.p.score));
        if (!E.length) return "";
        const best = E.reduce(
            (a, e) => (!a || e.p.score > a.p.score ? e : a),
            null
        );
        const R = E.flatMap(roundsOf),
            has = R.length > 0,
            c = (f) => (has ? R.filter(f).length + "回" : "-");
        return (
            `<p class="sec">ハイスコア・記録（カウントアップ）</p><div class="sg2">` +
            cd("最高合計点", best.p.score, fmtDate(best.g.ts)) +
            cd(
                "最高の1ラウンド",
                has ? Math.max(...R.map((r) => r.sum)) : "-",
                "3投の合計"
            ) +
            cd(
                "ハットトリック",
                c((r) => r.bulls),
                "3投ともブル"
            ) +
            cd(
                "ロートン",
                c((r) => r.sum >= 100 && r.sum <= 150),
                "100〜150点"
            ) +
            cd(
                "ハイトン",
                c((r) => r.sum >= 151 && r.sum <= 179),
                "151〜179点"
            ) +
            cd(
                "トン80",
                c((r) => r.sum === 180),
                "180点"
            ) +
            `</div>${
                has
                    ? ""
                    : '<p class="leg">ラウンドごとの記録は、新しい形式で保存したゲームから集計します。</p>'
            }`
        );
    }
    const E = gamesOf(name, "01");
    if (!E.length) return "";
    const wins = E.filter((e) => e.p.win),
        avgs = E.filter((e) => e.p.turns).map(
            (e) => ((e.p.start || e.g.start) - e.p.rem) / e.p.turns
        );
    const starts = [
        ...new Set(
            wins.filter((e) => e.p.turns).map((e) => e.p.start || e.g.start)
        ),
    ].sort((a, b) => a - b);
    return (
        `<p class="sec">ハイスコア・記録（01）</p><div class="sg2">` +
        cd("勝ち数", `${wins.length} / ${E.length}`) +
        cd("最高の3投平均", avgs.length ? Math.max(...avgs).toFixed(1) : "-") +
        starts
            .map((s) =>
                cd(
                    `${s} 最少ターン上がり`,
                    Math.min(
                        ...wins
                            .filter(
                                (e) =>
                                    (e.p.start || e.g.start) === s && e.p.turns
                            )
                            .map((e) => e.p.turns)
                    ) + "ターン"
                )
            )
            .join("") +
        `</div>`
    );
}

// ---- 苦手ナンバー分析（カウントアップの命中データから）----
function analysisHtml(name) {
    const E = gamesOf(name, "cu"),
        agg = {};
    E.forEach((e) => {
        const h = e.p.hits || {};
        Object.keys(h).forEach((k) => {
            const a = agg[k] || (agg[k] = [0, 0, 0]);
            h[k].forEach((v, i) => (a[i] += v));
        });
    });
    const sum = (k) => (agg[k] || [0, 0, 0]).reduce((a, b) => a + b, 0);
    const total = Object.keys(agg).reduce((a, k) => a + sum(k), 0);
    if (total < 9) return "";
    let tr = 0,
        db = 0;
    for (let k = 1; k <= 20; k++) {
        const a = agg[k] || [0, 0, 0];
        db += a[1];
        tr += a[2];
    }
    const pct = (v) => ((v / total) * 100).toFixed(1) + "%";
    const nums = Array.from({ length: 20 }, (_, i) => i + 1).map((k) => [
        k,
        sum(k),
    ]);
    const top = [...nums]
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3)
        .filter((x) => x[1] > 0);
    const low = [...nums]
        .sort((a, b) => a[1] - b[1] || a[0] - b[0])
        .slice(0, 3);
    const list = (a) => a.map((x) => `${x[0]}（${x[1]}本）`).join("、") || "-";
    return (
        `<p class="sec">投げ方の分析（カウントアップ全${E.length}ゲーム・${total}本）</p><div class="sg2">` +
        cd("ブル率", pct(sum(25)), "25点と50点の合計") +
        cd("ミス率", pct(sum(0))) +
        cd("トリプル率", pct(tr)) +
        cd("ダブル率", pct(db), "ブルは含まない") +
        `</div><div class="panel"><p style="margin:0 0 6px"><b>よく当たる：</b>${list(
            top
        )}</p><p style="margin:0 0 6px"><b>当たりにくい：</b>${list(low)}</p>
    <p class="leg">カウントアップは狙う場所が決まっていないので、「どこに多く刺さったか」の傾向を見る指標です。</p>${hitsHtml(
        agg
    )}</div>`
    );
}
