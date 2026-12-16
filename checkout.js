// チェックアウト（上がり目）の計算と早見表
const CO_DARTS = (() => {
    const a = [],
        tc = (n) =>
            n === 20
                ? 0
                : n === 19
                ? 0.5
                : n === 18
                ? 1
                : n === 17
                ? 1.5
                : n === 16
                ? 2
                : 3;
    for (let n = 20; n >= 1; n--) a.push({ l: "T" + n, s: n * 3, c: tc(n) });
    for (let n = 20; n >= 1; n--)
        a.push({ l: "S" + n, s: n, c: n >= 19 ? 0.5 : 1 });
    a.push({ l: "BULL", s: 25, c: 2 });
    const pref = [
        20, 16, 8, 10, 12, 18, 4, 6, 14, 2, 1, 3, 5, 7, 9, 11, 13, 15, 17, 19,
    ];
    for (let n = 20; n >= 1; n--)
        a.push({
            l: "D" + n,
            s: n * 2,
            c: 3,
            dbl: true,
            fp: pref.indexOf(n) * 0.6,
        });
    a.push({ l: "D-BULL", s: 50, c: 3, dbl: true, fp: 3 });
    return a;
})();
function checkout(r, k, dout) {
    if (!(r >= 1) || k < 1 || r > (dout ? 170 : 180)) return null;
    const fin = new Map();
    CO_DARTS.filter((d) => !dout || d.dbl).forEach((d) => {
        const p = dout ? d.fp : d.c;
        if (!fin.has(d.s) || fin.get(d.s).p > p) fin.set(d.s, { d, p });
    });
    let best = null;
    const test = (pre, cost, rest) => {
        const f = fin.get(rest);
        if (f && (!best || cost + f.p < best.cost))
            best = { cost: cost + f.p, route: [...pre, f.d.l] };
    };
    for (let n = 1; n <= k && !best; n++) {
        if (n === 1) test([], 0, r);
        else if (n === 2) CO_DARTS.forEach((a) => test([a.l], a.c, r - a.s));
        else
            CO_DARTS.forEach((a) =>
                CO_DARTS.forEach((b) =>
                    test([a.l, b.l], a.c + b.c, r - a.s - b.s)
                )
            );
    }
    return best && best.route;
}
function coHtml(route) {
    return (
        '<div class="co"><span>上がり</span>' +
        route.map((l) => `<b>${l}</b>`).join("<i>→</i>") +
        "</div>"
    );
}
function buildCoTbl(d) {
    const rows = [];
    for (let r = S.dout ? 170 : 180; r >= 2; r--) {
        const rt = checkout(r, 3, S.dout);
        if (rt) rows.push(`<tr><td>${r}</td><td>${rt.join(" → ")}</td></tr>`);
    }
    document.getElementById("cobody").innerHTML =
        '<div class="cot"><table><tr><th>残り</th><th>投げ方（3投以内）</th></tr>' +
        rows.join("") +
        '</table></div><p class="leg">S=シングル D=ダブル T=トリプル。投げ方の一例で、他にも上がり方はあります。</p>';
    d.dataset.k = String(S.dout);
}
function renderCoTbl() {
    const d = document.getElementById("coP");
    d.classList.toggle("hide", S.mode !== "01");
    d.querySelector("summary").textContent = S.dout
        ? "チェックアウト早見表（ダブルアウト）"
        : "チェックアウト早見表（オープン）";
    if (d.open && d.dataset.k !== String(S.dout)) buildCoTbl(d);
}
document.getElementById("coP").addEventListener("toggle", () => {
    const d = document.getElementById("coP");
    if (d.open && d.dataset.k !== String(S.dout)) buildCoTbl(d);
});
