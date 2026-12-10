import type { SfqcHelpers } from "./helpers";

/** Mounts Part 3 & 4 interactive CSS constructor and chain-product figures. */
export function mountCodeFigures(h: SfqcHelpers): void {
  const { L, on, $, $$, tx, press, basisOf, inSpan, dot, makeLattice, verdict, latSVG, bindLattice } = h;

  /* ---------- Step 12: CSS constructor ---------- */
  (() => {
    const root = $("#fig-css");
    if (!root) return;
    const tbl = $(".mat", root);
    const ovg = $(".ovg", root);
    const out = $(".out", root);
    const keys = $$("[data-k]", root);
    const rows = (a: string[]) => a.map((r) => [...r].map(Number));
    const H7 = ["1010101", "0110011", "0001111"];
    const lat = (cyc: boolean) => {
      const Lt = makeLattice(3, 3, cyc);
      return { X: Lt.rowsX, Z: Lt.rowsZ };
    };
    const PRE: Record<string, { X: number[][]; Z: number[][] }> = {
      rep: { X: [], Z: rows(["110", "011"]) },
      c422: { X: rows(["1111"]), Z: rows(["1111"]) },
      steane: { X: rows(H7), Z: rows(H7) },
      shor: {
        X: rows(["111111000", "000111111"]),
        Z: rows(["110000000", "011000000", "000110000", "000011000", "000000110", "000000011"]),
      },
      surface: lat(false),
      toric: lat(true),
      broken: { X: rows(["110"]), Z: rows(["011"]) },
    };
    let n = 0;
    let HX: number[][] = [];
    let HZ: number[][] = [];
    let ex: number[] = [];
    let ez: number[] = [];
    const load = (k: string) => {
      const p = PRE[k];
      n = (p.X[0] || p.Z[0]).length;
      HX = p.X.map((r) => r.slice());
      HZ = p.Z.map((r) => r.slice());
      ex = new Array(n).fill(0);
      ez = new Array(n).fill(0);
    };
    const mask = (r: number[]) => r.reduce((m, v, j) => (v ? m | (1 << j) : m), 0);
    const pop = (x0: number) => {
      let x = x0 - ((x0 >>> 1) & 0x55555555);
      x = (x & 0x33333333) + ((x >>> 2) & 0x33333333);
      return (((x + (x >>> 4)) & 0x0f0f0f0f) * 0x01010101) >>> 24;
    };
    const dist = (Hd: number[][], Hs: number[][]) => {
      const D = Hd.map(mask);
      const B: { v: number; p: number }[] = [];
      for (let v of Hs.map(mask)) {
        for (const b of B) if ((v >>> b.p) & 1) v ^= b.v;
        if (!v) continue;
        const p = 31 - Math.clz32(v);
        for (const b of B) if ((b.v >>> p) & 1) b.v ^= v;
        B.push({ v, p });
      }
      let best = 99;
      for (let e = 1; e < 1 << n; e++) {
        const w = pop(e);
        if (w >= best) continue;
        let ok = true;
        for (const r of D)
          if (pop(r & e) & 1) {
            ok = false;
            break;
          }
        if (!ok) continue;
        let t = e;
        for (const b of B) if ((t >>> b.p) & 1) t ^= b.v;
        if (t) best = w;
      }
      return best === 99 ? null : best;
    };
    const render = (focus?: [string, number]) => {
      const sZ = HZ.map((r) => dot(r, ex) & 1);
      const sX = HX.map((r) => dot(r, ez) & 1);
      const cols = n + 2;
      const cells = (r: number[], key: string, cls: string, lab: string) =>
        r
          .map(
            (v, j) =>
              `<td><button type="button" data-r="${key}" data-c="${j}" class="${v ? cls : ""}" aria-pressed="${!!v}" aria-label="${lab}${L(", qubit ", "，量子比特 ")}${j}">${v}</button></td>`,
          )
          .join("");
      const rowName = (i: number) => L(`row ${i}`, `第 ${i} 行`);
      let h = `<thead><tr><th scope="col">${L("qubit", "量子比特")}</th>${Array.from({ length: n }, (_, j) => `<th scope="col">${j}</th>`).join("")}<th scope="col" class="synh">${L("syn&shy;drome", "校正子")}</th></tr></thead><tbody>`;
      h += `<tr><th scope="row">${L("bit flips", "比特翻转")} ${tx("e_x")}</th>${cells(ex, "ex", "b1", L("bit flip", "比特翻转"))}<td></td></tr><tr><th scope="row">${L("sign flips", "符号翻转")} ${tx("e_z")}</th>${cells(ez, "ez", "s1", L("sign flip", "符号翻转"))}<td></td></tr>`;
      h += `<tr class="sec"><th colspan="${cols}">${L(`${tx("H_Z")}: bit-parity checks, which read ${tx("e_x")}`, `${tx("H_Z")}：比特奇偶校验，读取 ${tx("e_x")}`)}</th></tr>`;
      h += HZ.length
        ? HZ.map(
            (r, i) =>
              `<tr><th scope="row">${rowName(i)}</th>${cells(r, `z${i}`, "b1", L(`bit-parity row ${i}`, `比特奇偶校验第 ${i} 行`))}<td><span class="syn${sZ[i] ? " b" : ""}">${sZ[i]}</span></td></tr>`,
          ).join("")
        : `<tr><td colspan="${cols}" class="none">${L("none", "无")}</td></tr>`;
      h += `<tr class="sec"><th colspan="${cols}">${L(`${tx("H_X")}: phase-parity checks, which read ${tx("e_z")}`, `${tx("H_X")}：相位奇偶校验，读取 ${tx("e_z")}`)}</th></tr>`;
      h += HX.length
        ? HX.map(
            (r, i) =>
              `<tr><th scope="row">${rowName(i)}</th>${cells(r, `x${i}`, "s1", L(`phase-parity row ${i}`, `相位奇偶校验第 ${i} 行`))}<td><span class="syn${sX[i] ? " s" : ""}">${sX[i]}</span></td></tr>`,
          ).join("")
        : `<tr><td colspan="${cols}" class="none">${L("none", "无")}</td></tr>`;
      tbl.innerHTML = `${h}</tbody>`;
      let bad = 0;
      if (HX.length && HZ.length) {
        let g = `<table class="mat og"><thead><tr><th></th><th colspan="${HZ.length}" class="axl">${L(`row of ${tx("H_Z")}`, `${tx("H_Z")} 的行`)}</th></tr><tr><th class="axl">${L(`row of ${tx("H_X")}`, `${tx("H_X")} 的行`)}</th>${HZ.map((_, j) => `<th scope="col">${j}</th>`).join("")}</tr></thead><tbody>`;
        HX.forEach((r, i) => {
          g += `<tr><th scope="row">${i}</th>${HZ.map((z) => {
            const c = dot(r, z);
            if (c & 1) bad++;
            return `<td class="${c & 1 ? "odd" : c ? "ev" : ""}">${c}</td>`;
          }).join("")}</tr>`;
        });
        ovg.innerHTML = `${g}</tbody></table>`;
      } else
        ovg.innerHTML = `<p class="small">${L("Nothing to compare: one of the two matrices has no rows.", "无可比较：两个矩阵中有一个没有行。")}</p>`;
      const rX = basisOf(HX).length;
      const rZ = basisOf(HZ).length;
      const k = n - rX - rZ;
      let s = "";
      if (bad)
        s += L(
          `<p class="verdict bad"><b>Not a CSS code.</b> ${bad} ${bad === 1 ? "pair shares" : "pairs share"} an odd number of qubits (orange). Such checks anticommute, so no state gives them all definite answers, and ${tx("k")} and ${tx("d")} are undefined.</p>`,
          `<p class="verdict bad"><b>不是 CSS 码：</b>有 ${bad} 对校验共享奇数个量子比特（橙色）。这样的校验反对易，所以没有哪个态能让它们都有确定的答案，${tx("k")} 和 ${tx("d")} 也就无从谈起。</p>`,
        );
      else {
        s += L(
          `<p class="verdict"><b>Valid CSS code.</b> Every phase-parity row shares an even number of qubits with every bit-parity row.</p><p>Stored qubits: ${tx(`k = n - \\rank H_X - \\rank H_Z = ${n} - ${rX} - ${rZ} = ${k}`)}.</p>`,
          `<p class="verdict"><b>合格的 CSS 码：</b>每个相位奇偶校验行与每个比特奇偶校验行都共享偶数个量子比特。</p><p>存储的量子比特数：${tx(`k = n - \\rank H_X - \\rank H_Z = ${n} - ${rX} - ${rZ} = ${k}`)}。</p>`,
        );
        if (k > 0) {
          if (n > 20)
            s += L(
              "<p>Distance: too many qubits to search in the browser.</p>",
              "<p>码距：量子比特太多，无法在浏览器里搜索。</p>",
            );
          else {
            const dx = dist(HZ, HX) ?? 0;
            const dz = dist(HX, HZ) ?? 0;
            const code = tx(`[[${n}, ${k}, ${Math.min(dx, dz)}]]`);
            s += L(
              `<p>Fewest flips in a logical operator: ${dx} for bit flips and ${dz} for sign flips, so this is a ${code} code.</p>`,
              `<p>逻辑算符中最少的翻转数：比特翻转为 ${dx}，符号翻转为 ${dz}，所以这是一个 ${code} 码。</p>`,
            );
          }
        } else
          s += L(
            "<p>No qubit is stored, so there are no logical operators.</p>",
            "<p>没有存储任何量子比特，所以也没有逻辑算符。</p>",
          );
      }
      if (ex.includes(1) || ez.includes(1)) {
        const det = sZ.includes(1) || sX.includes(1);
        if (det) {
          const v = (x: number[]) => (x.length ? `(${x.join(", ")})` : L("\\text{none}", "\\text{无}"));
          s += L(
            `<p>Syndrome: ${tx(`s_Z = ${v(sZ)}`)}, ${tx(`s_X = ${v(sX)}`)}. The flips are detected.</p>`,
            `<p>校正子：${tx(`s_Z = ${v(sZ)}`)}，${tx(`s_X = ${v(sX)}`)}。校验探测到了这些翻转。</p>`,
          );
        } else if (!bad) {
          const lx = !inSpan(basisOf(HX), ex);
          const lz = !inSpan(basisOf(HZ), ez);
          s += L(
            `<p>No check fires. ${lx || lz ? `These flips are a logical ${lx && lz ? "bit flip and sign flip" : lx ? "bit flip" : "sign flip"}: the stored data changed unnoticed.` : "These flips equal a product of checks, so the data is unchanged."}</p>`,
            `<p>没有校验报警。${lx || lz ? `这些翻转构成一次${lx && lz ? "逻辑比特翻转，外加一次逻辑符号翻转" : lx ? "逻辑比特翻转" : "逻辑符号翻转"}：存储的数据在不知不觉中变了。` : "这些翻转等于若干校验的乘积，所以数据没有改变。"}</p>`,
          );
        }
      } else
        s += L(
          '<p class="small">Click cells in the two top rows to place bit flips and sign flips.</p>',
          '<p class="small">点击最上面两行的单元格，放置比特翻转和符号翻转。</p>',
        );
      out.innerHTML = s;
      if (focus) {
        const b = tbl.querySelector<HTMLElement>(`[data-r="${focus[0]}"][data-c="${focus[1]}"]`);
        if (b) b.focus();
      }
    };
    on(root, "click", (e) => {
      const b = (e.target as Element).closest<HTMLElement>("button");
      if (!b) return;
      if (b.dataset.k) {
        load(b.dataset.k);
        press(keys, b);
        render();
      } else if (b.dataset.r) {
        const r = b.dataset.r;
        const j = +(b.dataset.c ?? 0);
        const v = r === "ex" ? ex : r === "ez" ? ez : r[0] === "z" ? HZ[+r.slice(1)] : HX[+r.slice(1)];
        v[j] ^= 1;
        render([r, j]);
      } else if (b.dataset.e) {
        const a = b.dataset.e;
        const z = () => new Array(n).fill(0);
        if (a === "z+") HZ.push(z());
        if (a === "x+") HX.push(z());
        if (a === "z-") HZ.pop();
        if (a === "x-") HX.pop();
        if (a === "n+" && n < 20) {
          n++;
          for (const r of [ex, ez, ...HX, ...HZ]) r.push(0);
        }
        if (a === "n-" && n > 1) {
          n--;
          for (const r of [ex, ez, ...HX, ...HZ]) r.pop();
        }
        press(keys, null);
        render();
      }
    });
    load("steane");
    render();
  })();

  /* ---------- Step 14: product of two chains ---------- */
  (() => {
    const root = $("#fig-product");
    if (!root) return;
    const svg = $<SVGSVGElement>("svg", root);
    const st = $(".status", root);
    const info = $(".info", root);
    let d = 3;
    let cyc = false;
    let mode = "x";
    let Lt: ReturnType<typeof makeLattice>;
    let ex = new Uint8Array(0);
    let ez = new Uint8Array(0);
    let prev = new Set<string>();
    const build = () => {
      Lt = makeLattice(d, d, cyc);
      ex = new Uint8Array(Lt.n);
      ez = new Uint8Array(Lt.n);
      prev = new Set();
    };
    const draw = () => {
      const r = latSVG(Lt, ex, ez, { chains: true, edges: true }, prev);
      svg.setAttribute("viewBox", r.vb);
      svg.style.maxWidth = `${Math.round(r.vw * 1.45)}px`;
      svg.innerHTML = r.s;
      prev = r.lit;
      st.textContent =
        verdict(Lt, ex, ez) +
        (cyc
          ? ""
          : L(
              ` The distance is ${d}: a logical chain needs ${d} flips to cross the patch.`,
              `码距为 ${d}：一条逻辑链需要 ${d} 次翻转才能横穿这块区域。`,
            ));
    };
    bindLattice(svg, (i) => {
      (mode === "x" ? ex : ez)[i] ^= 1;
      draw();
    });
    const part = (v: number) =>
      v % 2 ? L(`check ${(v - 1) / 2}`, `校验 ${(v - 1) / 2}`) : L(`bit ${v / 2}`, `比特 ${v / 2}`);
    const hover = (t: SVGElement | null) => {
      for (const m of $$(".on.cm", svg)) m.classList.remove("on");
      if (!t) {
        info.textContent = L(
          "Point at any qubit or check to see the pair it comes from.",
          "指向任意一个量子比特或校验，可以看到它来自哪一对。",
        );
        return;
      }
      const x = +(t.dataset.x ?? 0);
      const y = +(t.dataset.y ?? 0);
      const kind =
        t.dataset.q !== undefined
          ? L("qubit", "量子比特")
          : t.dataset.k === "zc"
            ? L("bit-parity check", "比特奇偶校验")
            : L("phase-parity check", "相位奇偶校验");
      const a = svg.querySelector(`[data-cx="${x}"]`);
      const b = svg.querySelector(`[data-cy="${y}"]`);
      if (a) a.classList.add("on");
      if (b) b.classList.add("on");
      info.innerHTML = L(
        `This ${kind} is ${part(x)} of chain 1 ${tx("\\times")} ${part(y)} of chain 2.`,
        `这个${kind}是链 1 的${part(x)} ${tx("\\times")} 链 2 的${part(y)}。`,
      );
    };
    on(svg, "pointerover", (e) => hover((e.target as Element).closest<SVGElement>("[data-x]")));
    on(svg, "focusin", (e) => hover((e.target as Element).closest<SVGElement>("[data-x]")));
    on(svg, "pointerleave", () => hover(null));
    const ds = $$("[data-d]", root);
    const cs = $$("[data-cyc]", root);
    const ms = $$("[data-mode]", root);
    for (const b of ds)
      on(b, "click", () => {
        d = +(b.dataset.d ?? 3);
        press(ds, b);
        build();
        draw();
      });
    for (const b of cs)
      on(b, "click", () => {
        cyc = b.dataset.cyc === "1";
        press(cs, b);
        build();
        draw();
      });
    for (const b of ms)
      on(b, "click", () => {
        mode = b.dataset.mode ?? "x";
        press(ms, b);
      });
    on($("[data-act=lx]", root), "click", () => {
      const x0 = 2 * Math.floor(d / 2);
      Lt.Q.forEach((q, i) => {
        if (q.x === x0 && q.y % 2 === 0) ex[i] ^= 1;
      });
      draw();
    });
    on($("[data-act=lz]", root), "click", () => {
      const y0 = 2 * Math.floor(d / 2);
      Lt.Q.forEach((q, i) => {
        if (q.y === y0 && q.x % 2 === 0) ez[i] ^= 1;
      });
      draw();
    });
    on($("[data-act=clear]", root), "click", () => {
      build();
      draw();
    });
    build();
    draw();
  })();
}
