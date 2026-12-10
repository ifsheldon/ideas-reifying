import type { Box, Gate, SfqcHelpers } from "./helpers";

/** Mounts Step 4/6/7 side-note circuits and Part 1 interactive circuit figures. */
export function mountCircuitFigures(h: SfqcHelpers): void {
  const { L, KETS, on, $, $$, tx, plain, f2t, pct, f2, lin, bars, circuit } = h;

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
}
