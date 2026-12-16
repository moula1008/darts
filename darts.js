const $ = (s) => document.querySelector(s);
let S = {
    mode: "cu",
    start: 501,
    dout: true,
    n: 2,
    names: ["プレイヤー1", "プレイヤー2", "プレイヤー3", "プレイヤー4"],
    log: [],
    on: false,
    mult: 1,
    hcOn: false,
    hc01: [0, 0, 0, 0],
    hcB: [0, 0, 0, 0],
};
try {
    const j = localStorage.getItem("darts");
    if (j) S = Object.assign(S, JSON.parse(j));
} catch (e) {}
const save = () => {
    try {
        localStorage.setItem("darts", JSON.stringify(S));
    } catch (e) {}
};

function seg(el, items, cur, fn) {
    el.innerHTML = "";
    items.forEach(([v, t]) => {
        const b = document.createElement("button");
        b.textContent = t;
        b.setAttribute("aria-pressed", String(v === cur));
        b.onclick = () => {
            fn(v);
            renderSetup();
        };
        el.appendChild(b);
    });
}
function renderSetup() {
    document
        .querySelectorAll(".tab")
        .forEach((b) =>
            b.setAttribute("aria-selected", String(b.dataset.mode === S.mode))
        );
    $("#o01").classList.toggle("hide", S.mode !== "01");
    $("#cuNote").classList.toggle("hide", S.mode !== "cu");
    $("#crNote").classList.toggle("hide", S.mode !== "cr");
    $("#opts").classList.toggle("hide", S.mode === "stats");
    $("#statsv").classList.toggle("hide", S.mode !== "stats");
    if (S.mode === "stats") renderStats();
    seg(
        $("#startSeg"),
        [301, 501, 701, 901].map((v) => [v, v]),
        S.start,
        (v) => (S.start = v)
    );
    seg(
        $("#doutSeg"),
        [
            [true, "ダブルアウト"],
            [false, "オープン"],
        ],
        S.dout,
        (v) => (S.dout = v)
    );
    seg(
        $("#hcSeg"),
        [
            [false, "なし"],
            [true, "あり"],
        ],
        S.hcOn,
        (v) => (S.hcOn = v)
    );
    seg(
        $("#nSeg"),
        [1, 2, 3, 4].map((v) => [v, v + "人"]),
        S.n,
        (v) => (S.n = v)
    );
    $("#names").innerHTML = "";
    const hc = S.hcOn && S.n > 1,
        is01 = S.mode === "01",
        arr = is01 ? S.hc01 : S.hcB;
    $("#hcBox").classList.toggle("hide", S.n < 2);
    $("#hcNote").classList.toggle("hide", !hc);
    $("#hcNote").textContent = is01
        ? "右の欄に、その人の持ち点を入力します。空欄は標準の持ち点です。"
        : "右の欄に、開始時に加算する点数を入力します。空欄は0点です。";
    for (let i = 0; i < S.n; i++) {
        const row = document.createElement("div");
        row.className = "nrow" + (hc ? " hc" : "");
        const inp = document.createElement("input");
        inp.type = "text";
        inp.value = S.names[i];
        inp.maxLength = 10;
        inp.setAttribute("aria-label", "プレイヤー" + (i + 1) + "の名前");
        inp.oninput = () => {
            S.names[i] = inp.value;
            save();
        };
        row.appendChild(inp);
        if (hc) {
            const h = document.createElement("input");
            h.type = "number";
            h.inputMode = "numeric";
            h.min = is01 ? 2 : 0;
            h.max = 9999;
            h.step = 1;
            h.placeholder = is01 ? "持ち点 " + S.start : "加算 0";
            h.value = arr[i] || "";
            h.setAttribute(
                "aria-label",
                "プレイヤー" + (i + 1) + (is01 ? "の持ち点" : "の加算点")
            );
            h.oninput = () => {
                arr[i] =
                    h.value === "" ? 0 : Math.max(0, Math.floor(+h.value) || 0);
                save();
            };
            row.appendChild(h);
        }
        $("#names").appendChild(row);
    }
    save();
    renderRank();
    renderData();
}
document.querySelectorAll(".tab").forEach(
    (b) =>
        (b.onclick = () => {
            S.mode = b.dataset.mode;
            renderSetup();
        })
);
$("#go").onclick = () => {
    const hc = S.hcOn && S.n > 1;
    S.starts = Array.from({ length: S.n }, (_, i) =>
        hc && S.mode === "01" && S.hc01[i] >= 2 ? S.hc01[i] : S.start
    );
    S.bonus = Array.from({ length: S.n }, (_, i) =>
        hc && S.mode !== "01" ? Math.max(0, S.hcB[i] || 0) : 0
    );
    S.log = [];
    S.mult = 1;
    S.on = true;
    S.gid = Date.now();
    S.saved = null;
    save();
    show();
};
let armT;
$("#reset").onclick = () => {
    const b = $("#reset");
    if (S.log.length && !replay().over && !b.dataset.arm) {
        b.dataset.arm = 1;
        b.textContent = "もう一度押すと終了";
        clearTimeout(armT);
        armT = setTimeout(() => {
            delete b.dataset.arm;
            b.textContent = "設定に戻る";
        }, 3000);
        return;
    }
    clearTimeout(armT);
    delete b.dataset.arm;
    b.textContent = "設定に戻る";
    S.on = false;
    S.log = [];
    save();
    show();
};
$("#undo").onclick = () => {
    S.log.pop();
    save();
    render();
};

