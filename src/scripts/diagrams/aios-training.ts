import type { Locale } from "@/i18n/ui";

type Variant = "forward" | "backward";

const FWD_READOUTS: Record<Locale, readonly string[]> = {
  zh: [
    "<strong>步骤 1（数据分流）</strong>：原始输入送入上游学习组件，同时监督真值 <code>y</code> 沿顶部残差边直达损失函数。",
    "<strong>步骤 2（隐向量输入）</strong>：上游可学习组件将输入编码为隐向量，接入 GPT 骨干网络。",
    "<strong>步骤 3（AI OS 核心前向）</strong>：GPT 骨干网络在隐空间完成变换并输出新的隐向量序列。",
    "<strong>步骤 4（下游解码与损失）</strong>：下游学习组件把隐向量解码为输出，与真值对比计算损失值 <code>Loss</code>。",
  ],
  en: [
    "<strong>Step 1 (Input split)</strong>: Data enters the upstream module while ground-truth target <code>y</code> routes via the top skip connection to the Loss Function.",
    "<strong>Step 2 (Upstream latents)</strong>: The upstream learnable component encodes raw input into latent vectors aligned with the kernel.",
    "<strong>Step 3 (AI OS kernel forward)</strong>: GPT Backbone transforms incoming latents in sequence space and emits output latents.",
    "<strong>Step 4 (Downstream & Loss)</strong>: The downstream component decodes latents into predictions and evaluates <code>Loss</code> against target <code>y</code>.",
  ],
};

const BWD_READOUTS: Record<Locale, readonly string[]> = {
  zh: [
    "<strong>步骤 1（前向缓存）</strong>：虚线前向通路先缓存中间隐向量，并把真值送到损失函数计算起点。",
    "<strong>步骤 2（计算损失梯度）</strong>：<code>Loss</code> 经损失函数求导得到输出梯度 <code>∂L/∂ŷ</code>，开始向左回传。",
    "<strong>步骤 3（抵达下游组件）</strong>：<strong>情况一</strong> 在下游组件完成更新并终止传播（无需梯度 API）；<strong>情况二</strong> 继续向左传出 <code>∂L/∂z_out</code>。",
    "<strong>步骤 4（穿过 AI OS 核心）</strong>：<strong>情况二</strong> 需要梯度沿 GPT 骨干网络（AI OS 核心）逆向穿过，计算 <code>∂L/∂z_in</code>。",
    "<strong>步骤 5（上游组件更新）</strong>：梯度抵达情况二的上游学习组件，完成参数更新，使上游表征与 AI OS 核心对齐。",
  ],
  en: [
    "<strong>Step 1 (Forward cache)</strong>: Dashed forward wires compute activations and cache latents for backpropagation.",
    "<strong>Step 2 (Loss gradient)</strong>: <code>Loss</code> backpropagates through the Loss Function to emit output gradient <code>∂L/∂ŷ</code>.",
    "<strong>Step 3 (Downstream stop vs pass-through)</strong>: <strong>Case 1</strong> updates downstream parameters and stops with no Gradient API needed; <strong>Case 2</strong> passes <code>∂L/∂z_out</code> further left.",
    "<strong>Step 4 (Across AI OS kernel)</strong>: <strong>Case 2</strong> routes gradients backward through the GPT Backbone (AI OS kernel) via the Gradient API.",
    "<strong>Step 5 (Upstream update)</strong>: Gradients reach Case 2's upstream component so it updates its parameters and aligns with the kernel.",
  ],
};

class AiOsTrainingSimElement extends HTMLElement {
  private variant: Variant = "forward";
  private locale: Locale = "zh";
  private activeStep = -1;
  private isPlaying = false;
  private hasStarted = false;
  private isCompleted = false;
  private timerId = 0;
  private stepStartedAtMs: number | null = null;
  private remainingStepMs = 0;
  private reducedMotionQuery: MediaQueryList | null = null;

  private readonly handleMotionChange = () => {
    if (this.reducedMotionQuery?.matches && this.isPlaying) {
      this.pausePlayback();
    }
  };

  private readonly handleVisibilityChange = () => {
    if (document.visibilityState !== "visible" && this.isPlaying) {
      this.pausePlayback();
    }
  };

  private readonly onClick = (event: MouseEvent) => {
    const btn = (event.target as Element | null)?.closest<HTMLButtonElement>("[data-action]");
    if (!btn) return;
    const action = btn.dataset.action;
    if (action === "play") {
      this.togglePlayPause();
    } else if (action === "replay") {
      this.replayPlayback();
    }
  };

