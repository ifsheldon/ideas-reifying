import type { Box, Gate, SfqcHelpers } from "./helpers";

/** Colour the edges [check, data] of a bipartite graph with Δ colours (König's alternating-path algorithm). */
function edgeColour(edges: [number, number][], nC: number) {
  const deg = new Map<number, number>();
  for (const [c, d] of edges) {
    deg.set(c, (deg.get(c) ?? 0) + 1);
    deg.set(nC + d, (deg.get(nC + d) ?? 0) + 1);
  }
  const D = Math.max(0, ...deg.values());
  const M = new Map<number, number[]>(); // vertex -> colour -> edge (or -1)
  const at = (x: number) => {
    let a = M.get(x);
    if (!a) {
      a = new Array(D).fill(-1);
      M.set(x, a);
    }
    return a;
  };
  const col = new Array(edges.length).fill(-1);
  const ends = (e: number) => [edges[e][0], nC + edges[e][1]];
  edges.forEach((_e, i) => {
    const [u, v] = ends(i);
    const al = at(u).indexOf(-1);
    const be = at(v).indexOf(-1);
    if (at(v)[al] !== -1) {
      // Walk from v along alpha, beta, alpha, ... and swap the two colours on that path.
      const path: number[] = [];
      let x = v;
      let c = al;
      while (at(x)[c] !== -1) {
        const e = at(x)[c];
        path.push(e);
        const [p, q] = ends(e);
        x = p === x ? q : p;
        c = c === al ? be : al;
      }
      for (const e of path) for (const y of ends(e)) at(y)[col[e]] = -1;
      for (const e of path) {
        col[e] = col[e] === al ? be : al;
        for (const y of ends(e)) at(y)[col[e]] = e;
      }
    }
    col[i] = al;
    at(u)[al] = i;
    at(v)[al] = i;
  });
  return { col, D };
}

