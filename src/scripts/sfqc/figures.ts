import type { Box, Gate, SfqcHelpers } from "./helpers";

export function mountSfqcFigures(h: SfqcHelpers): void {
  const {
    L,
    LW,
    KETS,
    on,
    observe,
    $,
    $$,
    tx,
    plain,
    f2t,
    pct,
    f2,
    press,
    lin,
    bars,
    basisOf,
    inSpan,
    dot,
    circuit,
    makeLattice,
    verdict,
    latSVG,
    bindLattice,
  } = h;

  /* ---------- Step 4 side note: the encoding circuit ---------- */
  for (const el of $$(".note .enc"))
    el.innerHTML = circuit(
      [
        [
          { t: "c", w: 0 },
          { t: "x", w: 1 },
        ],
        [
          { t: "c", w: 0 },
          { t: "x", w: 2 },
        ],
      ],
      L(
        {
          names: ["data", 'fresh <tspan class="km">|0⟩</tspan>', 'fresh <tspan class="km">|0⟩</tspan>'],
          label: "Encoding circuit: two CNOTs from data qubit 0, one into each of the fresh qubits 1 and 2",
        },
        {
          names: ["数据", '新 <tspan class="km">|0⟩</tspan>', '新 <tspan class="km">|0⟩</tspan>'],
          label: "编码电路：从数据量子比特 0 出发的两个 CNOT，分别指向新量子比特 1 和 2",
        },
      ),
    );

  /* ---------- Step 7 side note: the Hadamard test as a circuit ---------- */
  for (const el of $$(".note .htest"))
    el.innerHTML = circuit(
      [
        [{ t: "H", w: 1 }],
        [
          { t: "C", w: 0 },
          { t: "c", w: 1 },
        ],
        [{ t: "H", w: 1 }],
        [{ t: "m", w: 1 }],
      ],
      L(
        {
          names: ['data <tspan class="km">ψ</tspan>', 'scratch <tspan class="km">|0⟩</tspan>'],
          label:
            "Hadamard test: H on the scratch qubit, controlled-C from the scratch onto the data, H on the scratch, then read the scratch",
        },
        {
          names: ['数据 <tspan class="km">ψ</tspan>', '暂存 <tspan class="km">|0⟩</tspan>'],
          label: "Hadamard 测试：对暂存量子比特做 H，以暂存位为控制对数据做受控 C，再对暂存位做 H，最后读出暂存位",
        },
      ),
    );

  /* ---------- Step 6 side note: H on the data qubits, rewritten into CNOTs ---------- */
  for (const root of $$(".note .xform")) {
    const H = (w: number, hl?: boolean): Gate => ({ t: "H", w, hl });
    const cx = (c: number, t: number): Gate[] => [
      { t: "c", w: c },
      { t: "x", w: t },
    ];
    const m: Gate[] = [{ t: "m", w: 2 }];
    const F: { cols: Gate[][]; box?: Box[] }[] = [
      { cols: [[H(0), H(1)], cx(0, 2), cx(1, 2), [H(0), H(1)], m] },
      {
        cols: [[H(0)], cx(0, 2), [H(0)], [H(1)], cx(1, 2), [H(1)], m],
        box: [
          [0, 2, 0, ""],
          [3, 5, 1, ""],
        ],
      },
      {
        cols: [[H(2)], cx(2, 0), [H(2, true)], [H(2, true)], cx(2, 1), [H(2)], m],
        box: [
          [0, 2, 0, ""],
          [3, 5, 1, ""],
        ],
      },
      { cols: [[H(2)], cx(2, 0), cx(2, 1), [H(2)], m] },
    ];
    const circ = $(".circ", root);
    const caps = $$("[data-f]", root);
    const dots = $(".dots", root);
    const pv = $<HTMLButtonElement>("[data-act=prev]", root);
    const nx = $<HTMLButtonElement>("[data-act=next]", root);
    let k = 0;
    dots.innerHTML = F.map(() => "<i></i>").join("");
    const show = () => {
      circ.innerHTML = circuit(F[k].cols, {
        box: F[k].box,
        pad: true,
        span: 7,
        cw: 42,
        lw: 36,
        names: ["", "", ""],
        label: plain(caps[k]),
      });
      caps.forEach((p, i) => {
        p.hidden = i !== k;
      });
      $$("i", dots).forEach((d, i) => {
        d.classList.toggle("on", i === k);
      });
      pv.disabled = k === 0;
      nx.disabled = k === F.length - 1;
    };
    on(pv, "click", () => {
      if (k > 0) {
        k--;
        show();
      }
    });
    on(nx, "click", () => {
      if (k < F.length - 1) {
        k++;
        show();
      }
    });
    show();
  }

  /* ---------- Step 3: parity circuit ---------- */
  (() => {
    const root = $("#fig-parity");
    if (!root) return;
    const sl = $$<HTMLInputElement>("input[type=range]", root);
    const av = $$("output.av", root);
    const out = $(".out", root);
    const res = $(".res", root);
    let tally = [0, 0];
    $(".circ", root).innerHTML = circuit(
      [
        [
          { t: "c", w: 0 },
          { t: "x", w: 2 },
        ],
        [
          { t: "c", w: 1 },
          { t: "x", w: 2 },
        ],
        [{ t: "m", w: 2 }],
      ],
      {
        label: L(
          "Two CNOTs copy the parity of data qubits 0 and 1 into scratch qubit 2, and only the scratch qubit is read",
          "两个 CNOT 把数据量子比特 0 和 1 的奇偶性复制到暂存量子比特 2，且只读取暂存量子比特",
        ),
      },
    );
    const amp = () => {
      const a = sl.map((s) => +s.value);
      const n = Math.hypot(...a);
      return n > 1e-9 ? a.map((v) => v / n) : [1, 0, 0, 0];
    };
    const data = L("\\text{data}", "\\text{数据}");
    const render = () => {
      const v = amp();
      const p0 = v[0] ** 2 + v[3] ** 2;
      const p1 = v[1] ** 2 + v[2] ** 2;
      av.forEach((o, i) => {
        o.textContent = f2(v[i]);
      });
      const ev = lin([v[0], 0, 0, v[3]], KETS);
      const od = lin([0, v[1], v[2], 0], KETS);
      const st = tx(
        [ev !== "0" ? `\\ket{0}(${ev})` : "", od !== "0" ? `\\ket{1}(${od})` : ""].filter(Boolean).join(" + "),
      );
      const leaves = L(", and reading the scratch leaves the data alone.", "，读取暂存位不会扰动数据。");
      const verdict1 =
        p1 < 1e-6
          ? L(
              "<b>Definite answer 0.</b> Every branch has even parity, so the state after the CNOTs is ",
              "<b>确定的答案 0：</b>每个分支的奇偶性都为偶，所以经过 CNOT 之后的态是 ",
            ) +
            tx(`\\ket{0}\\otimes(${data})`) +
            leaves
          : p0 < 1e-6
            ? L(
                "<b>Definite answer 1.</b> Every branch has odd parity, so the state after the CNOTs is ",
                "<b>确定的答案 1：</b>每个分支的奇偶性都为奇，所以经过 CNOT 之后的态是 ",
              ) +
              tx(`\\ket{1}\\otimes(${data})`) +
              leaves
            : L(
                "<b>No definite answer.</b> Even and odd branches are both present, so the state after the CNOTs is entangled, and reading the scratch keeps only the branches that match.",
                "<b>没有确定的答案：</b>偶分支和奇分支同时存在，所以经过 CNOT 之后的态是纠缠的，读取暂存位只会留下与读数相符的分支。",
              );
      out.innerHTML =
        `<p class="mathline">${L("After the CNOTs: ", "经过 CNOT 之后：")}${st}</p>` +
        bars([
          [L("Scratch reads 0", "暂存位读出 0"), p0],
          [L("Scratch reads 1", "暂存位读出 1"), p1],
        ]) +
        `<p class="verdict">${verdict1}</p>`;
    };
    const fresh = () => {
      tally = [0, 0];
      res.textContent = "";
      render();
    };
    for (const s of sl) on(s, "input", fresh);
    for (const b of $$("[data-p]", root))
      on(b, "click", () => {
        (b.dataset.p ?? "").split(",").forEach((x, i) => {
          sl[i].value = x;
        });
        fresh();
      });
    on($("[data-act=read]", root), "click", () => {
      const v = amp();
      const p0 = v[0] ** 2 + v[3] ** 2;
      const r = Math.random() < p0 ? 0 : 1;
      tally[r]++;
      const keep = r ? [1, 2] : [0, 3];
      const n = Math.hypot(...keep.map((i) => v[i]));
      const w = v.map((a, i) => (keep.includes(i) ? a / n : 0));
      const sure = (r ? 1 - p0 : p0) > 1 - 1e-6;
      res.innerHTML = L(
        `Read <b>${r}</b>. ${sure ? "The data is unchanged" : "The data is now"}: ${tx(lin(w, KETS))}. So far: ${tally[0]} reading${tally[0] === 1 ? "" : "s"} of 0 and ${tally[1]} of 1.`,
        `读出 <b>${r}</b>。${sure ? "数据没有改变" : "数据现在是"}：${tx(lin(w, KETS))}。到目前为止，读出 0 共 ${tally[0]} 次，读出 1 共 ${tally[1]} 次。`,
      );
    });
    render();
  })();

  /* ---------- Step 4: repetition code ---------- */
  (() => {
    const root = $("#fig-rep");
    if (!root) return;
    const f = [0, 0, 0];
    const qb = $$(".qb", root);
    const li = $$(".light", root);
    const out = $(".out", root);
    const tbl = $("#rep-table");
    const ket = (v: number[]) => v.slice().reverse().join("");
    const render = () => {
      for (const b of qb) {
        const i = +(b.dataset.i ?? 0);
        b.setAttribute("aria-pressed", String(!!f[i]));
        b.textContent = f[i] ? "X" : String(i);
      }
      const s0 = f[0] ^ f[1];
      const s1 = f[1] ^ f[2];
      const key = `${s0}${s1}`;
      const c = ({ "00": -1, "10": 0, "11": 1, "01": 2 } as Record<string, number>)[key];
      for (const l of li) l.classList.toggle("on", !![s0, s1][+(l.dataset.c ?? 0)]);
      const r = f.slice();
      if (c >= 0) r[c] ^= 1;
      const w = f[0] + f[1] + f[2];
      const logical = tx("a\\ket{111} + b\\ket{000}");
      let msg: string;
      if (!w) msg = L("No error.", "没有错误。");
      else if (c < 0)
        msg =
          L(
            "<b>Undetected.</b> All three bits flipped: every check reads 0, yet the state is ",
            "<b>探测不到：</b>三个比特都翻转了，每个校验都读出 0，态却已变成 ",
          ) +
          logical +
          L(", a logical bit flip.", "，这是一次逻辑比特翻转。");
      else if (r.every((x) => !x))
        msg = L(
          `<b>Restored</b> to ${tx("a\\ket{000} + b\\ket{111}")}.`,
          `<b>已恢复</b>为 ${tx("a\\ket{000} + b\\ket{111}")}。`,
        );
      else
        msg =
          L(
            "<b>Wrong guess.</b> The correction completes all three flips, leaving ",
            "<b>猜错了：</b>纠正操作把三个比特的翻转补全了，留下 ",
          ) +
          logical +
          L(": a logical bit flip.", "：这是一次逻辑比特翻转。");
      const state = tx(`a\\ket{${ket(f)}} + b\\ket{${ket(f.map((x) => 1 - x))}}`);
      const syn = tx(`(c_0, c_1) = (${s0}, ${s1})`);
      out.innerHTML =
        `<p>${L(`State ${state}, syndrome ${syn}`, `态 ${state}，校正子 ${syn}`)}</p>` +
        `<p>${
          c < 0
            ? L("The decoder sees nothing to undo.", "译码器认为没有需要撤销的翻转。")
            : L(
                `The decoder assumes the fewest flips and applies ${tx("X")} to qubit ${c}.`,
                `译码器假定翻转最少，于是对量子比特 ${c} 施加 ${tx("X")}。`,
              )
        }</p><p class="verdict${r.some((x) => x) ? " bad" : ""}">${msg}</p>`;
      if (tbl)
        for (const tr of $$<HTMLTableRowElement>("tbody tr", tbl))
          tr.classList.toggle("hl", !!w && tr.dataset.s === key);
    };
    for (const b of qb)
      on(b, "click", () => {
        f[+(b.dataset.i ?? 0)] ^= 1;
        render();
      });
    render();
  })();

  /* ---------- Step 5: discretization ---------- */
  (() => {
    const root = $("#fig-disc");
    if (!root) return;
    const th = $<HTMLInputElement>("input", root);
    const tv = $(".thv", root);
    const out = $(".out", root);
    const res = $(".res", root);
    let tally = [0, 0];
    let last = "";
    const ang = () => (+th.value * Math.PI) / 180;
    const render = () => {
      const t = ang();
      const c = Math.cos(t);
      const s = Math.sin(t);
      tv.textContent = `${th.value}°`;
      out.innerHTML =
        `<p class="mathline">${L("After the error: ", "出错之后：")}${tx(`${f2t(c)}\\,(a\\ket{000} + b\\ket{111}) + ${f2t(s)}\\,i\\,(a\\ket{001} + b\\ket{110})`)}</p>` +
        bars([
          [L("Syndrome (0, 0)", "校正子 (0, 0)"), c * c],
          [L("Syndrome (1, 0)", "校正子 (1, 0)"), s * s],
        ]);
      const n = tally[0] + tally[1];
      res.innerHTML =
        last +
        (n > 1
          ? L(
              ` Over ${n.toLocaleString("en")} fresh copies: (0, 0) came up ${pct(tally[0] / n)} of the time, against ${tx("\\cos^2\\theta")} = ${pct(c * c)}.`,
              `在 ${n.toLocaleString("en")} 个全新副本中，(0, 0) 出现的比例为 ${pct(tally[0] / n)}，理论值 ${tx("\\cos^2\\theta")} = ${pct(c * c)}。`,
            )
          : "");
    };
    const read = () => {
      const c = Math.cos(ang());
      const r = Math.random() < c * c ? 0 : 1;
      tally[r]++;
      return r;
    };
    on(th, "input", () => {
      tally = [0, 0];
      last = "";
      render();
    });
    on($("[data-act=one]", root), "click", () => {
      const r = read();
      last = r
        ? L("Read (1, 0). The data is now exactly ", "读出 (1, 0)。数据现在恰好是 ") +
          tx("a\\ket{001} + b\\ket{110}") +
          L(", with the factor ", "，整个态带有因子 ") +
          tx("i") +
          L(
            " on the whole state: one clean bit flip on qubit 0, which ",
            "：这是量子比特 0 上一次干净的比特翻转，对量子比特 0 施加 ",
          ) +
          tx("X") +
          L(" on qubit 0 undoes.", " 即可撤销。")
        : L("Read (0, 0). The data is now exactly ", "读出 (0, 0)。数据现在恰好是 ") +
          tx("a\\ket{000} + b\\ket{111}") +
          L(": the error is gone.", "：错误消失了。");
      render();
    });
    on($("[data-act=many]", root), "click", () => {
      tally = [0, 0];
      for (let k = 0; k < 1000; k++) read();
      last = "";
      render();
    });
    render();
  })();

  /* ---------- Step 6: two bases ---------- */
  (() => {
    const root = $("#fig-basis");
    if (!root) return;
    const out = $(".out", root);
    const S = Math.SQRT1_2;
    const start = () => `${L("Start: ", "初始：")}${tx("0.80\\ket{0} + 0.60\\ket{1}")}.`;
    let a = 0.8;
    let b = 0.6;
    let msg = start();
    const sb = (l: string, v: number) =>
      `<div class="sbr"><span>${l}</span><span class="sb"><i style="left:${v < 0 ? 50 + v * 50 : 50}%;width:${Math.abs(v) * 50}%"></i></span><span class="v">${f2(v)}</span></div>`;
    const render = () => {
      const p = (a + b) * S;
      const m = (a - b) * S;
      out.innerHTML = `<div class="two"><div><h4>${L("0/1 view", "0/1 视图")}</h4>${sb(tx("\\ket{0}"), a)}${sb(tx("\\ket{1}"), b)}<p class="small">${L(
        `Reading 0/1 gives 0 with probability ${pct(a * a)}.`,
        `按 0/1 读出，得到 0 的概率为 ${pct(a * a)}。`,
      )}</p></div><div><h4>${tx("\\pm")}${L(" view", " 视图")}</h4>${sb(tx("\\ket{+}"), p)}${sb(tx("\\ket{-}"), m)}<p class="small">${L(
        `Reading ${tx("\\pm")} gives ${tx("+")} with probability ${pct(p * p)}.`,
        `按 ${tx("\\pm")} 读出，得到 ${tx("+")} 的概率为 ${pct(p * p)}。`,
      )}</p></div></div><p class="verdict">${msg}</p>`;
    };
    const act: Record<string, () => void> = {
      x: () => {
        [a, b] = [b, a];
        msg =
          L(
            "<b>Bit flip.</b> In the 0/1 view the bars swap. In the ",
            "<b>比特翻转：</b>在 0/1 视图中，两根柱条互换。在 ",
          ) +
          tx("\\pm") +
          L(" view they keep their lengths and only ", " 视图中，柱条长度不变，只有 ") +
          tx("\\ket{-}") +
          L(" changes sign.", " 改变符号。");
      },
      z: () => {
        b = -b;
        msg =
          L("<b>Sign flip.</b> In the 0/1 view only ", "<b>符号翻转：</b>在 0/1 视图中，只有 ") +
          tx("\\ket{1}") +
          L(" changes sign, so reading 0/1 cannot see it. In the ", " 改变符号，所以按 0/1 读出看不到它。在 ") +
          tx("\\pm") +
          L(" view the bars swap, like a NOT.", " 视图中，两根柱条互换，就像一次 NOT。");
      },
      h: () => {
        [a, b] = [(a + b) * S, (a - b) * S];
        msg = L("<b>Hadamard.</b> The two views trade places.", "<b>Hadamard：</b>两种视图互换位置。");
      },
      r: () => {
        a = 0.8;
        b = 0.6;
        msg = start();
      },
    };
    for (const btn of $$("[data-act]", root))
      on(btn, "click", () => {
        act[btn.dataset.act ?? "r"]();
        render();
      });
    render();
  })();

  /* ---------- Step 7: one circuit, two readings ---------- */
  (() => {
    const root = $("#fig-two");
    if (!root) return;
    const S = 2;
    const cz = (w: number, ctrl?: boolean): Gate[] => [
      { t: "c", w: S },
      { t: ctrl ? "c" : "Z", w },
    ];
    const hx = (hl?: boolean): Gate[] => [{ t: "H", w: S, hl }];
    const m: Gate[] = [{ t: "m", w: S }];
    const F: { cols: Gate[][]; box?: Box[] }[] = [
      { cols: [hx(), cz(0), cz(1), hx(), m] },
      { cols: [hx(), cz(0, true), cz(1, true), hx(), m] },
      { cols: [hx(), cz(0, true), hx(true), hx(true), cz(1, true), hx(), m] },
      {
        cols: [hx(), cz(0, true), hx(), hx(), cz(1, true), hx(), m],
        box: [
          [0, 2, 0, L("CNOT from qubit 0", "来自量子比特 0 的 CNOT")],
          [3, 5, 1, L("CNOT from qubit 1", "来自量子比特 1 的 CNOT")],
        ],
      },
      {
        cols: [
          [
            { t: "c", w: 0 },
            { t: "x", w: S },
          ],
          [
            { t: "c", w: 1 },
            { t: "x", w: S },
          ],
          m,
        ],
      },
    ];
    const circ = $(".circ", root);
    const caps = $$(".caps [data-f]", root);
    const dots = $(".dots", root);
    let k = 0;
    dots.innerHTML = F.map(() => "<i></i>").join("");
    const show = () => {
      const cw = Math.max(36, Math.min(54, Math.floor(((circ.clientWidth || 700) - LW - 16) / 7)));
      circ.innerHTML = circuit(F[k].cols, { box: F[k].box, pad: true, span: 7, cw, label: plain(caps[k]) });
      caps.forEach((p, i) => {
        p.hidden = i !== k;
      });
      $$("i", dots).forEach((d, i) => {
        d.classList.toggle("on", i === k);
      });
      $<HTMLButtonElement>("[data-act=prev]", root).disabled = k === 0;
      $<HTMLButtonElement>("[data-act=next]", root).disabled = k === F.length - 1;
    };
    on($("[data-act=prev]", root), "click", () => {
      if (k > 0) {
        k--;
        show();
      }
    });
    on($("[data-act=next]", root), "click", () => {
      if (k < F.length - 1) {
        k++;
        show();
      }
    });
    on(root, "keydown", (e: KeyboardEvent) => {
      const tg = e.target as Element;
      if (tg.closest(".circ, .ctl") && !tg.closest(".split")) {
        if (e.key === "ArrowRight" && k < F.length - 1) {
          k++;
          show();
        }
        if (e.key === "ArrowLeft" && k > 0) {
          k--;
          show();
        }
      }
    });
    show();
    let lastW = circ.clientWidth;
    let resizeRaf = 0;
    observe(
      new ResizeObserver(() => {
        if (Math.abs(circ.clientWidth - lastW) <= 1 || resizeRaf) return;
        resizeRaf = window.requestAnimationFrame(() => {
          resizeRaf = 0;
          lastW = circ.clientWidth;
          show();
        });
      }),
    ).observe(circ);
    const out = $(".out", root);
    const cs = $$("[data-c]", root);
    let C = "zz";
    let psi = [0.6, 0, 0, 0.8];
    const apply = (v: number[]) => (C === "zz" ? [v[0], -v[1], -v[2], v[3]] : [v[3], v[2], v[1], v[0]]);
    const render = () => {
      const n = Math.hypot(...psi);
      const v = psi.map((x) => x / n);
      const cv = apply(v);
      const pp = v.map((x, i) => (x + cv[i]) / 2);
      const pm = v.map((x, i) => (x - cv[i]) / 2);
      const p0 = pp.reduce((s, x) => s + x * x, 0);
      const p1 = pm.reduce((s, x) => s + x * x, 0);
      const h = [
        (v[0] + v[1] + v[2] + v[3]) / 2,
        (v[0] - v[1] + v[2] - v[3]) / 2,
        (v[0] + v[1] - v[2] - v[3]) / 2,
        (v[0] - v[1] - v[2] + v[3]) / 2,
      ];
      const even = C === "zz" ? v[0] ** 2 + v[3] ** 2 : h[0] ** 2 + h[3] ** 2;
      const name = C === "zz" ? "Z\\otimes Z" : "X\\otimes X";
      const rows = KETS.map(
        (kt, i) =>
          `<tr><td>${tx(kt)}</td><td>${f2(v[i])}</td><td class="${Math.abs(cv[i] - v[i]) > 1e-9 ? "chg" : ""}">${f2(cv[i])}</td><td>${f2(pp[i])}</td><td>${f2(pm[i])}</td></tr>`,
      ).join("");
      const verdict1 =
        p1 < 1e-6
          ? L(
              `<b>${tx("C\\psi = \\psi")}:</b> ${tx("\\psi")} has no part that ${tx(name)} negates, so the scratch reads 0 every time.`,
              `<b>${tx("C\\psi = \\psi")}：</b>${tx("\\psi")} 中没有会被 ${tx(name)} 取负的部分，所以暂存位每次都读出 0。`,
            )
          : p0 < 1e-6
            ? L(
                `<b>${tx("C\\psi = -\\psi")}:</b> ${tx("\\psi")} has no part that ${tx(name)} keeps, so the scratch reads 1 every time.`,
                `<b>${tx("C\\psi = -\\psi")}：</b>${tx("\\psi")} 中没有会被 ${tx(name)} 保留的部分，所以暂存位每次都读出 1。`,
              )
            : L(
                `<b>${tx("C\\psi")} is neither ${tx("\\psi")} nor ${tx("-\\psi")},</b> so the scratch reads 0 with probability ${tx(`\\norm{P_+\\psi}^2 = ${f2t(p0)}`)} and 1 otherwise.`,
                `<b>${tx("C\\psi")} 既不是 ${tx("\\psi")}，也不是 ${tx("-\\psi")}，</b>所以暂存位以概率 ${tx(`\\norm{P_+\\psi}^2 = ${f2t(p0)}`)} 读出 0，否则读出 1。`,
              );
      const circuitReading = L(
        `<p class="small">Circuit reading: the branches with even ${C === "zz" ? "bit" : tx("\\pm")} parity carry probability ${f2(even)}${C === "xx" ? ` (computed after the Hadamards that turn ${tx("\\pm")} values into bits)` : ""}. Same number as ${tx("\\norm{P_+\\psi}^2")}.</p>`,
        `<p class="small">电路的读法：${C === "zz" ? "比特奇偶性" : `${tx("\\pm")} 奇偶性`}为偶的分支，概率合计为 ${f2(even)}${C === "xx" ? `（在把 ${tx("\\pm")} 值变成比特的 Hadamard 门之后计算）` : ""}，与 ${tx("\\norm{P_+\\psi}^2")} 相同。</p>`,
      );
      out.innerHTML =
        `<div class="scroll"><table class="stt"><thead><tr><th>${L("basis state", "基矢")}</th><th>${tx("\\psi")}</th><th>${tx("C\\psi")}</th><th>${tx("P_+\\psi")}</th><th>${tx("P_-\\psi")}</th></tr></thead><tbody>${rows}</tbody><tfoot><tr><td>${L("squared length", "长度的平方")}</td><td></td><td></td><td>${f2(p0)}</td><td>${f2(p1)}</td></tr></tfoot></table></div>` +
        `<p class="verdict">${verdict1}</p>${circuitReading}`;
    };
    for (const b of cs)
      on(b, "click", () => {
        C = b.dataset.c ?? "zz";
        press(cs, b);
        render();
      });
    for (const b of $$("[data-s]", root))
      on(b, "click", () => {
        psi = (b.dataset.s ?? "").split(",").map(Number);
        render();
      });
    render();
  })();

  /* ---------- Step 9: overlap counter ---------- */
  (() => {
    const root = $("#fig-overlap");
    if (!root) return;
    const ov = $(".ov", root);
    const vd = $(".verdict", root);
    const NEXT: Record<string, string> = { I: "X", X: "Z", Z: "Y", Y: "I" };
    const rd = (s: string) => [...s].reverse();
    let A = rd("IIIZZ");
    let B = rd("IIIIX");
    const chk: Record<string, string> = { X: "s", Z: "b", Y: "y", I: "" };
    const err: Record<string, string> = { X: "b", Z: "s", Y: "y", I: "" };
    const render = (focus?: [string, number]) => {
      let m = 0;
      const mk = A.map((a, i) => {
        const neg = a !== "I" && B[i] !== "I" && a !== B[i];
        if (neg) m++;
        return neg;
      });
      const cell = (row: string, l: string, i: number, cls: string) =>
        `<button type="button" class="lt ${cls}" data-row="${row}" data-i="${i}" aria-label="${L(
          `${row === "A" ? "check" : "error"} letter on qubit ${i}: ${l}`,
          `量子比特 ${i} 上的${row === "A" ? "校验" : "错误"}字母：${l}`,
        )}">${l}</button>`;
      const ord = A.map((_, i) => A.length - 1 - i);
      const each = (f: (i: number) => string) => ord.map(f).join("");
      ov.innerHTML =
        `<div class="ovr hd"><span></span>${each((i) => `<span>${L("qubit", "量子比特")} ${i}</span>`)}</div>` +
        `<div class="ovr"><span class="rl">${L("Check", "校验")} ${tx("C")}</span>${each((i) => cell("A", A[i], i, chk[A[i]]))}</div>` +
        `<div class="ovr"><span class="rl">${L("minus", "负号")}</span>${each((i) => `<span class="mk">${mk[i] ? tx("-1") : ""}</span>`)}</div>` +
        `<div class="ovr"><span class="rl">${L("Error", "错误")} ${tx("E")}</span>${each((i) => cell("B", B[i], i, err[B[i]]))}</div>`;
      const C_ = tx("C");
      const E_ = tx("E");
      vd.innerHTML =
        m % 2
          ? L(
              `<b>${tx(`m = ${m}`)}, odd, so ${tx("CE = -EC")}.</b> As an error, ${E_} flips ${C_}’s answer, so ${C_} detects it. Read as two checks, ${C_} and ${E_} can never both have definite answers.`,
              `<b>${tx(`m = ${m}`)} 是奇数，所以 ${tx("CE = -EC")}：</b>作为错误，${E_} 翻转 ${C_} 的答案，所以 ${C_} 能探测到它。若把两者都看作校验，${C_} 和 ${E_} 永远不能同时有确定的答案。`,
            )
          : L(
              `<b>${tx(`m = ${m}`)}, even, so ${tx("CE = EC")}.</b> As an error, ${E_} leaves ${C_}’s answer unchanged, so ${C_} cannot see it. Read as two checks, ${C_} and ${E_} can both be definite.`,
              `<b>${tx(`m = ${m}`)} 是偶数，所以 ${tx("CE = EC")}：</b>作为错误，${E_} 不改变 ${C_} 的答案，所以 ${C_} 探测不到它。若把两者都看作校验，${C_} 和 ${E_} 可以同时有确定的答案。`,
            );
      if (focus) {
        const nb = ov.querySelector<HTMLElement>(`[data-row="${focus[0]}"][data-i="${focus[1]}"]`);
        if (nb) nb.focus();
      }
    };
    on(ov, "click", (e) => {
      const b = (e.target as Element).closest<HTMLElement>("[data-row]");
      if (!b) return;
      const R = b.dataset.row === "A" ? A : B;
      const i = +(b.dataset.i ?? 0);
      R[i] = NEXT[R[i]];
      render([b.dataset.row ?? "A", i]);
    });
    for (const b of $$("[data-a]", root))
      on(b, "click", () => {
        A = rd(b.dataset.a ?? "");
        B = rd(b.dataset.b ?? "");
        render();
      });
    render();
  })();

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