  connectedCallback(): void {
    this.cleanup();
    this.variant = this.dataset.variant === "backward" ? "backward" : "forward";
    this.locale = this.dataset.locale === "en" ? "en" : "zh";
    this.activeStep = -1;
    this.isPlaying = false;
    this.hasStarted = false;
    this.isCompleted = false;
    this.stepStartedAtMs = null;
    this.remainingStepMs = 0;

    this.reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    this.reducedMotionQuery.addEventListener("change", this.handleMotionChange);
    document.addEventListener("visibilitychange", this.handleVisibilityChange);
    this.addEventListener("click", this.onClick);

    this.render();
  }

  disconnectedCallback(): void {
    this.cleanup();
  }

  private cleanup(): void {
    this.clearTimer();
    this.isPlaying = false;
    this.stepStartedAtMs = null;
    this.removeEventListener("click", this.onClick);
    if (this.reducedMotionQuery) {
      this.reducedMotionQuery.removeEventListener("change", this.handleMotionChange);
      this.reducedMotionQuery = null;
    }
    document.removeEventListener("visibilitychange", this.handleVisibilityChange);
  }

  private maxStep(): number {
    return this.variant === "forward" ? 3 : 4;
  }

  private stepDurationMs(): number {
    return this.variant === "forward" ? 1150 : 1250;
  }

  private togglePlayPause(): void {
    if (this.isPlaying) {
      this.pausePlayback();
      return;
    }
    if (!this.hasStarted || this.isCompleted || this.activeStep < 0) {
      this.startFromBeginning();
      return;
    }
    this.resumePlayback();
  }

  private replayPlayback(): void {
    this.startFromBeginning();
  }

  private startFromBeginning(): void {
    this.clearTimer();
    this.hasStarted = true;
    this.isCompleted = false;
    if (this.reducedMotionQuery?.matches) {
      this.isPlaying = false;
      this.isCompleted = true;
      this.activeStep = this.maxStep();
      this.remainingStepMs = 0;
      this.render();
      return;
    }
    this.isPlaying = true;
    this.activeStep = 0;
    this.remainingStepMs = this.stepDurationMs();
    this.render();
    this.scheduleNextTick();
  }

  private resumePlayback(): void {
    this.clearTimer();
    if (this.reducedMotionQuery?.matches) {
      this.isPlaying = false;
      this.isCompleted = true;
      this.activeStep = this.maxStep();
      this.remainingStepMs = 0;
      this.render();
      return;
    }
    this.isPlaying = true;
    if (this.remainingStepMs <= 0) {
      this.remainingStepMs = this.stepDurationMs();
    }
    this.render();
    this.scheduleNextTick();
  }

  private pausePlayback(): void {
    this.clearTimer();
    if (this.stepStartedAtMs !== null) {
      const elapsed = Math.max(0, performance.now() - this.stepStartedAtMs);
      this.remainingStepMs = Math.max(120, this.remainingStepMs - elapsed);
    }
    this.isPlaying = false;
    this.stepStartedAtMs = null;
    this.render();
  }

  private scheduleNextTick(): void {
    this.clearTimer();
    this.stepStartedAtMs = performance.now();
    this.timerId = window.setTimeout(() => {
      this.timerId = 0;
      this.stepStartedAtMs = null;
      if (!this.isPlaying || !this.isConnected) {
        return;
      }
      if (this.activeStep >= this.maxStep()) {
        this.isPlaying = false;
        this.isCompleted = true;
        this.remainingStepMs = 0;
        this.render();
        return;
      }
      this.activeStep += 1;
      this.remainingStepMs = this.stepDurationMs();
      this.render();
      this.scheduleNextTick();
    }, this.remainingStepMs);
  }

  private clearTimer(): void {
    if (this.timerId) {
      window.clearTimeout(this.timerId);
      this.timerId = 0;
    }
  }

