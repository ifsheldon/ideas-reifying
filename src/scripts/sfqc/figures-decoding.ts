import { decodeRing, decodeTorus, FACES, RING_SIZE } from "@/lib/diagrams/qec-decoding";
import type { SfqcHelpers } from "./helpers";

export function mountDecodingFigures({ $, $$, L, tx, on, press, bindLattice }: SfqcHelpers) {
  for (const root of $$("figure.decoder")) {
    const ring = root.id === "fig-ring";
    const svg = $<SVGSVGElement>("svg", root);
    const checks = $$<SVGRectElement>(".check", svg);
    const qubits = $$<SVGGElement>("[data-q]", svg);
    const copies = $$<SVGCircleElement>("[data-copy]", svg);
    const routes = $$<SVGPathElement>("[data-route]", svg);
    const presets = $$<HTMLButtonElement>("button[data-flips]", root);
    const out = $(".out", root);
    const error = new Uint8Array(ring ? RING_SIZE : 2 * FACES);

    function render() {
      const result = ring ? decodeRing(error) : decodeTorus(error);
      const { lit, correction, logical } = result;
      for (const [i, check] of checks.entries()) check.classList.toggle("lit", lit.includes(i));
      for (const qubit of qubits) {
        const q = Number(qubit.dataset.q);
        qubit.setAttribute("aria-pressed", String(Boolean(error[q])));
        qubit.classList.toggle("corrected", correction.has(q));
      }
      for (const copy of copies) copy.classList.toggle("flipped", Boolean(error[Number(copy.dataset.copy)]));
      for (const path of routes) path.classList.toggle("active", correction.has(Number(path.dataset.route)));

      if (!error.includes(1)) {
        out.textContent = L("No flips yet. Select a qubit or try a preset.", "还没有翻转。点选量子比特，或试试预设。");
        return;
      }

      const n = correction.size;
      let info: string;
      if (!lit.length) {
        info = L("No check lights up. The decoder does nothing.", "没有校验亮起，译码器不做纠正。");
      } else if (result.layout === "ring") {
        const names = lit.map((i) => tx(`c_{${i}}`)).join(L(", ", "、"));
        const pairs = result.pairs.map(([a, b]) => tx(`(c_{${a}}, c_{${b}})`)).join(L(", ", "、"));
        info = L(
          `The lit checks are ${names}. Pairing them as ${pairs} takes ${n} ${n === 1 ? "flip" : "flips"}. The other choice takes ${RING_SIZE - n}.`,
          `亮起的校验有 ${names}。按 ${pairs} 配对要翻转 ${n} 次，另一种选法要翻转 ${RING_SIZE - n} 次。`,
        );
      } else {
        info = L(
          `${lit.length} faces light up. The shortest pairing crosses ${n} ${n === 1 ? "edge" : "edges"}. The decoder flips the marked ${n === 1 ? "qubit" : "qubits"}.`,
          `有 ${lit.length} 个面亮起。总长最短的配对路径穿过 ${n} 条边，译码器翻转虚线圈标出的量子比特。`,
        );
      }

      let verdict: string;
      if (logical) {
        verdict = lit.length
          ? L("<b>Logical error.</b> ", "<b>逻辑错误。</b>")
          : L("<b>Undetected logical error.</b> ", "<b>没探测到的逻辑错误。</b>");
        verdict += ring
          ? L("The remaining flips cover the entire ring.", "剩下的翻转覆盖了整个环。")
          : L(
              "The remaining flips wind an odd number of times around the torus in at least one direction.",
              "剩下的翻转至少沿一个方向绕了环面奇数圈。",
            );
      } else if (error.every((bit, q) => Boolean(bit) === correction.has(q))) {
        verdict = L("<b>Restored.</b> The error and correction cancel exactly.", "<b>已恢复。</b>错误和纠正恰好抵消。");
      } else {
        verdict = lit.length
          ? L("<b>Restored by another path.</b> ", "<b>换了一条路，也恢复了数据。</b>")
          : L("<b>Harmless.</b> ", "<b>数据完好。</b>");
        verdict += L(
          "The remaining loops are a sum of vertex checks. They leave the data unchanged.",
          "剩下的闭环是若干顶点校验之和，不会改变数据。",
        );
      }
      out.innerHTML = `<p>${info}</p><p class="verdict${logical ? " bad" : ""}">${verdict}</p>`;
    }

    bindLattice(svg, (q) => {
      error[q] ^= 1;
      press(presets, null);
      render();
    });
    for (const button of $$<HTMLButtonElement>("button", root)) {
      const flips = button.dataset.flips?.split(",").map(Number) ?? [];
      on(button, "click", () => {
        error.fill(0);
        for (const q of flips) error[q] = 1;
        press(presets, button);
        render();
      });
    }
    render();
  }
}
