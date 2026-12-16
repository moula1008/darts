// クリケット（15〜20とブル、得点あり・15ラウンド）
const CR_NUMS = [20, 19, 18, 17, 16, 15, 25],
    CR_ROUNDS = 15;
function crInit(n) {
    return {
        m: Array.from({ length: n }, () => Array(7).fill(0)),
        pts: Array.from({ length: n }, (_, p) => bo(p)),
        mk: Array(n).fill(0),
        win: -1,
    };
}
function crDart(C, t, d) {
    const i = info(d),
        k = CR_NUMS.indexOf(i.b);
    if (k < 0) return;
    const p = t.p,
        n = C.m.length;
    for (let x = 0; x < i.m; x++) {
        C.mk[p]++;
        if (C.m[p][k] < 3) C.m[p][k]++;
        else if (C.m.some((r, q) => q !== p && r[k] < 3)) C.pts[p] += i.b;
    }
    if (
        C.win < 0 &&
        C.m[p].every((v) => v >= 3) &&
        (n === 1 || C.pts.every((v, q) => q === p || v <= C.pts[p]))
    )
        C.win = p;
}
function crFinal(C, n) {
    if (n === 1) return -1;
    const max = Math.max(...C.pts),
        w = C.pts.map((v, i) => (v === max ? i : -1)).filter((i) => i >= 0);
    return w.length === 1 ? w[0] : -1;
}
function crTable(R) {
    const n = S.n,
        sym = ["", "／", "✕", "◎"];
    let h =
        '<table class="crt"><tr><th></th>' +
        S.names
            .slice(0, n)
            .map(
                (x, p) =>
                    `<th class="${p === R.cur && !R.over ? "cur" : ""}">${esc(
                        x
                    )}</th>`
            )
            .join("") +
        "</tr>";
    CR_NUMS.forEach((num, k) => {
        const dead = n > 1 && R.C.m.every((r) => r[k] >= 3);
        h +=
            `<tr${dead ? ' class="dead"' : ""}><td>${
                num === 25 ? "B" : num
            }</td>` +
            R.C.m
                .map(
                    (r) =>
                        `<td class="${r[k] >= 3 ? "cl" : ""}">${sym[r[k]]}</td>`
                )
                .join("") +
            "</tr>";
    });
    if (n > 1)
        h +=
            "<tr><td>得点</td>" +
            R.C.pts.map((v) => `<td>${v}</td>`).join("") +
            "</tr>";
    return (
        h +
        '</table><p class="leg">／=1マーク　✕=2マーク　◎=クローズ。全員がクローズした数字は、得点になりません。</p>'
    );
}