  private render(): void {
    const zh = this.locale === "zh";
    const playBtn = this.querySelector<HTMLButtonElement>('[data-action="play"]');
    if (playBtn) {
      playBtn.setAttribute("aria-pressed", String(this.isPlaying));
      playBtn.textContent = this.isPlaying ? (zh ? "⏸ 暂停" : "⏸ Pause") : zh ? "▶ 播放" : "▶ Play";
    }

    const readout = this.querySelector<HTMLElement>("[data-readout]");

    if (this.variant === "forward") {
      this.querySelectorAll<SVGGElement>("[data-fwd-node]").forEach((el) => {
        const idx = Number(el.dataset.fwdNode);
        el.classList.toggle("is-active", this.activeStep === idx);
        el.classList.toggle("is-dim", this.activeStep >= 0 && idx > this.activeStep);
      });
      this.querySelectorAll<SVGElement>("[data-fwd-wire]").forEach((el) => {
        const idx = Number(el.dataset.fwdWire);
        el.classList.toggle("is-wire-active", this.activeStep >= 0 && idx <= this.activeStep);
        el.classList.toggle("is-dim", this.activeStep >= 0 && idx > this.activeStep);
      });

      if (readout) {
        readout.innerHTML =
          this.activeStep >= 0
            ? FWD_READOUTS[this.locale][this.activeStep]
            : zh
              ? "点击 <strong>▶ 播放</strong>，演示数据与隐向量如何经过上游组件、GPT 骨干网络与下游组件抵达损失函数。"
              : "Click <strong>▶ Play</strong> to trace forward propagation from data through upstream, kernel, downstream, and loss.";
      }
      return;
    }

    // Backward Pass Simulator
    this.querySelectorAll<SVGGElement>("[data-bwd-row]").forEach((rowEl) => {
      const rowIdx = Number(rowEl.dataset.bwdRow);
      const fwdGroup = rowEl.querySelector<SVGGElement>('[data-bwd-part="fwd"]');
      const lossGroup = rowEl.querySelector<SVGGElement>('[data-bwd-part="loss"]');
      const downGroup = rowEl.querySelector<SVGGElement>('[data-bwd-part="down"]');
      const coreGroup = rowEl.querySelector<SVGGElement>('[data-bwd-part="core"]');
      const upGroup = rowEl.querySelector<SVGGElement>('[data-bwd-part="up"]');
      const downStatusEl = rowEl.querySelector<SVGTextElement>("[data-down-status]");
      const upStatusEl = rowEl.querySelector<SVGTextElement>("[data-up-status]");

      const step = this.activeStep;

      if (downStatusEl && rowIdx === 0) {
        downStatusEl.textContent = step >= 2 ? (zh ? "✓ 已更新 · 梯度在此终止" : "✓ Updated · Stops here") : "";
      }
      if (upStatusEl && rowIdx === 1) {
        upStatusEl.textContent = step >= 4 ? (zh ? "✓ 已更新上游参数" : "✓ Upstream updated") : "";
      }

      if (step < 0) {
        for (const g of [fwdGroup, lossGroup, downGroup, coreGroup, upGroup]) {
          g?.classList.remove("is-dim", "is-active", "is-hot-coral");
        }
        rowEl.querySelectorAll<SVGLineElement>("[data-grad-wire]").forEach((w) => {
          w.classList.remove("is-wire-grad");
        });
        return;
      }

      fwdGroup?.classList.toggle("is-active", step === 0);
      fwdGroup?.classList.toggle("is-dim", step > 0);

      lossGroup?.classList.toggle("is-active", step === 1);
      lossGroup?.classList.toggle("is-dim", step < 1);

      downGroup?.classList.toggle("is-active", step === 2);
      downGroup?.classList.toggle("is-dim", step < 2);

      if (rowIdx === 0) {
        coreGroup?.classList.toggle("is-dim", step >= 1);
        coreGroup?.classList.remove("is-active");
        upGroup?.classList.toggle("is-dim", step >= 1);
        upGroup?.classList.remove("is-active");
      } else {
        coreGroup?.classList.toggle("is-active", step === 3);
        coreGroup?.classList.toggle("is-dim", step < 3);
        upGroup?.classList.toggle("is-active", step === 4);
        upGroup?.classList.toggle("is-dim", step < 4);
      }

      rowEl.querySelectorAll<SVGLineElement>("[data-grad-wire]").forEach((w) => {
        const wType = w.dataset.gradWire;
        const active =
          (wType === "loss" && step >= 1) ||
          (wType === "down" && step >= 2) ||
          (wType === "core" && rowIdx === 1 && step >= 3) ||
          (wType === "up" && rowIdx === 1 && step >= 4);
        w.classList.toggle("is-wire-grad", active);
      });
    });

    if (readout) {
      readout.innerHTML =
        this.activeStep >= 0
          ? BWD_READOUTS[this.locale][this.activeStep]
          : zh
            ? "点击 <strong>▶ 播放</strong>，对比训练下游组件与训练上游组件时梯度的不同传播终点。"
            : "Click <strong>▶ Play</strong> to watch how gradients stop at downstream modules versus crossing the kernel to reach upstream modules.";
    }
  }
}

if (!customElements.get("aios-training-sim")) {
  customElements.define("aios-training-sim", AiOsTrainingSimElement);
}
