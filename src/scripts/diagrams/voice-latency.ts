import type { Locale } from "@/i18n/ui";

type Variant = "v1" | "final";

const V1_STAGES = [
  { start: 0, end: 4.0, x0: 64, x1: 198 },
  { start: 4.0, end: 6.2, x0: 198, x1: 350 },
  { start: 6.2, end: 12.7, x0: 350, x1: 578 },
  { start: 12.7, end: 16.2, x0: 578, x1: 768 },
  { start: 16.2, end: 19.2, x0: 768, x1: 882 },
] as const;

const V1_READOUTS: Record<Locale, readonly string[]> = {
  zh: [
    "<strong>步骤 1（0.0s – 4.0s）</strong>：用户按住说话。录音结束后才能把完整音频一次性发给 ASR。",
    "<strong>步骤 2（4.0s – 6.2s，等待 +2.2s）</strong>：ASR 必须处理整段录音并生成完整文本后，才转发给 LLM。",
    "<strong>步骤 3（6.2s – 12.7s，累计等待 8.7s）</strong>：LLM 生成整篇回复并攒齐全部句子，用户仍在沉默等待。",
    "<strong>步骤 4（12.7s – 16.2s，累计等待 12.2s）</strong>：TTS 把整段回复合成为一条完整音频文件。",
    "<strong>步骤 5（16.2s 开始播放）</strong>：从松开按钮到听见第一个音节，累计等待高达 <strong>12.2 秒</strong>。",
  ],
  en: [
    "<strong>Step 1 (0.0s – 4.0s)</strong>: Recording completes first before sending the entire clip to ASR.",
    "<strong>Step 2 (4.0s – 6.2s, wait +2.2s)</strong>: ASR transcribes the whole clip and waits for full text before calling LLM.",
    "<strong>Step 3 (6.2s – 12.7s, wait 8.7s)</strong>: LLM generates the complete reply while the user still hears nothing.",
    "<strong>Step 4 (12.7s – 16.2s, wait 12.2s)</strong>: TTS synthesizes the entire reply into one monolithic audio file.",
    "<strong>Step 5 (16.2s playback starts)</strong>: Total perceived silence from stop-recording to first audio is <strong>12.2 s</strong>.",
  ],
};

const FINAL_READOUTS: Record<Locale, readonly string[]> = {
  zh: [
    "<strong>步骤 1（边录边识别）</strong>：录音过程中音频块就已实时流向 ASR，不再等整段录完。",
    "<strong>步骤 2（流式写入文字缓存）</strong>：识别出的文字块实时写入文字缓存；停止说话后只需补齐最后一块即可拼出完整文本。",
    "<strong>步骤 3（LLM 流式首块）</strong>：模型生成首个文字块后立刻送入 TTS，不必等待整篇回复结束。",
    "<strong>步骤 4（TTS 流式合成）</strong>：TTS 拿到首句文字块随即流式输出语音块。",
    "<strong>步骤 5（约 3.2s 首响）</strong>：首块语音进入播放器即刻发声，等待延迟从 12.2 秒降至 <strong>3.2 秒</strong>。",
  ],
  en: [
    "<strong>Step 1 (Concurrent recording)</strong>: Audio blocks stream into ASR while the user is still speaking.",
    "<strong>Step 2 (Streaming text buffer)</strong>: Recognized text blocks populate the buffer in real time; stopping the mic only waits for the trailing chunk.",
    "<strong>Step 3 (LLM first chunks)</strong>: As soon as initial text blocks arrive, they flow straight to TTS without waiting for EOS.",
    "<strong>Step 4 (Chunked TTS)</strong>: TTS starts emitting audio blocks right from the opening text blocks.",
    "<strong>Step 5 (~3.2s first audio)</strong>: Playback starts on the first audio block, cutting silence from 12.2 s to <strong>3.2 s</strong>.",
  ],
};

class VoiceLatencySimElement extends HTMLElement {
  private variant: Variant = "v1";
  private locale: Locale = "zh";
  private activeStep = -1;
  private isPlaying = false;
  private hasStarted = false;
  private elapsedMs = 0;
  private progress = 0;
  private lastTickMs: number | null = null;
  private rafId = 0;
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

