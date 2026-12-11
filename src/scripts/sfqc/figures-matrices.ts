import type { Box, Gate, SfqcHelpers } from "./helpers";

/** Mounts Part 2 interactive matrix and overlap figures. */
export function mountMatrixFigures(h: SfqcHelpers): void {
  const { L, LW, on, observe, $, $$, tx, plain, circuit } = h;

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
    const czz: Gate[] = [
      { t: "c", w: S },
      { t: "B", w: 0, to: 1, lab: "Z⊗Z" },
    ];
    const F: { cols: Gate[][]; box?: Box[] }[] = [
      { cols: [hx(), czz, hx(), m] },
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
      if (tg.closest(".circ, .ctl")) {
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
  })();

  /* ---------- Step 9: overlap counter ---------- */
  (() => {
    const root = $("#fig-overlap");
    if (!root) return;
    const ov = $(".ov", root);
    const vd = $(".verdict", root);
    const NEXT: Record<string, string> = { I: "X", X: "Z", Z: "Y", Y: "I" };
    const rd = (s: string) => [...s];
    let A = rd("ZZIII");
    let B = rd("XIIII");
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
      const ord = A.map((_, i) => i);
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