export function mountSyndromeFigures(h: SfqcHelpers) {
  const { L, LW, on, observe, trackRaf, $, $$, tx, press, bars, circuit } = h;

  /* ---------- Step 15: one check's circuit, read off its row ---------- */
  (() => {
    const root = $("#fig-onecheck");
    if (!root) return;
    const row = $(".letters", root);
    const circ = $(".circ", root);
    const st = $(".status", root);
    const START = "IXZZX";
    let ch = START.split("");
    const NEXT: Record<string, string> = { I: "X", X: "Y", Y: "Z", Z: "I" };
    const list = (qs: number[]) => {
      const w = qs.map(String);
      if (w.length < 2) return L(`qubit ${w[0]}`, `量子比特 ${w[0]}`);
      return L(`qubits ${w.slice(0, -1).join(", ")} and ${w[w.length - 1]}`, `量子比特 ${w.join("、")}`);
    };
    const draw = () => {
      const n = ch.length;
      const S = n;
      row.innerHTML =
        ch
          .map(
            (c, j) =>
              `<button type="button" class="lt lt-${c}" data-j="${j}" aria-label="${L(`qubit ${j}: ${c}`, `量子比特 ${j}：${c}`)}"><b>${c}</b><small>q${j}</small></button>`,
          )
          .join("") +
        (ch.join("") === START
          ? ""
          : `<button type="button" class="rst" data-reset>${L(`Back to ${START}`, `恢复为 ${START}`)}</button>`);
      const names = [
        ...ch.map(() => L("data", "数据")),
        L('scratch <tspan class="km">|0⟩</tspan>', '暂存 <tspan class="km">|0⟩</tspan>'),
      ];
      const cols: Gate[][] = [[{ t: "H", w: S }]];
      const by: Record<string, number[]> = { X: [], Y: [], Z: [] };
      ch.forEach((c, j) => {
        if (c === "I") return;
        by[c].push(j);
        cols.push([{ t: "c", w: S }, c === "X" ? { t: "x", w: j } : { t: c as "Y" | "Z", w: j }]);
      });
      cols.push([{ t: "H", w: S }], [{ t: "m", w: S }]);
      const span = n + 3;
      const cw = Math.max(36, Math.min(54, Math.floor(((circ.clientWidth || 700) - LW - 16) / span)));
      const tex = `\\underline{${ch.join("")}}`;
      circ.innerHTML = circuit(cols, {
        names,
        span,
        cw,
        label: L(`Hadamard test for the check ${ch.join("")}`, `校验 ${ch.join("")} 的 Hadamard 测试`),
      });
      const parts: string[] = [];
      const ge = (qs: number[]) => (qs.length > 1 ? "各" : "");
      const each = (qs: number[]) => (qs.length > 1 ? L("each of ", "") : "") + list(qs);
      if (by.X.length)
        parts.push(
          L(`a CNOT from the scratch qubit onto ${each(by.X)}`, `从暂存量子比特到${list(by.X)} ${ge(by.X)}一个 CNOT`),
        );
      if (by.Z.length) parts.push(L(`a controlled-$Z$ on ${each(by.Z)}`, `${list(by.Z)} 上${ge(by.Z)}一个受控 $Z$`));
      if (by.Y.length) parts.push(L(`a controlled-$Y$ on ${each(by.Y)}`, `${list(by.Y)} 上${ge(by.Y)}一个受控 $Y$`));
      const idle = ch.map((c, j) => (c === "I" ? j : -1)).filter((j) => j >= 0);
      const m = (s: string) => s.replace(/\$([^$]+)\$/g, (_x, t: string) => tx(t));
      let s: string;
      if (!parts.length)
        s = L(
          `${tx(tex)} has no letter other than ${tx("I")}, so the circuit has no controlled gate: it asks nothing and always reads 0.`,
          `${tx(tex)} 除了 ${tx("I")} 没有别的字母，所以电路里没有受控门：它什么也没问，读数永远是 0。`,
        );
      else
        s =
          L(`The check ${tx(tex)} gets `, `校验 ${tx(tex)} 得到`) +
          m(parts.join(L("; ", "；"))) +
          (idle.length
            ? L(`; ${list(idle)} ${idle.length > 1 ? "get" : "gets"} no gate.`, `；${list(idle)} 没有门。`)
            : L(".", "。"));
      st.innerHTML = m(s);
    };
    on(row, "click", (e) => {
      if ((e.target as Element).closest("[data-reset]")) {
        ch = START.split("");
        draw();
        return;
      }
      const b = (e.target as Element).closest<HTMLElement>("[data-j]");
      if (!b) return;
      const j = +(b.dataset.j ?? 0);
      ch[j] = NEXT[ch[j]];
      draw();
      $<HTMLElement>(`[data-j="${j}"]`, row)?.focus();
    });
    draw();
    let lastW = circ.clientWidth;
    observe(
      new ResizeObserver(() => {
        if (circ.clientWidth !== lastW) {
          lastW = circ.clientWidth;
          draw();
        }
      }),
    ).observe(circ);
  })();

  /* ---------- Step 15: the two kinds of CSS check ---------- */
  (() => {
    const root = $("#fig-cssck");
    if (!root) return;
    const S = 2;
    const names = L(
      ["data", "data", 'scratch <tspan class="km">|0⟩</tspan>'],
      ["数据", "数据", '暂存 <tspan class="km">|0⟩</tspan>'],
    );
    const C: Record<string, [Gate[][], string]> = {
      zt: [
        [
          [{ t: "H", w: S }],
          [
            { t: "c", w: S },
            { t: "Z", w: 0 },
          ],
          [
            { t: "c", w: S },
            { t: "Z", w: 1 },
          ],
          [{ t: "H", w: S }],
          [{ t: "m", w: S }],
        ],
        L("Hadamard test for Z0Z1", "Z0Z1 的 Hadamard 测试"),
      ],
      zc: [
        [
          [
            { t: "c", w: 0 },
            { t: "x", w: S },
          ],
          [
            { t: "c", w: 1 },
            { t: "x", w: S },
          ],
          [{ t: "m", w: S }],
        ],
        L("Z0Z1 as two CNOTs onto the scratch qubit", "Z0Z1 写成两个指向暂存量子比特的 CNOT"),
      ],
      x: [
        [
          [{ t: "H", w: S }],
          [
            { t: "c", w: S },
            { t: "x", w: 0 },
          ],
          [
            { t: "c", w: S },
            { t: "x", w: 1 },
          ],
          [{ t: "H", w: S }],
          [{ t: "m", w: S }],
        ],
        L(
          "Hadamard test for X0X1: two CNOTs out of the scratch qubit",
          "X0X1 的 Hadamard 测试：两个从暂存量子比特发出的 CNOT",
        ),
      ],
    };
    const boxes = $$("[data-c]", root);
    const draw = () => {
      for (const b of boxes) {
        const [cols, label] = C[b.dataset.c ?? "x"];
        const cw = Math.max(34, Math.min(54, Math.floor(((b.clientWidth || 400) - LW - 16) / 5)));
        b.innerHTML = circuit(cols, { names, span: 5, cw, label });
      }
    };
    draw();
    let lastW = root.clientWidth;
    observe(
      new ResizeObserver(() => {
        if (root.clientWidth !== lastW) {
          lastW = root.clientWidth;
          draw();
        }
      }),
    ).observe(root);
  })();

  /* ---------- Step 16: the circuit slides into its Tanner graph ---------- */
  (() => {
    const root = $("#fig-morph");
    if (!root) return;
    const svg = $<SVGSVGElement>("svg", root);
    const sl = $<HTMLInputElement>("input[type=range]", root);
    const play = $<HTMLButtonElement>("[data-act=play]", root);
    // Wires: data q0, data q1, scratch of X0X1 (q2), scratch of Z0Z1 (q3); each shrinks to its vertex.
    const WY = [40, 90, 140, 190];
    const X0 = 150;
    const X1 = 548;
    const V: [number, number][] = [
      [270, 118],
      [410, 118],
      [340, 34],
      [340, 202],
    ];
    const COL = (i: number) => 190 + i * 56;
    // CNOTs in time order: [column, control wire, target wire, part]
    const G: [number, number, number, "z" | "x"][] = [
      [1, 0, 3, "z"],
      [2, 1, 3, "z"],
      [3, 2, 0, "x"],
      [4, 2, 1, "x"],
    ];
    const names = [
      L("data", "数据"),
      L("data", "数据"),
      L("scratch, X₀X₁", "暂存，X₀X₁"),
      L("scratch, Z₀Z₁", "暂存，Z₀Z₁"),
    ];
    const vlab = ["0", "1", "X0", "Z0"];
    const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
    const ease = (t: number) => t * t * (3 - 2 * t);
    const clamp = (x: number) => Math.max(0, Math.min(1, x));
    const draw = (t0: number) => {
      // Three stages so no wire ever crosses another: gates fade, wires shrink sideways, points move up or down.
      const f = 1 - clamp(t0 / 0.3);
      const h = ease(clamp((t0 - 0.3) / 0.35));
      const v = ease(clamp((t0 - 0.65) / 0.35));
      const t = h;
      const g = v;
      const P = (w: number, x: number): [number, number] => [lerp(x, V[w][0], h), lerp(WY[w], V[w][1], v)];
      let s = "";
      WY.forEach((_y, w) => {
        const [ax, ay] = P(w, X0);
        const [bx, by] = P(w, X1);
        s += `<line x1="${ax}" y1="${ay}" x2="${bx}" y2="${by}" class="cw" opacity="${(1 - t).toFixed(3)}"/>`;
        s += `<g opacity="${f}"><text x="${X0 - 34}" y="${WY[w] + 4.5}" text-anchor="end" class="cn">${names[w]}</text><text x="${X0 - 28}" y="${WY[w] + 4.5}" class="cn cq"><tspan class="kmi">q</tspan><tspan dy="3.5" class="ksub">${w}</tspan></text></g>`;
      });
      // H gates and readings stay on the scratch wires and fade.
      for (const [c, w] of [
        [0, 2],
        [5, 2],
      ]) {
        const [x, y] = P(w, COL(c));
        s += `<g opacity="${f}"><rect x="${x - 14}" y="${y - 14}" width="28" height="28" rx="5" class="cg"/><text x="${x - 0.5}" y="${y + 6.5}" text-anchor="middle" class="ct">H</text></g>`;
      }
      for (const w of [2, 3]) {
        const [x, y] = P(w, COL(6));
        s += `<g opacity="${f}"><rect x="${x - 16}" y="${y - 14}" width="32" height="28" rx="5" class="cg"/><path d="M${x - 10} ${y + 6}A11 11 0 0 1 ${x + 10} ${y + 6}M${x} ${y + 6}L${x + 7} ${y - 7}" class="cw"/></g>`;
      }
      // Each CNOT keeps its two ends and becomes an edge.
      for (const [c, a, b, k] of G) {
        const [ax, ay] = P(a, COL(c));
        const [bx, by] = P(b, COL(c));
        s += `<line x1="${ax}" y1="${ay}" x2="${bx}" y2="${by}" class="te ${k}" style="stroke-width:${(1.8 + 0.8 * t).toFixed(2)}"/>`;
        s += `<g opacity="${f.toFixed(3)}"><circle cx="${ax}" cy="${ay}" r="5.5" class="cd"/><circle cx="${bx}" cy="${by}" r="12" class="co"/><path d="M${bx - 12} ${by}H${bx + 12}M${bx} ${by - 12}V${by + 12}" class="cw"/></g>`;
      }
      // Vertices grow at the ends of the wires.
      V.forEach(([vx], w) => {
        const [x, y] = P(w, vx);
        const r = 14 * t;
        if (r < 0.5) return;
        s +=
          w < 2
            ? `<circle cx="${x}" cy="${y}" r="${r}" class="tv d"/>`
            : `<rect x="${x - r}" y="${y - r}" width="${2 * r}" height="${2 * r}" rx="4" class="tv ${w === 2 ? "x" : "z"}"/>`;
        s += `<text x="${x}" y="${y + 4.5}" text-anchor="middle" class="tn" opacity="${g}">${vlab[w]}</text>`;
      });
      svg.innerHTML = s;
    };
    let raf = 0;
    const stop = () => {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      play.textContent = L("Play", "播放");
    };
    on(sl, "input", () => {
      stop();
      draw(+sl.value / 100);
    });
    on(play, "click", () => {
      if (raf) return stop();
      const from = +sl.value / 100;
      const to = from > 0.5 ? 0 : 1;
      const dur = 1600 * Math.abs(to - from);
      const t0 = performance.now();
      play.textContent = L("Pause", "暂停");
      const step = (now: number) => {
        const k = dur ? Math.min(1, (now - t0) / dur) : 1;
        const v = from + (to - from) * k;
        sl.value = String(Math.round(v * 100));
        draw(v);
        if (k < 1) {
          raf = trackRaf(requestAnimationFrame(step));
        } else stop();
      };
      raf = trackRaf(requestAnimationFrame(step));
    });
    draw(+sl.value / 100);
  })();

  /* ---------- Step 16: schedule = edge colouring of the Tanner graph ---------- */
  (() => {
    const root = $("#fig-sched");
    if (!root) return;
    const svg = $<SVGSVGElement>("svg", root);
    const st = $(".status", root);
    const lab = $(".stepl", root);
    const prev = $<HTMLButtonElement>("[data-act=prev]", root);
    const next = $<HTMLButtonElement>("[data-act=next]", root);
    const ps = $$("[data-k]", root);
    const rows = (s: string) => s.split(" ").map((r) => r.split("").map(Number));
    const HAM = rows("1010101 0110011 0001111");
    const CODES: Record<string, { hz: number[][]; hx: number[][] }> = {
      rep: { hz: rows("110 011"), hx: [] },
      c422: { hz: rows("1111"), hx: rows("1111") },
      prod: { hz: rows("11001 00111"), hx: rows("10101 01011") },
      steane: { hz: HAM, hx: HAM },
    };
    let key = ps.find((b) => b.getAttribute("aria-pressed") === "true")?.dataset.k ?? "steane";
    let k = 0;
    type E = { t: "z" | "x"; c: number; d: number; s: number };
    let E: E[] = [];
    let DZ = 0;
    let DX = 0;
    let n = 0;
    let code = CODES[key];
    const build = () => {
      code = CODES[key];
      n = (code.hz[0] ?? code.hx[0]).length;
      const part = (h: number[][], t: "z" | "x", off: number) => {
        const es: [number, number][] = [];
        h.forEach((r, i) => {
          r.forEach((b, j) => {
            if (b) es.push([i, j]);
          });
        });
        const { col, D } = edgeColour(es, h.length);
        return { es: es.map(([c, d], i): E => ({ t, c, d, s: off + col[i] })), D };
      };
      const z = part(code.hz, "z", 0);
      DZ = z.D;
      const x = part(code.hx, "x", DZ);
      DX = x.D;
      E = [...z.es, ...x.es];
      k = 0;
    };
    const draw = () => {
      const T = DZ + DX;
      const gap = 58;
      const W = Math.max(n, code.hz.length, code.hx.length) * gap + 40;
      const yx = 34;
      const yd = 124;
      const yz = 214;
      const xs = (cnt: number, i: number) => W / 2 + (i - (cnt - 1) / 2) * gap;
      const pos = (e: E): [number, number, number, number] => {
        const cnt = (e.t === "z" ? code.hz : code.hx).length;
        return [xs(cnt, e.c), e.t === "z" ? yz : yx, xs(n, e.d), yd];
      };
      let s = "";
      const cur = E.filter((e) => e.s === k - 1);
      for (const e of E) {
        const [x1, y1, x2, y2] = pos(e);
        const cls = k === 0 ? "all" : e.s === k - 1 ? "now" : e.s < k - 1 ? "done" : "todo";
        s += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="te ${e.t} ${cls}"/>`;
        if (k > 0 && e.s === k - 1) {
          // Near the check's end where edges fan out so labels of one step do not collide.
          const lx = x1 + (x2 - x1) * 0.2;
          const ly = y1 + (y2 - y1) * 0.2;
          s += `<text x="${lx}" y="${ly + 4}" text-anchor="middle" class="tl ${e.t}${e.s === k - 1 ? " now" : ""}">${e.s}</text>`;
        }
      }
      const busy = new Set(cur.flatMap((e) => [`${e.t}${e.c}`, `d${e.d}`]));
      const box = (x: number, y: number, t: string, id: string, txt: string) =>
        `<rect x="${x - 13}" y="${y - 13}" width="26" height="26" rx="4" class="tv ${t}${busy.has(id) ? " on" : ""}"/><text x="${x}" y="${y + 4.5}" text-anchor="middle" class="tn">${txt}</text>`;
      code.hx.forEach((_r, i) => {
        s += box(xs(code.hx.length, i), yx, "x", `x${i}`, `X${i}`);
      });
      code.hz.forEach((_r, i) => {
        s += box(xs(code.hz.length, i), yz, "z", `z${i}`, `Z${i}`);
      });
      for (let j = 0; j < n; j++)
        s += `<circle cx="${xs(n, j)}" cy="${yd}" r="14" class="tv d${busy.has(`d${j}`) ? " on" : ""}"/><text x="${xs(n, j)}" y="${yd + 4.5}" text-anchor="middle" class="tn">${j}</text>`;
      svg.setAttribute("viewBox", `0 0 ${W} 248`);
      svg.style.maxWidth = `${Math.round(W * 1.35)}px`;
      svg.innerHTML = s;
      prev.disabled = k === 0;
      next.disabled = k === T;
      const cnot = E.length;
      if (k === 0) {
        lab.textContent = L("All time steps", "全部时间步");
        st.innerHTML = L(
          `${cnot} CNOTs, one per edge. The bit-parity part needs ${tx(`\\Delta_Z = ${DZ}`)} steps${DX ? `, the phase-parity part ${tx(`\\Delta_X = ${DX}`)}, so ${T} time steps in all instead of ${cnot}` : `, so ${T} time steps instead of ${cnot}`}. Press Next to see which edges share each time step.`,
          `${cnot} 个 CNOT，每条边一个。比特奇偶部分需要 ${tx(`\\Delta_Z = ${DZ}`)} 步${DX ? `，相位奇偶部分需要 ${tx(`\\Delta_X = ${DX}`)} 步，所以一共 ${T} 个时间步，而不是 ${cnot} 个` : `，所以一共 ${T} 个时间步，而不是 ${cnot} 个`}。点“下一步”，逐个查看每个时间步包含哪些边。`,
        );
      } else {
        const z = k <= DZ;
        lab.textContent = L(`Time step ${k - 1} (${k} of ${T})`, `时间步 ${k - 1}（第 ${k} 个，共 ${T} 个）`);
        const g = cur
          .map((e) => (e.t === "z" ? `${tx(`q_{${e.d}}`)} → Z${e.c}` : `X${e.c} → ${tx(`q_{${e.d}}`)}`))
          .join(L(", ", "，"));
        const one = (z ? code.hz : code.hx).length === 1;
        st.innerHTML =
          cur.length > 1
            ? L(
                `${z ? "Bit-parity part" : "Phase-parity part"}: ${cur.length} CNOTs at once (${g}). No two of them share a qubit, so they can run together.`,
                `${z ? "比特奇偶部分" : "相位奇偶部分"}：同时运行 ${cur.length} 个 CNOT（${g}）。它们两两不共享量子比特，所以可以同时运行。`,
              )
            : L(
                `${z ? "Bit-parity part" : "Phase-parity part"}: 1 CNOT (${g}).${one ? " This part has only one check, so its scratch qubit is busy at every step, and no two of its gates can share a time step." : ""}`,
                `${z ? "比特奇偶部分" : "相位奇偶部分"}：1 个 CNOT（${g}）。${one ? "这一部分只有一个校验，它的暂存量子比特每一步都被占用，所以没有哪两个门能排进同一个时间步。" : ""}`,
              );
      }
    };
    on(prev, "click", () => {
      if (k > 0) {
        k--;
        draw();
      }
    });
    on(next, "click", () => {
      if (k < DZ + DX) {
        k++;
        draw();
      }
    });
    for (const b of ps)
      on(b, "click", () => {
        key = b.dataset.k ?? "steane";
        press(ps, b);
        build();
        draw();
      });
    build();
    draw();
  })();

  /* ---------- Step 16: mixing the two parts, [[4, 2, 2]] ---------- */
  (() => {
    const root = $("#fig-merge");
    if (!root) return;
    const circ = $(".circ", root);
    const ord = $(".order", root);
    const res = $(".res", root);
    const ss = $$("[data-s]", root);
    const fs = $$("[data-f]", root);
    let sch = ss.find((b) => b.getAttribute("aria-pressed") === "true")?.dataset.s ?? "A";
    let flip = false;
    const A = 4;
    const B = 5;
    // The gates in time order, each time step a pair: [a onto q_t, q_r onto b]
    const steps = (): [number, number][][] => {
      if (sch === "S")
        return [
          ...[0, 1, 2, 3].map((t): [number, number][] => [[t, B]]),
          ...[0, 1, 2, 3].map((t): [number, number][] => [[A, t]]),
        ];
      const o = sch === "A" ? 1 : 2;
      return [0, 1, 2, 3].map((t): [number, number][] => [
        [A, t],
        [(t + o) % 4, B],
      ]);
    };
    const sim = (st: [number, number][][]) => {
      const N = 6;
      let v = new Float64Array(64);
      const bit = (q: number) => 1 << (N - 1 - q);
      v[0] = Math.SQRT1_2;
      v[bit(0) | bit(1) | bit(2) | bit(3)] = Math.SQRT1_2;
      const X = (q: number) => {
        const w = new Float64Array(64);
        for (let i = 0; i < 64; i++) w[i ^ bit(q)] = v[i];
        v = w;
      };
      const H = (q: number) => {
        const w = new Float64Array(64);
        for (let i = 0; i < 64; i++) {
          if (i & bit(q)) continue;
          const a0 = v[i];
          const a1 = v[i | bit(q)];
          w[i] = (a0 + a1) * Math.SQRT1_2;
          w[i | bit(q)] = (a0 - a1) * Math.SQRT1_2;
        }
        v = w;
      };
      const CX = (c: number, t: number) => {
        const w = new Float64Array(64);
        for (let i = 0; i < 64; i++) w[i & bit(c) ? i ^ bit(t) : i] = v[i];
        v = w;
      };
      if (flip) X(0);
      H(A);
      for (const s of st) for (const [c, t] of s) CX(c, t);
      H(A);
      const p = [0, 0, 0, 0];
      for (let i = 0; i < 64; i++) p[(i & bit(A) ? 2 : 0) + (i & bit(B) ? 1 : 0)] += v[i] * v[i];
      return p;
    };
    const draw = () => {
      const st = steps();
      const cols: Gate[][] = [
        flip
          ? [
              { t: "E", w: 0 },
              { t: "H", w: A },
            ]
          : [{ t: "H", w: A }],
      ];
      const box: Box[] = [];
      for (const [i, s] of st.entries()) {
        const c0 = cols.length;
        for (const [c, t] of s)
          cols.push([
            { t: "c", w: c },
            { t: "x", w: t },
          ]);
        box.push([c0, cols.length - 1, 0, L(`step ${i}`, `第 ${i} 步`)]);
      }
      cols.push(
        [{ t: "H", w: A }],
        [
          { t: "m", w: A },
          { t: "m", w: B },
        ],
      );
      const names = [
        ...[0, 1, 2, 3].map(() => L("data", "数据")),
        L('scratch <tspan font-style="italic">a</tspan>', '暂存 <tspan font-style="italic">a</tspan>'),
        L('scratch <tspan font-style="italic">b</tspan>', '暂存 <tspan font-style="italic">b</tspan>'),
      ];
      const cw = Math.max(34, Math.min(50, Math.floor(((circ.clientWidth || 700) - LW - 16) / cols.length)));
      circ.innerHTML = circuit(cols, {
        names,
        cw,
        box,
        label: L("The [[4, 2, 2]] checks, scheduled", "[[4, 2, 2]] 码的校验，按时间步排好"),
      });
      // When each data qubit is changed (by a) and read (by b).
      const wr: number[] = [];
      const rd: number[] = [];
      st.forEach((s, i) => {
        for (const [c, t] of s) {
          if (c === A) wr[t] = i;
          if (t === B) rd[c] = i;
        }
      });
      let cnt = 0;
      const tr = [0, 1, 2, 3]
        .map((q) => {
          const xf = wr[q] < rd[q];
          if (xf) cnt++;
          return `<tr${xf ? ' class="xf"' : ""}><td>${tx(`q_{${q}}`)}</td><td>${wr[q]}</td><td>${rd[q]}</td><td>${xf ? L("phase-parity", "相位奇偶") : L("bit-parity", "比特奇偶")}</td></tr>`;
        })
        .join("");
      ord.innerHTML =
        `<table class="ordt"><thead><tr><th>${L("Qubit", "量子比特")}</th><th>${L("<i>a</i> changes it in step", "<i>a</i> 改写它的时间步")}</th><th>${L("<i>b</i> reads it in step", "<i>b</i> 读取它的时间步")}</th><th>${L("first gate", "先到的门")}</th></tr></thead><tbody>${tr}</tbody></table>` +
        `<p class="verdict${cnt % 2 ? " bad" : ""}">${L(`The phase-parity gate comes first on <b>${cnt}</b> qubit${cnt === 1 ? "" : "s"}: ${cnt % 2 ? "odd, so the rule is broken" : "even, so the rule holds"}.`, `相位奇偶的门先到的量子比特有 <b>${cnt}</b> 个：${cnt % 2 ? "奇数，违反规则" : "偶数，满足规则"}。`)}</p>`;
      const p = sim(st);
      const labs = ["00", "01", "10", "11"].map((r) => `(${r[0]}, ${r[1]})`);
      const good = p.some((x) => x > 0.999);
      const exp = flip
        ? L("(0, 1): only the bit-parity check sees the bit flip", "(0, 1)：只有比特奇偶校验看到了比特翻转")
        : L("(0, 0): both checks answer 0, as on every codeword", "(0, 0)：两个校验都回答 0，正如在任何码字上一样");
      res.innerHTML =
        `<p class="lab">${L("Readings of (<i>a</i>, <i>b</i>), over many runs:", "（<i>a</i>, <i>b</i>）的读数，多次运行：")}</p>` +
        bars(labs.map((l, i): [string, number] => [l, p[i]])) +
        `<p class="verdict${good ? "" : " bad"}">${
          good
            ? L(`The readings are always ${exp}.`, `读数总是 ${exp}。`)
            : L(
                "<b>Each pair of readings has probability 1/4</b> for every syndrome. Even together, the readings tell us nothing about the syndrome.",
                "<b>四种读数组合的概率都是 1/4。</b>无论校正子是什么，分布都一样。两个读数合起来也分辨不出校正子。",
              )
        }</p>`;
    };
    for (const b of ss)
      on(b, "click", () => {
        sch = b.dataset.s ?? "A";
        press(ss, b);
        draw();
      });
    for (const b of fs)
      on(b, "click", () => {
        flip = b.dataset.f === "1";
        press(fs, b);
        draw();
      });
    draw();
    let lastW = circ.clientWidth;
    observe(
      new ResizeObserver(() => {
        if (circ.clientWidth !== lastW) {
          lastW = circ.clientWidth;
          draw();
        }
      }),
    ).observe(circ);
  })();
}