  private readonly tick = (nowMs: number) => {
    this.rafId = 0;
    if (!this.isPlaying || !this.isConnected) return;

    if (this.lastTickMs !== null) {
      this.elapsedMs += Math.min(80, Math.max(0, nowMs - this.lastTickMs));
    }
    this.lastTickMs = nowMs;

    const progress = Math.min(1, this.elapsedMs / this.durationMs());
    this.progress = progress;
    if (progress >= 1) {
      this.isPlaying = false;
      this.lastTickMs = null;
      this.activeStep = 4;
      this.applyAnimatedProgress(1);
      return;
    }

    this.applyAnimatedProgress(progress);
    this.rafId = window.requestAnimationFrame(this.tick);
  };

  connectedCallback(): void {
    this.cleanup();
    this.variant = this.dataset.variant === "final" ? "final" : "v1";
    this.locale = this.dataset.locale === "en" ? "en" : "zh";
    this.activeStep = -1;
    this.isPlaying = false;
    this.hasStarted = false;
    this.elapsedMs = 0;
    this.progress = 0;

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
    this.stopRaf();
    this.isPlaying = false;
    this.lastTickMs = null;
    this.removeEventListener("click", this.onClick);
    if (this.reducedMotionQuery) {
      this.reducedMotionQuery.removeEventListener("change", this.handleMotionChange);
      this.reducedMotionQuery = null;
    }
    document.removeEventListener("visibilitychange", this.handleVisibilityChange);
  }

  private durationMs(): number {
    return this.variant === "v1" ? 6400 : 6200;
  }

  private togglePlayPause(): void {
    if (this.isPlaying) {
      this.pausePlayback();
      return;
    }
    const fromStart = !this.hasStarted || this.progress >= 1;
    this.startPlayback(fromStart);
  }

  private replayPlayback(): void {
    this.startPlayback(true);
  }

  private startPlayback(fromStart: boolean): void {
    this.stopRaf();
    this.hasStarted = true;
    if (fromStart) {
      this.elapsedMs = 0;
      this.progress = 0;
      this.activeStep = 0;
    }
    if (this.reducedMotionQuery?.matches) {
      this.isPlaying = false;
      this.lastTickMs = null;
      this.elapsedMs = this.durationMs();
      this.progress = 1;
      this.activeStep = 4;
      this.applyAnimatedProgress(1);
      return;
    }
    this.isPlaying = true;
    this.lastTickMs = null;
    this.applyAnimatedProgress(this.progress);
    this.rafId = window.requestAnimationFrame(this.tick);
  }

  private pausePlayback(): void {
    this.isPlaying = false;
    this.lastTickMs = null;
    this.stopRaf();
    if (this.hasStarted) {
      this.applyAnimatedProgress(this.progress);
    } else {
      this.render();
    }
  }