function st(p) {
    return (S.starts && S.starts[p]) || S.start;
}
function bo(p) {
    return (S.bonus && S.bonus[p]) || 0;
}
function replay() {
    const n = S.n,
        T = [],
        rem = Array.from({ length: n }, (_, p) => st(p));
    let over = false,
        winner = -1;
    const C = crInit(n);
    for (const d of S.log) {
        let t = T[T.length - 1];
        if (!t || t.done) {
            const p = T.length % n;
            t = { p, darts: [], done: false, bust: false, start: rem[p] };
            T.push(t);
        }
        t.darts.push(d);
        if (S.mode === "cu") {
            if (t.darts.length === 3) t.done = true;
        } else if (S.mode === "cr") {
            crDart(C, t, d);
            if (t.darts.length === 3) t.done = true;
            if (C.win >= 0 && !over) {
                over = true;
                winner = C.win;
                t.done = true;
            }
        } else {
            const r = t.start - t.darts.reduce((a, x) => a + x.s, 0);
            if (r < 0 || (S.dout && r === 1) || (r === 0 && S.dout && !d.dbl)) {
                t.bust = true;
                t.done = true;
            } else if (r === 0) {
                t.done = true;
                t.win = true;
                winner = t.p;
                over = true;
            } else if (t.darts.length === 3) t.done = true;
            if (t.done && !t.bust) rem[t.p] = r;
        }
    }
    const last = T[T.length - 1];
    if (S.mode === "cu") over = T.length === 8 * n && last && last.done;
    if (S.mode === "cr" && !over)
        over = T.length === CR_ROUNDS * n && !!last && last.done;
    if (S.mode === "cr" && over && winner < 0) winner = crFinal(C, n);
    const cur = last && !last.done ? last.p : T.length % n;
    return {
        T,
        rem,
        over,
        winner,
        cur,
        C,
        open: last && !last.done ? last : null,
    };
}
const tsum = (t) => (t.bust ? 0 : t.darts.reduce((a, x) => a + x.s, 0));

function addDart(base) {
    const m = S.mult;
    let s,
        l,
        dbl = false;
    if (base === 0) {
        s = 0;
        l = "ミス";
    } else if (base === 25) {
        s = m === 2 ? 50 : 25;
        l = m === 2 ? "D-BULL" : "BULL";
        dbl = m === 2;
    } else {
        s = base * m;
        l = (m === 1 ? "" : m === 2 ? "D" : "T") + base;
        dbl = m === 2;
    }
    S.log.push({ s, l, dbl });
    S.mult = 1;
    save();
    render();
}

