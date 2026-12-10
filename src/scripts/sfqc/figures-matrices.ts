import type { Box, Gate, SfqcHelpers } from "./helpers";

/** Mounts Part 2 interactive matrix and overlap figures. */
export function mountMatrixFigures(h: SfqcHelpers): void {
  const { L, LW, KETS, on, observe, $, $$, tx, plain, f2t, f2, press, circuit } = h;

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
}