  private stopRaf(): void {
    if (this.rafId) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = 0;
    }
  }

  private syncPlayButton(): void {
    const playBtn = this.querySelector<HTMLButtonElement>('[data-action="play"]');
    if (!playBtn) return;
    const zh = this.locale === "zh";
    playBtn.setAttribute("aria-pressed", String(this.isPlaying));
    playBtn.textContent = this.isPlaying ? (zh ? "⏸ 暂停" : "⏸ Pause") : zh ? "▶ 播放" : "▶ Play";
  }

  private applyAnimatedProgress(progress: number): void {
    if (this.variant === "v1") {
      const simTime = progress * 19.2;
      let stepIdx = 0;
      for (let i = 0; i < V1_STAGES.length; i += 1) {
        if (simTime >= V1_STAGES[i].start) stepIdx = i;
      }
      this.activeStep = stepIdx;
      const curStage = V1_STAGES[stepIdx];
      const stageFrac =
        curStage.end > curStage.start
          ? Math.min(1, Math.max(0, (simTime - curStage.start) / (curStage.end - curStage.start)))
          : 1;
      const playheadX = curStage.x0 + (curStage.x1 - curStage.x0) * stageFrac;
      const waitFillW = Math.min(570, Math.max(0, playheadX - 198));
      const waitSec = Math.min(12.2, Math.max(0, simTime - 4.0));

      this.render({ playheadX, playheadSec: simTime, waitFillW, waitSec });
      return;
    }

    const totalSec = 10.0;
    const targetWait = 3.2;
    const stopRecSec = 4.0;
    const firstAudioSec = stopRecSec + targetWait;
    const simTime = progress * totalSec;

    let playheadX = 98;
    if (simTime <= stopRecSec) {
      playheadX = 98 + (206 * simTime) / stopRecSec;
    } else if (simTime <= firstAudioSec) {
      playheadX = 304 + (302 * (simTime - stopRecSec)) / targetWait;
    } else {
      playheadX = 606 + (196 * (simTime - firstAudioSec)) / (totalSec - firstAudioSec);
    }

    let stepIdx = 0;
    if (playheadX >= 630) stepIdx = 4;
    else if (playheadX >= 568) stepIdx = 3;
    else if (playheadX >= 396) stepIdx = 2;
    else if (playheadX >= 200) stepIdx = 1;
    this.activeStep = stepIdx;

    const waitFillW = Math.min(302, Math.max(0, playheadX - 304));
    const waitSec = Math.min(targetWait, Math.max(0, simTime - stopRecSec));
    this.render({ playheadX, playheadSec: simTime, waitFillW, waitSec });
  }

  private render(anim?: { playheadX: number; playheadSec: number; waitFillW: number; waitSec: number }): void {
    const zh = this.locale === "zh";
    this.syncPlayButton();

    const badge = this.querySelector<HTMLElement>("[data-latency-badge]");
    const readout = this.querySelector<HTMLElement>("[data-readout]");
    const playhead = this.querySelector<SVGGElement>("[data-playhead]");
    const playheadLine = playhead?.querySelector<SVGLineElement>("line");
    const playheadRect = playhead?.querySelector<SVGRectElement>("rect");
    const playheadText = this.querySelector<SVGTextElement>("[data-playhead-label]");
    const waitFill = this.querySelector<SVGRectElement>("[data-wait-fill]");

    if (this.variant === "v1") {
      const waitSec = anim ? anim.waitSec : 12.2;
      if (badge) {
        badge.textContent = zh ? `等待延迟：${waitSec.toFixed(1)} s` : `Perceived Wait: ${waitSec.toFixed(1)} s`;
      }

      if (waitFill) {
        const w = anim ? anim.waitFillW : 570;
        waitFill.setAttribute("width", Math.min(570, w).toFixed(1));
      }

      if (playhead && playheadLine && playheadRect && playheadText) {
        if (anim || this.activeStep >= 0) {
          const x = anim ? anim.playheadX : V1_STAGES[this.activeStep].x1;
          const sec = anim ? anim.playheadSec : V1_STAGES[this.activeStep].end;
          playhead.setAttribute("opacity", "1");
          playheadLine.setAttribute("x1", x.toFixed(1));
          playheadLine.setAttribute("x2", x.toFixed(1));
          playheadRect.setAttribute("x", Math.min(866, Math.max(20, x - 22)).toFixed(1));
          playheadText.setAttribute("x", Math.min(888, Math.max(42, x)).toFixed(1));
          playheadText.textContent = `${sec.toFixed(1)}s`;
        } else {
          playhead.setAttribute("opacity", "0");
        }
      }

      this.querySelectorAll<SVGGElement>("[data-stage]").forEach((el) => {
        const idx = Number(el.dataset.stage);
        el.classList.toggle("is-active", this.activeStep === idx);
        el.classList.toggle("is-dim", this.activeStep >= 0 && idx > this.activeStep);
      });

      this.querySelectorAll<SVGLineElement>("[data-wire]").forEach((el) => {
        const idx = Number(el.dataset.wire);
        el.classList.toggle("is-wire-active", this.activeStep >= 0 && idx < this.activeStep);
        el.classList.toggle("is-dim", this.activeStep >= 0 && idx >= this.activeStep);
      });

      this.querySelectorAll<SVGElement>("[data-wire-label]").forEach((el) => {
        const idx = Number(el.dataset.wireLabel);
        el.classList.toggle("is-dim", this.activeStep >= 0 && idx >= this.activeStep);
      });

      if (readout) {
        readout.innerHTML =
          this.activeStep >= 0
            ? V1_READOUTS[this.locale][this.activeStep]
            : zh
              ? "点击 <strong>▶ 播放</strong>，观察串行批处理如何在停止说话后累积 <strong>12.2 秒</strong>沉默延迟。"
              : "Click <strong>▶ Play</strong> to watch how serialized batch handoffs accumulate <strong>12.2 s</strong> of silence after speech ends.";
      }
      return;
    }

    // Final Streaming Variant
    const waitSec = anim ? anim.waitSec : 3.2;
    if (badge) {
      badge.textContent = zh ? `首块延迟：${waitSec.toFixed(1)} s` : `First Audio: ${waitSec.toFixed(1)} s`;
    }

    if (waitFill) {
      const w = anim ? anim.waitFillW : 302;
      waitFill.setAttribute("width", Math.max(0, w).toFixed(1));
    }

    const stepEndX = [304, 396, 526, 606, 802];
    const stepEndSec = [4.0, 4.9, 6.2, 7.2, 10.0];
    if (playhead && playheadLine && playheadRect && playheadText) {
      if (anim || this.activeStep >= 0) {
        const x = anim ? anim.playheadX : stepEndX[this.activeStep];
        const sec = anim ? anim.playheadSec : stepEndSec[this.activeStep];
        playhead.setAttribute("opacity", "1");
        playheadLine.setAttribute("x1", x.toFixed(1));
        playheadLine.setAttribute("x2", x.toFixed(1));
        playheadRect.setAttribute("x", Math.min(872, Math.max(20, x - 22)).toFixed(1));
        playheadText.setAttribute("x", Math.min(894, Math.max(42, x)).toFixed(1));
        playheadText.textContent = `${sec.toFixed(1)}s`;
      } else {
        playhead.setAttribute("opacity", "0");
      }
    }

    const started = Boolean(anim) || this.activeStep >= 0;
    const x = anim ? anim.playheadX : 802;
    const done = this.progress >= 1;

    this.querySelectorAll<SVGGElement>("[data-box]").forEach((el) => {
      if (!started) {
        el.classList.remove("is-active", "is-dim");
        return;
      }
      const xOn = Number(el.dataset.xOn);
      const xEnd = Number(el.dataset.xEnd);
      const reached = x >= xOn;
      const active = done ? xEnd >= 802 : x >= xOn && x <= xEnd;
      el.classList.toggle("is-active", active);
      el.classList.toggle("is-dim", !reached);
    });

    this.querySelectorAll<SVGGElement>("[data-chunk]").forEach((el) => {
      if (!started) {
        el.classList.remove("is-hot-green", "is-dim");
        return;
      }
      const reached = x >= Number(el.dataset.xOn);
      el.classList.toggle("is-hot-green", reached);
      el.classList.toggle("is-dim", !reached);
    });

    this.querySelectorAll<SVGLineElement>("[data-stream-wire]").forEach((el) => {
      if (!started) {
        el.classList.remove("is-wire-active", "is-dim");
        return;
      }
      const reached = x >= Number(el.dataset.xOn);
      el.classList.toggle("is-wire-active", reached);
      el.classList.toggle("is-dim", !reached);
    });

    this.querySelectorAll<SVGElement>("[data-aux]").forEach((el) => {
      el.classList.toggle("is-dim", started && x < Number(el.dataset.xOn));
    });

    if (readout) {
      readout.innerHTML =
        this.activeStep >= 0
          ? FINAL_READOUTS[this.locale][this.activeStep]
          : zh
            ? "点击 <strong>▶ 播放</strong>，观察分块流式传输如何把停麦后的等待延迟压缩至 <strong>3.2 秒</strong>左右。"
            : "Click <strong>▶ Play</strong> to watch chunked streaming pipeline ASR, LLM, and TTS down to <strong>~3.2 s</strong> wait.";
    }
  }
}

if (!customElements.get("voice-latency-sim")) {
  customElements.define("voice-latency-sim", VoiceLatencySimElement);
}