function buildPad() {
    $("#mult").innerHTML = "";
    [
        [1, "シングル"],
        [2, "ダブル"],
        [3, "トリプル"],
    ].forEach(([v, t]) => {
        const b = document.createElement("button");
        b.textContent = t;
        b.dataset.m = v;
        b.onclick = () => {
            S.mult = v;
            render();
        };
        $("#mult").appendChild(b);
    });
    const g = $("#grid");
    g.innerHTML = "";
    for (let i = 1; i <= 20; i++) {
        const b = document.createElement("button");
        b.textContent = i;
        b.onclick = () => addDart(i);
        g.appendChild(b);
    }
    const bl = document.createElement("button");
    bl.className = "wide";
    bl.id = "bull";
    bl.textContent = "ブル";
    bl.onclick = () => addDart(25);
    g.appendChild(bl);
    const ms = document.createElement("button");
    ms.className = "wide";
    ms.textContent = "ミス（0点）";
    ms.onclick = () => {
        S.mult = 1;
        addDart(0);
    };
    g.appendChild(ms);
}

function render() {
    const R = replay(),
        n = S.n,
        P = $("#players");
    P.innerHTML = "";
    const tot = Array(n).fill(0),
        cnt = Array(n).fill(0);
    R.T.forEach((t) => {
        if (t.done) {
            tot[t.p] += tsum(t);
            cnt[t.p]++;
        }
    });
    for (let p = 0; p < n; p++) {
        const on = !R.over && R.cur === p;
        const d = document.createElement("div");
        d.className = "pl" + (on ? " on" : "");
        const mine = R.T.filter((t) => t.p === p);
        let big, sub;
        if (S.mode === "cu") {
            big =
                tot[p] +
                bo(p) +
                (on && R.open ? R.open.darts.reduce((a, x) => a + x.s, 0) : 0);
            sub =
                `ラウンド ${Math.min(mine.length || 1, 8)} / 8` +
                (cnt[p] ? `・平均 ${(tot[p] / cnt[p]).toFixed(1)}` : "");
        } else if (S.mode === "cr") {
            big = S.n > 1 ? R.C.pts[p] : R.C.mk[p];
            sub =
                `${S.n > 1 ? "得点" : "マーク数"}・ラウンド ${Math.min(
                    mine.length || 1,
                    CR_ROUNDS
                )} / ${CR_ROUNDS}` +
                (cnt[p] ? `・MPR ${(R.C.mk[p] / cnt[p]).toFixed(2)}` : "") +
                (S.n > 1 ? `・${R.C.m[p].filter((v) => v >= 3).length}/7` : "");
        } else {
            big = R.rem[p];
            const avg = cnt[p] ? ((st(p) - R.rem[p]) / cnt[p]).toFixed(1) : "-";
            sub = `3投平均 ${avg}`;
        }
        let chips = "";
        mine.slice(-(on ? 1 : 2)).forEach((t) => {
            if (on && !t.done) return;
            chips += t.bust
                ? '<span class="chip bust">バースト</span>'
                : `<span class="chip">${tsum(t)}</span>`;
        });
        if (on && R.open) {
            chips =
                R.open.darts
                    .map((x) => `<span class="chip">${x.l}</span>`)
                    .join("") +
                '<span class="chip now">' +
                (R.open.darts.length < 3 ? "…" : "") +
                "</span>";
        } else if (on) {
            chips = '<span class="chip now">投げてください</span>';
        }
        const tag =
            S.mode === "01"
                ? st(p) !== S.start
                    ? ` <small>(${st(p)}スタート)</small>`
                    : ""
                : bo(p) > 0
                ? ` <small>(+${bo(p)})</small>`
                : "";
        let co = "";
        if (S.mode === "01" && !R.over) {
            const op = on ? R.open : null,
                left = 3 - (op ? op.darts.length : 0),
                cur =
                    R.rem[p] - (op ? op.darts.reduce((a, x) => a + x.s, 0) : 0),
                rt = checkout(cur, left, S.dout);
            if (rt) co = coHtml(rt);
        }
        d.innerHTML = `<div class="nm">${esc(
            S.names[p] || "P" + (p + 1)
        )}${tag}</div><div class="big">${big}</div><div class="sub">${sub}</div><div class="chips">${chips}</div>${co}`;
        P.appendChild(d);
    }
    const rk = syncRank(R, tot);
    renderHits(R);
    renderCoTbl();
    // banner
    const B = $("#banner");
    B.innerHTML = "";
    if (R.over) {
        let msg;
        if (S.mode === "cu") {
            const ad = tot.map((v, p) => v + bo(p)),
                max = Math.max(...ad);
            const w = ad
                .map((v, i) => (v === max ? i : -1))
                .filter((i) => i >= 0);
            msg =
                n === 1
                    ? `終了！ 合計 ${tot[0]} 点`
                    : (w.length > 1 ? "引き分け " : "") +
                      w.map((i) => S.names[i]).join("・") +
                      (w.length > 1 ? "" : ` の勝ち（${max}点）`);
        } else if (S.mode === "cr" && n === 1)
            msg = `終了！ ${
                R.C.m[0].filter((v) => v >= 3).length
            }/7クローズ・MPR ${(R.C.mk[0] / Math.max(1, cnt[0])).toFixed(2)}`;
        else if (S.mode === "cr" && R.winner < 0) msg = "引き分け";
        else msg = `${S.names[R.winner]} の勝ち！`;
        if (rk.length) msg += "　🏆 " + rk.join("、");
        B.innerHTML = `<div class="banner" role="status">${esc(msg)}</div>`;
    } else if (
        R.T.length &&
        R.T[R.T.length - 1].bust &&
        R.T[R.T.length - 1].done
    ) {
        B.innerHTML =
            '<div class="banner" style="background:var(--red)" role="status">バースト。得点は無効です</div>';
    }
    // pad state
    document
        .querySelectorAll("#mult button")
        .forEach((b) =>
            b.setAttribute("aria-pressed", String(+b.dataset.m === S.mult))
        );
    document.querySelectorAll("#grid button").forEach((b) => {
        const v = +b.textContent;
        b.hidden = S.mode === "cr" && v >= 1 && v < 15;
        b.disabled = R.over;
    });
    $("#bull").disabled = R.over || S.mult === 3;
    $("#undo").disabled = !S.log.length;
    // table
    const tb = $("#tbl");
    if (S.mode === "cu") {
        let h =
            "<table><tr><th>R</th>" +
            S.names
                .slice(0, n)
                .map((x) => `<th>${esc(x)}</th>`)
                .join("") +
            "</tr>";
        for (let r = 0; r < 8; r++) {
            const curR =
                !R.over &&
                Math.floor(
                    R.T.filter((t) => t.p === R.cur).length - (R.open ? 1 : 0)
                ) === r;
            h += `<tr${curR ? ' class="cur"' : ""}><td>${r + 1}</td>`;
            for (let p = 0; p < n; p++) {
                const t = R.T.filter((x) => x.p === p)[r];
                h += `<td>${t && t.done ? tsum(t) : "・"}</td>`;
            }
            h += "</tr>";
        }
        if (tot.some((_, p) => bo(p) > 0))
            h +=
                "<tr><td>ハンデ</td>" +
                tot.map((_, p) => `<td>+${bo(p)}</td>`).join("") +
                "</tr>";
        h +=
            "<tr><td>計</td>" +
            tot.map((v, p) => `<td>${v + bo(p)}</td>`).join("") +
            "</tr></table>";
        tb.innerHTML = h;
        tb.classList.remove("hide");
    } else if (S.mode === "cr") {
        tb.innerHTML = crTable(R);
        tb.classList.remove("hide");
    } else {
        const hist = R.T.filter((t) => t.done);
        if (!hist.length) {
            tb.classList.add("hide");
        } else {
            tb.classList.remove("hide");
            tb.innerHTML =
                "<table><tr><th>投</th><th>名前</th><th>内訳</th><th>得点</th></tr>" +
                hist
                    .slice(-8)
                    .reverse()
                    .map(
                        (t, i) =>
                            `<tr><td>${hist.length - i}</td><td>${esc(
                                S.names[t.p]
                            )}</td><td>${t.darts
                                .map((x) => x.l)
                                .join(" ")}</td><td>${
                                t.bust ? "バースト" : tsum(t)
                            }</td></tr>`
                    )
                    .join("") +
                "</table>";
        }
    }
}
let openRank = -1,
    hp = 0,
    dMsg = "",
    armD = false;
