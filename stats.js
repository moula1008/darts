// 成績ビュー：履歴から集計して折れ線グラフを描く
let sp = null,
    sm = "cu",
    sg = "game";
function histPlayers() {
    const c = {};
    loadHist().forEach((g) =>
        g.players.forEach((p) => (c[p.name] = (c[p.name] || 0) + 1))
    );
    return Object.entries(c)
        .sort((a, b) => b[1] - a[1])
        .map((x) => x[0]);
}
function series() {
    const out = [];
    loadHist()
        .filter((g) => g.mode === sm)
        .sort((a, b) => a.ts - b.ts)
        .forEach((g) =>
            g.players.forEach((p) => {
                if (p.name !== sp) return;
                let v;
                if (sm === "cu") v = p.score;
                else if (sm === "cr") {
                    if (!p.turns) return;
                    v = p.marks / p.turns;
                } else {
                    if (!p.turns) return;
                    v = ((p.start || g.start) - p.rem) / p.turns;
                }
                if (typeof v === "number" && isFinite(v))
                    out.push({ ts: g.ts, v, win: p.win, rem: p.rem });
            })
        );
    return out;
}
const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length;
function chartSvg(pts) {
    const W = 320,
        H = 190,
        L = 38,
        R = 10,
        T = 10,
        B = 24,
        n = pts.length,
        vs = pts.map((p) => p.v);
    let lo = Math.min(...vs),
        hi = Math.max(...vs);
    if (hi === lo) {
        hi += 1;
        lo -= 1;
    }
    const pad = (hi - lo) * 0.1;
    lo = Math.max(0, lo - pad);
    hi += pad;
    const d = hi - lo < 5 ? 1 : 0;
    const x = (i) =>
            L + (n === 1 ? (W - L - R) / 2 : (i * (W - L - R)) / (n - 1)),
        y = (v) => T + (1 - (v - lo) / (hi - lo)) * (H - T - B);
    let g = "";
    for (let i = 0; i <= 4; i++) {
        const v = lo + ((hi - lo) * i) / 4,
            yy = y(v).toFixed(1);
        g += `<line x1="${L}" x2="${
            W - R
        }" y1="${yy}" y2="${yy}" stroke="var(--line)"/><text x="${L - 4}" y="${
            +yy + 4
        }" text-anchor="end" font-size="10" fill="var(--mute)">${v.toFixed(
            d
        )}</text>`;
    }
    const line = (a) =>
        a.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(" ");
    const mav = vs.map((_, i) => mean(vs.slice(Math.max(0, i - 4), i + 1)));
    if (n > 1)
        g += `<polyline points="${line(
            vs
        )}" fill="none" stroke="var(--mute)" stroke-width="1.2"/>`;
    g += vs
        .map(
            (v, i) =>
                `<circle cx="${x(i).toFixed(1)}" cy="${y(v).toFixed(
                    1
                )}" r="3" fill="var(--panel)" stroke="var(--ink)" stroke-width="1.5"/>`
        )
        .join("");
    if (n > 1)
        g += `<polyline points="${line(
            mav
        )}" fill="none" stroke="var(--red)" stroke-width="2.5" stroke-linejoin="round"/>`;
    g += `<text x="${L}" y="${
        H - 6
    }" font-size="10" fill="var(--mute)">${fmtDate(pts[0].ts)}</text><text x="${
        W - R
    }" y="${H - 6}" text-anchor="end" font-size="10" fill="var(--mute)">${
        n > 1 ? fmtDate(pts[n - 1].ts) : ""
    }</text>`;
    return `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="成績の推移グラフ">${g}</svg>`;
}
function renderStats() {
    const el = $("#statsv"),
        names = histPlayers();
    if (!names.length) {
        el.innerHTML =
            '<div class="panel"><p class="mut">まだ成績がありません。ゲームを遊ぶと、ここに推移が表示されます。</p></div>';
        return;
    }
    if (!names.includes(sp)) sp = names[0];
    const seg = (items, cur, k) =>
        '<div class="seg">' +
        items
            .map(
                ([v, t]) =>
                    `<button data-${k}="${esc(String(v))}" aria-pressed="${
                        v === cur
                    }">${esc(t)}</button>`
            )
            .join("") +
        "</div>";
    const s = series(),
        isCu = sm === "cu",
        isCr = sm === "cr";
    let h =
        '<div class="panel"><label style="margin-top:0">プレイヤー</label>' +
        seg(
            names.map((n) => [n, n]),
            sp,
            "sp"
        ) +
        "<label>ゲーム</label>" +
        seg(
            [
                ["cu", "カウントアップ"],
                ["01", "01"],
                ["cr", "クリケット"],
            ],
            sm,
            "sm"
        ) +
        "<label>グラフの単位</label>" +
        seg(
            [
                ["game", "1ゲームごと"],
                ["day", "日ごと"],
            ],
            sg,
            "sg"
        ) +
        "</div>";
    h += ratingHtml(sp);
    if (!s.length) {
        h +=
            '<div class="panel"><p class="mut">このゲームの記録がまだありません。</p></div>';
    } else {
        let pts = s;
        if (sg === "day") {
            const m = new Map();
            s.forEach((o) => {
                const k = fmtDate(o.ts);
                if (!m.has(k)) m.set(k, { ts: o.ts, vs: [] });
                m.get(k).vs.push(o.v);
            });
            pts = [...m.values()].map((o) => ({ ts: o.ts, v: mean(o.vs) }));
        }
        const vs = s.map((o) => o.v),
            f = (v) => (isCu ? String(Math.round(v)) : v.toFixed(1));
        const cards = isCu
            ? [
                  ["プレイ数", s.length + "ゲーム"],
                  ["最高点", f(Math.max(...vs))],
                  ["平均点", f(mean(vs))],
                  ["直近5ゲーム平均", f(mean(vs.slice(-5)))],
              ]
            : [
                  ["プレイ数", s.length + "ゲーム"],
                  ["勝ち", s.filter((o) => o.win).length + " / " + s.length],
                  [isCr ? "MPR（全体）" : "3投平均（全体）", f(mean(vs))],
                  [
                      isCr ? "MPR（最高）" : "3投平均（最高）",
                      f(Math.max(...vs)),
                  ],
              ];
        h +=
            '<div class="sg2">' +
            cards
                .map(
                    (c) =>
                        `<div class="sc"><span>${c[0]}</span><b>${c[1]}</b></div>`
                )
                .join("") +
            "</div>";
        h += `<div class="panel"><b>${
            isCu
                ? "合計点"
                : isCr
                ? "MPR（1ラウンドあたりのマーク数）"
                : "3投平均"
        }の推移</b>${chartSvg(
            pts
        )}<p class="leg">赤線：直近5回分の移動平均</p></div>`;
        h +=
            '<div class="panel"><b>最近のゲーム</b><table><tr><th>日付</th><th>' +
            (isCu ? "得点" : isCr ? "MPR" : "3投平均") +
            "</th>" +
            (isCu ? "" : "<th>結果</th>") +
            "</tr>" +
            s
                .slice(-10)
                .reverse()
                .map(
                    (o) =>
                        `<tr><td>${fmtDate(o.ts)}</td><td>${f(o.v)}</td>${
                            isCu
                                ? ""
                                : `<td>${
                                      o.win
                                          ? "勝ち"
                                          : isCr
                                          ? "-"
                                          : "残り " + o.rem
                                  }</td>`
                        }</tr>`
                )
                .join("") +
            "</table></div>";
    }
    h += recordsHtml(sp, sm) + analysisHtml(sp);
    el.innerHTML = h;
    [
        ["sp", (v) => (sp = v)],
        ["sm", (v) => (sm = v)],
        ["sg", (v) => (sg = v)],
    ].forEach(([k, fn]) =>
        el.querySelectorAll(`[data-${k}]`).forEach(
            (b) =>
                (b.onclick = () => {
                    fn(b.dataset[k]);
                    renderStats();
                })
        )
    );
}
