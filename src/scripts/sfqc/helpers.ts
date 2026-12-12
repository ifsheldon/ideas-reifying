import type katexType from "katex";
import type { Locale } from "@/i18n/ui";
import { KATEX_MACROS } from "@/lib/math/katex-macros";

type Lang = Locale;

export type Katex = typeof katexType;
export type Gate = {
  t: "H" | "X" | "Y" | "Z" | "C" | "c" | "x" | "m" | "B" | "E";
  w: number;
  hl?: boolean;
  to?: number;
  lab?: string;
};
export type Box = [number, number, number, string];
export type Bits = ArrayLike<number> & { [i: number]: number };
export type Cell = { x: number; y: number };
export type Check = Cell & { t: "z" | "x"; nb: { q: number; dx: number; dy: number; wrap: boolean }[] };

export interface Env {
  signal: AbortSignal;
  observers: { disconnect(): void }[];
  rafs: number[];
}

export function createSfqcHelpers(lang: Lang, doc: HTMLElement, katex: Katex, env: Env) {
  const ZH = lang === "zh";
  const L = <S>(en: S, zh: S): S => (ZH ? zh : en);
  const { signal } = env;

  const on = <K extends keyof HTMLElementEventMap>(
    el: EventTarget,
    type: K | string,
    fn: (e: HTMLElementEventMap[K]) => void,
    opts: AddEventListenerOptions = {},
  ) => el.addEventListener(type, fn as EventListener, { ...opts, signal });

  const observe = <O extends { disconnect(): void }>(o: O) => {
    env.observers.push(o);
    return o;
  };

  const $ = <E extends Element = HTMLElement>(s: string, r: ParentNode = doc) => r.querySelector(s) as E;
  const $$ = <E extends Element = HTMLElement>(s: string, r: ParentNode = doc) => [...r.querySelectorAll<E>(s)];

  const MINUS = "−";
  const KETS = ["00", "01", "10", "11"].map((k) => `\\ket{${k}}`);
  const KC = new Map<string, string>();

  const fb = (s: string) =>
    s
      .replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c] ?? c)
      .replace(/\\ket\{([^}]*)\}/g, "|$1⟩")
      .replace(/\\norm\{([^}]*)\}/g, "‖$1‖")
      .replace(
        /\\(psi|theta|alpha|otimes|cdot|pm)/g,
        (_m, w: string) => ({ psi: "ψ", theta: "θ", alpha: "α", otimes: "⊗", cdot: "·", pm: "±" })[w] ?? w,
      )
      .replace(/\\(rank|cos|sin)/g, "$1 ")
      .replace(/\\text\{([^}]*)\}/g, "$1")
      .replace(/\\[,;! ]|\\q?quad/g, " ")
      .replace(/\\[A-Za-z]+/g, "")
      .replace(/[{}]/g, "")
      .replace(/-/g, "−")
      .replace(/_([A-Za-z0-9+−]+)/g, "<sub>$1</sub>")
      .replace(/\^([A-Za-z0-9]+)/g, "<sup>$1</sup>");

  const vlen = (s: string) =>
    s
      .replace(/\\(?:ket|bra)\{([^{}]*)\}/g, "|$1>")
      .replace(/\\(?:text|mathrm|operatorname)\{([^{}]*)\}/g, "$1")
      .replace(/\\[a-zA-Z]+/g, "x")
      .replace(/\\[,;:! ]|[{}\s^_]/g, "").length;

  const nbk = (s: string) => {
    const Tk = s.match(/\\[a-zA-Z]+ ?|\\.|[^\\]/g) || [];
    const BIN = /^(\+|-|\\(otimes|times|cdot|oplus|pm) ?)$/;
    const REL = /^(=|\\(neq|le|ge|equiv|approx|to) ?)$/;
    const walk = (f: (t: string, b: number, p: number) => string | undefined) => {
      let b = 0;
      let p = 0;
      return Tk.map((t) => {
        if (t === "{") b++;
        else if (t === "}") b--;
        else if (!b && (t === "(" || t === "\\{")) p++;
        else if (!b && (t === ")" || t === "\\}")) p--;
        return f(t, b, p);
      });
    };
    let rel = false;
    walk((t, b, p) => {
      if (!b && !p && REL.test(t)) rel = true;
      return undefined;
    });
    return walk((t, b, p) => (!b && BIN.test(t) && (rel || p > 0) ? `${t.trimEnd()}\\nobreak ` : t)).join("");
  };

  const tx = (s: string, d?: boolean) => {
    const k = (d ? "D" : "I") + s;
    let h = KC.get(k);
    if (h === undefined) {
      const long = !d && vlen(s) > 16;
      try {
        h = katex.renderToString(long ? nbk(s) : s, {
          displayMode: !!d,
          throwOnError: false,
          macros: { ...KATEX_MACROS },
        });
      } catch {
        h = fb(s);
      }
      if (!d && !long) h = `<span class="knb">${h}</span>`;
      if (KC.size > 3000) KC.clear();
      KC.set(k, h);
    }
    return h;
  };

  const GLUE = L(
    /^\u2060?((?:['’]s\b|s\b|-[A-Za-z]+|[,.;:!?)\]’”"'])+)/,
    /^\u2060?((?:['’]s\b|s\b|-[A-Za-z]+|[,.;:!?)\]’”"'，。；：！？）、])+)/,
  );

  const glue = (root: Element) => {
    for (const k of root.querySelectorAll(".katex")) {
      if (k.closest(".katex-display,.nobr")) continue;
      const el = k.parentElement?.classList.contains("knb") ? k.parentElement : k;
      const n = el.nextSibling;
      const m = n && n.nodeType === 3 && (n as Text).data.match(GLUE);
      if (!m) continue;
      const w = document.createElement("span");
      w.className = el.classList.contains("knb") ? "nobr" : "nobr long";
      el.replaceWith(w);
      w.append(el, m[1]);
      (n as Text).data = (n as Text).data.slice(m[0].length);
      const bs = k.querySelectorAll(".katex-html>.katex-base");
      const lb = bs[bs.length - 1];
      if (lb && !el.classList.contains("knb")) {
        const g = document.createElement("span");
        g.className = "knb";
        lb.replaceWith(g);
        g.append(lb);
      }
    }
  };

  observe(
    new MutationObserver((ms) => {
      const t = new Set<Element>();
      for (const m of ms) if (m.target.nodeType === 1) t.add(m.target as Element);
      t.forEach(glue);
    }),
  ).observe(doc, { childList: true, subtree: true });

  const plain = (el: Element) => {
    const c = el.cloneNode(true) as Element;
    for (const n of c.querySelectorAll(".katex-html,annotation")) n.remove();
    return (c.textContent ?? "").replace(/\s+/g, " ").trim();
  };

  const f2t = (x: number) => (Math.abs(x) < 0.005 ? 0 : x).toFixed(2);
  const pct = (p: number) => `${Math.round(Math.max(0, Math.min(1, p)) * 100)}%`;
  const f2 = (x: number) => (Math.abs(x) < 0.005 ? 0 : x).toFixed(2).replace("-", MINUS);
  const press = (list: Element[], btn: Element | null) => {
    for (const b of list) b.setAttribute("aria-pressed", String(b === btn));
  };

  const lin = (v: number[], kets: string[]) => {
    let s = "";
    v.forEach((a, i) => {
      if (Math.abs(a) < 0.005) return;
      const m = Math.abs(a).toFixed(2) + kets[i];
      s += s ? (a < 0 ? " - " : " + ") + m : (a < 0 ? "-" : "") + m;
    });
    return s || "0";
  };

  const bars = (rows: [string, number][]) =>
    `<div class="bars">${rows
      .map(
        ([l, p]) =>
          `<div class="bar"><span>${l}</span><span class="t"><i style="width:${(Math.max(0, Math.min(1, p)) * 100).toFixed(1)}%"></i></span><span class="v">${pct(p)}</span></div>`,
      )
      .join("")}</div>`;

  /* ---------- GF(2) on 0/1 arrays ---------- */
  const xorInto = (a: Bits, b: Bits) => {
    for (let i = 0; i < a.length; i++) a[i] ^= b[i];
  };

  function basisOf(rows: Bits[]) {
    const B: { v: number[]; p: number }[] = [];
    for (const r of rows) {
      const v = Array.from(r);
      for (const b of B) if (v[b.p]) xorInto(v, b.v);
      const p = v.indexOf(1);
      if (p < 0) continue;
      for (const b of B) if (b.v[p]) xorInto(b.v, v);
      B.push({ v, p });
    }
    return B;
  }

  function inSpan(B: { v: number[]; p: number }[], v0: Bits) {
    const v = Array.from(v0);
    for (const b of B) if (v[b.p]) xorInto(v, b.v);
    return v.indexOf(1) < 0;
  }

  const dot = (a: Bits, b: Bits) => {
    let s = 0;
    for (let i = 0; i < a.length; i++) s += a[i] & b[i];
    return s;
  };

  /* ---------- circuits ---------- */
  const LW = 132;
  function circuit(
    cols: Gate[][],
    o: { names?: string[]; lw?: number; cw?: number; box?: Box[]; pad?: boolean; span?: number; label?: string } = {},
  ) {
    const names =
      o.names ||
      L(
        ["data", "data", 'scratch <tspan class="km">|0⟩</tspan>'],
        ["数据", "数据", '暂存 <tspan class="km">|0⟩</tspan>'],
      );
    const lw = o.lw || LW;
    const cw = o.cw || 54;
    const top = o.box || o.pad ? 46 : 26;
    const gap = 46;
    const span = Math.max(o.span || 0, cols.length);
    const off = (span - cols.length) / 2;
    const W = lw + span * cw + 16;
    const H = top + 26 + (names.length - 1) * gap;
    const Y = (w: number) => top + w * gap;
    const X = (i: number) => lw + (i + off) * cw + cw / 2;
    let s = "";
    for (const [a, b, w0, lab] of o.box || []) {
      const x0 = X(a) - cw / 2 + 4;
      const x1 = X(b) + cw / 2 - 4;
      const y0 = Y(w0) - 21;
      const y1 = Y(names.length - 1) + 21;
      s += `<rect x="${x0}" y="${y0}" width="${x1 - x0}" height="${y1 - y0}" rx="8" class="cbox"/><text x="${(x0 + x1) / 2}" y="${y0 - 7}" text-anchor="middle" class="cbl${cw < 50 ? " sm" : ""}">${lab}</text>`;
    }
    names.forEach((n, w) => {
      s += `<text x="${lw - 34}" y="${Y(w) + 4.5}" text-anchor="end" class="cn">${n}</text><text x="${lw - 28}" y="${Y(w) + 4.5}" class="cn cq"><tspan class="kmi">q</tspan><tspan dy="3.5" class="ksub">${w}</tspan></text><line x1="${lw - 6}" y1="${Y(w)}" x2="${W - 6}" y2="${Y(w)}" class="cw"/>`;
    });
    cols.forEach((col, i) => {
      const ws = col.filter((g) => g.t !== "H" && g.t !== "m" && g.t !== "E").map((g) => g.w);
      if (ws.length > 1)
        s += `<line x1="${X(i)}" y1="${Y(Math.min(...ws))}" x2="${X(i)}" y2="${Y(Math.max(...ws))}" class="cw"/>`;
      for (const g of col) {
        const x = X(i);
        const y = Y(g.w);
        if (g.t === "H" || g.t === "X" || g.t === "Y" || g.t === "Z" || g.t === "C")
          s += `<rect x="${x - 14}" y="${y - 14}" width="28" height="28" rx="5" class="cg${g.hl ? " hl" : ""}"/><text x="${x - 0.5}" y="${y + 6.5}" text-anchor="middle" class="ct"${g.t === "C" ? ' font-style="italic"' : ""}>${g.t}</text>`;
        else if (g.t === "B") {
          const y1 = Y(g.to ?? g.w);
          const lab = (g.lab ?? "").replace(/⊗/g, '<tspan class="cop">⊗</tspan>');
          s += `<rect x="${x - 25}" y="${y - 14}" width="50" height="${y1 - y + 28}" rx="5" class="cg${g.hl ? " hl" : ""}"/><text x="${x}" y="${(y + y1) / 2 + 6}" text-anchor="middle" class="ct" style="font-size:17px">${lab}</text>`;
        } else if (g.t === "E")
          s += `<g class="cerr"><rect x="${x - 14}" y="${y - 14}" width="28" height="28" rx="5"/><text x="${x - 0.5}" y="${y + 6.5}" text-anchor="middle" class="ct">X</text><path d="M${x + 9} ${y - 25}l-7 10h5l-4 9 10-12h-5l4-7z"/></g>`;
        else if (g.t === "c") s += `<circle cx="${x}" cy="${y}" r="5.5" class="cd"/>`;
        else if (g.t === "x")
          s += `<circle cx="${x}" cy="${y}" r="12" class="co"/><path d="M${x - 12} ${y}H${x + 12}M${x} ${y - 12}V${y + 12}" class="cw"/>`;
        else if (g.t === "m")
          s += `<rect x="${x - 16}" y="${y - 14}" width="32" height="28" rx="5" class="cg"/><path d="M${x - 10} ${y + 6}A11 11 0 0 1 ${x + 10} ${y + 6}M${x} ${y + 6}L${x + 7} ${y - 7}" class="cw"/>`;
      }
    });
    return `<svg viewBox="0 0 ${W} ${H}" class="csvg" style="max-width:${Math.round(W * 1.3)}px" role="img" aria-label="${o.label || L("Circuit", "电路")}">${s}</svg>`;
  }

  /* ---------- lattices ---------- */
  const U = 40;
  function makeLattice(n1: number, n2: number, cyc: boolean) {
    const W = cyc ? 2 * n1 : 2 * n1 - 1;
    const H = cyc ? 2 * n2 : 2 * n2 - 1;
    const Q: Cell[] = [];
    const ZC: Check[] = [];
    const XC: Check[] = [];
    const at = new Map<string, number>();
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        if ((x + y) % 2 === 0) {
          at.set(`${x},${y}`, Q.length);
          Q.push({ x, y });
        } else if (x % 2 === 0) ZC.push({ x, y, t: "z", nb: [] });
        else XC.push({ x, y, t: "x", nb: [] });
      }
    const C = [...ZC, ...XC];
    for (const c of C) {
      for (const [dx, dy] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        let x = c.x + dx;
        let y = c.y + dy;
        let wrap = false;
        if (x < 0 || x >= W || y < 0 || y >= H) {
          if (!cyc) continue;
          x = (x + W) % W;
          y = (y + H) % H;
          wrap = true;
        }
        c.nb.push({ q: at.get(`${x},${y}`) as number, dx, dy, wrap });
      }
    }
    const n = Q.length;
    const row = (c: Check) => {
      const r = new Array(n).fill(0);
      for (const e of c.nb) r[e.q] ^= 1;
      return r;
    };
    return {
      W,
      H,
      Q,
      ZC,
      XC,
      C,
      n,
      cyc,
      BX: basisOf(XC.map(row)),
      BZ: basisOf(ZC.map(row)),
      rowsX: XC.map(row),
      rowsZ: ZC.map(row),
    };
  }

  const par = (c: Check, v: Bits) => c.nb.reduce((a, e) => a ^ v[e.q], 0);

  function verdict(Lt: ReturnType<typeof makeLattice>, ex: Uint8Array, ez: Uint8Array) {
    const lz = Lt.ZC.filter((c) => par(c, ex)).length;
    const lx = Lt.XC.filter((c) => par(c, ez)).length;
    if (ex.indexOf(1) < 0 && ez.indexOf(1) < 0)
      return L("No flips. Every check answers 0.", "没有翻转。每个校验都回答 0。");
    if (lz || lx) {
      if (ZH) {
        const k = [lz ? `${lz} 个比特奇偶校验（红色）` : "", lx ? `${lx} 个相位奇偶校验（蓝色）` : ""]
          .filter(Boolean)
          .join("和");
        return `探测到错误：${k}被点亮。`;
      }
      const k = [lz ? `${lz} bit-parity (red)` : "", lx ? `${lx} phase-parity (blue)` : ""]
        .filter(Boolean)
        .join(" and ");
      return `Detected: ${k} ${lz + lx === 1 ? "check is" : "checks are"} lit.`;
    }
    const bx = !inSpan(Lt.BX, ex);
    const bz = !inSpan(Lt.BZ, ez);
    if (!bx && !bz)
      return L(
        "No check is lit, and these flips equal a product of checks, so the stored data is unchanged.",
        "没有校验被点亮，而且这些翻转等于若干校验的乘积，所以存储的数据没有改变。",
      );
    return L(
      `No check is lit, yet the stored data changed: a logical ${bx && bz ? "bit flip and a logical sign flip" : bx ? "bit flip" : "sign flip"}.`,
      `没有校验被点亮，存储的数据却变了：这是一次${bx && bz ? "逻辑比特翻转，外加一次逻辑符号翻转" : bx ? "逻辑比特翻转" : "逻辑符号翻转"}。`,
    );
  }

  function latSVG(
    Lt: ReturnType<typeof makeLattice>,
    ex: Uint8Array,
    ez: Uint8Array,
    o: { chains?: boolean; edges?: boolean },
    prev: Set<string>,
  ) {
    const P = U * (Lt.cyc ? 0.95 : 0.62);
    const cm = o.chains ? U * 1.3 : 0;
    const ox = P + cm;
    const oy = P + cm;
    const X = (x: number) => ox + x * U;
    const Y = (y: number) => oy + y * U;
    const vw = ox + (Lt.W - 1) * U + P;
    const vh = oy + (Lt.H - 1) * U + P;
    const lit = new Set<string>();
    let s = "";
    if (o.chains) {
      const cy = oy - U * 1.1;
      const cx = ox - U * 1.1;
      const e = U * 0.75;
      s += `<line x1="${X(0)}" y1="${cy}" x2="${X(Lt.W - 1)}" y2="${cy}" class="chl"/><line x1="${cx}" y1="${Y(0)}" x2="${cx}" y2="${Y(Lt.H - 1)}" class="chl"/>`;
      if (Lt.cyc)
        s += `<line x1="${X(Lt.W - 1)}" y1="${cy}" x2="${X(Lt.W - 1) + e}" y2="${cy}" class="chl wr"/><line x1="${X(0) - e}" y1="${cy}" x2="${X(0)}" y2="${cy}" class="chl wr"/><line x1="${cx}" y1="${Y(Lt.H - 1)}" x2="${cx}" y2="${Y(Lt.H - 1) + e}" class="chl wr"/><line x1="${cx}" y1="${Y(0) - e}" x2="${cx}" y2="${Y(0)}" class="chl wr"/>`;
      for (let x = 0; x < Lt.W; x++)
        s +=
          x % 2
            ? `<rect data-cx="${x}" x="${X(x) - 5.5}" y="${cy - 5.5}" width="11" height="11" class="cm"/>`
            : `<circle data-cx="${x}" cx="${X(x)}" cy="${cy}" r="6.5" class="cm"/>`;
      for (let y = 0; y < Lt.H; y++)
        s +=
          y % 2
            ? `<rect data-cy="${y}" x="${cx - 5.5}" y="${Y(y) - 5.5}" width="11" height="11" class="cm"/>`
            : `<circle data-cy="${y}" cx="${cx}" cy="${Y(y)}" r="6.5" class="cm"/>`;
    }
    if (o.edges && !Lt.cyc) {
      const a = U * 0.55;
      const x0 = X(0) - a;
      const x1 = X(Lt.W - 1) + a;
      const y0 = Y(0) - a;
      const y1 = Y(Lt.H - 1) + a;
      s += `<line x1="${x0}" y1="${y0}" x2="${x1}" y2="${y0}" class="bb"/><line x1="${x0}" y1="${y1}" x2="${x1}" y2="${y1}" class="bb"/><line x1="${x0}" y1="${y0}" x2="${x0}" y2="${y1}" class="bs"/><line x1="${x1}" y1="${y0}" x2="${x1}" y2="${y1}" class="bs"/>`;
    }
    for (const c of Lt.C) {
      const lit1 = par(c, c.t === "z" ? ex : ez);
      const k = c.t === "z" ? "zc" : "xc";
      const cl = `ed ${k}${lit1 ? " on" : ""}`;
      for (const e of c.nb) {
        const q = Lt.Q[e.q];
        if (e.wrap)
          s += `<line x1="${X(c.x)}" y1="${Y(c.y)}" x2="${X(c.x) + e.dx * U * 0.8}" y2="${Y(c.y) + e.dy * U * 0.8}" class="${cl} wr"/><line x1="${X(q.x)}" y1="${Y(q.y)}" x2="${X(q.x) - e.dx * U * 0.8}" y2="${Y(q.y) - e.dy * U * 0.8}" class="${cl} wr"/>`;
        else s += `<line x1="${X(c.x)}" y1="${Y(c.y)}" x2="${X(q.x)}" y2="${Y(q.y)}" class="${cl}"/>`;
      }
    }
    const h = U * 0.22;
    for (const c of Lt.C) {
      const lit1 = par(c, c.t === "z" ? ex : ez);
      const k = c.t === "z" ? "zc" : "xc";
      const id = `${c.x},${c.y}`;
      if (lit1) lit.add(id);
      s += `<rect x="${X(c.x) - h}" y="${Y(c.y) - h}" width="${2 * h}" height="${2 * h}" rx="3" class="ck ${k}${lit1 ? " on" : ""}${lit1 && !prev.has(id) ? " new" : ""}" data-x="${c.x}" data-y="${c.y}" data-k="${k}"/>`;
    }
    Lt.Q.forEach((q, i) => {
      const a = ex[i];
      const b = ez[i];
      const t = a && b ? "y" : a ? "x" : b ? "z" : "";
      const aria = L(
        `qubit in column ${q.x + 1}, row ${q.y + 1}${t ? `, flipped ${t.toUpperCase()}` : ""}`,
        `第 ${q.x + 1} 列、第 ${q.y + 1} 行的量子比特${t ? `，已施加 ${t.toUpperCase()}` : ""}`,
      );
      s += `<g class="q" data-q="${i}" data-x="${q.x}" data-y="${q.y}" tabindex="0" role="button" aria-label="${aria}"><circle class="hit" cx="${X(q.x)}" cy="${Y(q.y)}" r="${U * 0.47}"/><circle class="qc ${t}" cx="${X(q.x)}" cy="${Y(q.y)}" r="${U * 0.27}"/>${t ? `<text class="ql" x="${X(q.x) - 0.5}" y="${Y(q.y) + 5.6}">${t.toUpperCase()}</text>` : ""}</g>`;
    });
    return { s, vb: `0 0 ${vw} ${vh}`, vw, lit };
  }

  function bindLattice(svg: SVGSVGElement, fn: (i: number, key: boolean) => void) {
    on(svg, "click", (e) => {
      const g = (e.target as Element).closest<SVGElement>("[data-q]");
      if (g) fn(+(g.dataset.q ?? 0), false);
    });
    on(svg, "keydown", (e: KeyboardEvent) => {
      const g = (e.target as Element).closest<SVGElement>("[data-q]");
      if (g && (e.key === "Enter" || e.key === " ")) {
        e.preventDefault();
        const i = g.dataset.q;
        fn(+(i ?? 0), true);
        const nq = svg.querySelector<SVGElement>(`[data-q="${i}"]`);
        if (nq) nq.focus();
      }
    });
  }

  const trackRaf = (id: number) => {
    env.rafs.push(id);
    return id;
  };

  return {
    ZH,
    L,
    LW,
    KETS,
    on,
    observe,
    trackRaf,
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
  };
}

export type SfqcHelpers = ReturnType<typeof createSfqcHelpers>;