function info(d) {
    const l = d.l;
    if (l === "ミス") return { b: 0, m: 1 };
    if (l === "BULL") return { b: 25, m: 1 };
    if (l === "D-BULL") return { b: 25, m: 2 };
    const m = l[0] === "T" ? 3 : l[0] === "D" ? 2 : 1;
    return { b: parseInt(m > 1 ? l.slice(1) : l), m };
}
function hitsOf(R, p) {
    const h = {};
    R.T.forEach((t) => {
        if (t.p === p)
            t.darts.forEach((d) => {
                const i = info(d);
                (h[i.b] = h[i.b] || [0, 0, 0])[i.m - 1]++;
            });
    });
    return h;
}
function hitsHtml(h) {
    const keys = [...Array(20).keys()].map((i) => i + 1).concat([25, 0]);
    const tot = (k) => (h[k] || [0, 0, 0]).reduce((a, x) => a + x, 0);
    const max = Math.max(1, ...keys.map(tot));
    return (
        '<div class="hg">' +
        keys
            .map((k) => {
                const c = h[k] || [0, 0, 0],
                    t = tot(k);
                const nm = k === 25 ? "BULL" : k === 0 ? "ミス" : k;
                const sub =
                    k === 0
                        ? ""
                        : k === 25
                        ? `25:${c[0]} 50:${c[1]}`
                        : `S${c[0]} D${c[1]} T${c[2]}`;
                return `<div class="hc" style="--a:${Math.round(
                    (t / max) * 55
                )}%"><span class="hn">${nm}</span><span class="hv">${t}</span><span class="hs">${sub}</span></div>`;
            })
            .join("") +
        "</div>"
    );
}
function renderHits(R) {
    if (hp >= S.n) hp = 0;
    const el = $("#hits");
    let h = '<div class="rh"><b>命中カウント</b></div>';
    if (S.n > 1)
        h +=
            '<div class="seg" id="hpSeg">' +
            S.names
                .slice(0, S.n)
                .map(
                    (x, i) =>
                        `<button data-p="${i}" aria-pressed="${i === hp}">${esc(
                            x
                        )}</button>`
                )
                .join("") +
            "</div>";
    h += hitsHtml(hitsOf(R, hp));
    el.innerHTML = h;
    el.querySelectorAll("#hpSeg button").forEach(
        (b) =>
            (b.onclick = () => {
                hp = +b.dataset.p;
                render();
            })
    );
}
function syncRank(R, tot) {
    if (!S.gid) {
        S.gid = Date.now();
        S.saved = null;
    }
    const id = String(S.gid);
    let a = loadHist();
    if (!R.over && S.saved === S.gid) {
        a = a.filter((g) => g.id !== id);
        saveHist(a);
        S.saved = null;
        save();
    }
    if (R.over && S.saved !== S.gid) {
        const cnt = Array(S.n).fill(0);
        R.T.forEach((t) => {
            if (t.done) cnt[t.p]++;
        });
        const players = S.names.slice(0, S.n).map((nm, p) => {
            const o = {
                name: nm || "P" + (p + 1),
                turns: cnt[p],
                hits: hitsOf(R, p),
            };
            if (S.mode === "01" && st(p) !== S.start) o.start = st(p);
            if (bo(p)) o.bonus = bo(p);
            if (S.mode === "cu") o.score = tot[p];
            else if (S.mode === "cr") {
                o.score = R.C.pts[p] - bo(p);
                o.marks = R.C.mk[p];
                o.closed = R.C.m[p].filter((v) => v >= 3).length;
                o.win = p === R.winner;
            } else {
                o.rem = R.rem[p];
                o.win = p === R.winner;
            }
            return o;
        });
        a = a.filter((g) => g.id !== id);
        a.push({
            id,
            mode: S.mode,
            start: S.mode === "01" ? S.start : undefined,
            dout: S.mode === "01" ? S.dout : undefined,
            ts: S.gid,
            players,
            log: S.log.map((d) => d.l),
        });
        a.sort((x, y) => x.ts - y.ts);
        saveHist(a);
        S.saved = S.gid;
        save();
    }
    const msgs = [];
    if (R.over && S.mode === "cu")
        topFromHist()
            .slice(0, 5)
            .forEach((x, i) => {
                if (x.id === id) msgs.push(`${x.name} ${i + 1}位`);
            });
    renderRank();
    return msgs;
}
function renderRank() {
    const p = $("#rankp");
    p.classList.toggle("hide", S.mode !== "cu");
    const a = topFromHist().slice(0, 5);
    let h = '<div class="rh"><b>カウントアップ ベスト5</b></div>';
    if (!a.length) h += '<p class="mut">まだ記録がありません</p>';
    else
        h +=
            '<ol class="rank">' +
            a
                .map(
                    (x, i) =>
                        `<li><button data-i="${i}" aria-expanded="${
                            openRank === i
                        }"><span class="rn">${i + 1}</span><span class="rs">${
                            x.score
                        }</span><span class="rm">${esc(x.name)}・${x.date}　${
                            openRank === i ? "▲" : "▼ 命中"
                        }</span></button>${
                            openRank === i ? hitsHtml(x.hits || {}) : ""
                        }</li>`
                )
                .join("") +
            "</ol>";
    p.innerHTML = h;
    p.querySelectorAll("li>button").forEach(
        (b) =>
            (b.onclick = () => {
                const i = +b.dataset.i;
                openRank = openRank === i ? -1 : i;
                renderRank();
            })
    );
}
function renderData() {
    const el = $("#data"),
        n = loadHist().length;
    el.innerHTML = `<div class="rh"><b>データ</b><span class="mut">保存済み ${n} ゲーム</span></div>
  <div class="ctl" style="margin-top:0"><button id="dEx" ${
      n ? "" : "disabled"
  }>書き出し</button><button id="dIm">読み込み</button></div>
  <input type="file" id="dFile" accept="application/json,.json" class="hide" aria-label="データファイルを選択">
  <button id="dClr" class="small" style="margin-top:8px" ${
      n ? "" : "disabled"
  }>${armD ? "もう一度押すと全消去" : "全データを消去"}</button>
  <p class="mut" role="status" style="margin-top:8px;font-size:13px">${
      dMsg || "ブラウザを変える前に、書き出しておくと安心です"
  }</p>`;
    $("#dEx").onclick = () => {
        exportData();
        dMsg = "書き出しました";
        renderData();
    };
    $("#dIm").onclick = () => $("#dFile").click();
    $("#dFile").onchange = (e) => {
        const f = e.target.files[0];
        if (f)
            importData(f, (m) => {
                dMsg = m;
                renderData();
                renderRank();
            });
    };
    $("#dClr").onclick = () => {
        if (!armD) {
            armD = true;
            renderData();
            setTimeout(() => {
                armD = false;
                renderData();
            }, 3000);
            return;
        }
        saveHist([]);
        armD = false;
        openRank = -1;
        dMsg = "全データを消去しました";
        renderData();
        renderRank();
    };
}
function esc(s) {
    return String(s).replace(
        /[&<>"]/g,
        (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c])
    );
}
function show() {
    $("#setup").classList.toggle("hide", S.on);
    $("#game").classList.toggle("hide", !S.on);
    if (S.on) render();
    else renderSetup();
}
buildPad();
show();
