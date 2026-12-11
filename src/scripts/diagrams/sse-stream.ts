import type { Locale } from "@/i18n/ui";

interface StepState {
  wire: string;
  worker: string;
  caller: string;
  readout: Record<Locale, string>;
}

const STEPS: readonly StepState[] = [
  {
    wire: "(channel & task init)",
    worker: "tokio::spawn(move event_source, tx)",
    caller: "UnboundedReceiverStream::new(rx) -> Stream",
    readout: {
      zh: "<strong>步骤 0（初始化与所有权移交）</strong>：<code>Current Worker</code> 创建无界通道 <code>(tx, rx)</code>，把 <code>event_source</code> 和发送端 <code>tx</code> 移交后台 <code>Spawned Task Worker</code>，并将接收端 <code>rx</code> 封装成异步流立即返回给 <code>Caller</code>。",
      en: "<strong>Step 0 (Spawn & Handover)</strong>: <code>Current Worker</code> allocates <code>(tx, rx)</code>, moves <code>event_source</code> and <code>tx</code> into a background task, and converts <code>rx</code> into a <code>Stream</code> for <code>Caller</code>.",
    },
  },
  {
    wire: "Event::Open",
    worker: "match ev { Event::Open => continue }",
    caller: "stream.next().await -> Poll::Pending",
    readout: {
      zh: "<strong>步骤 1（处理 Event::Open）</strong>：OpenAI 首帧发来连接建立事件 <code>OPEN</code>。后台任务匹配 <code>Event::Open => continue</code> 将其吞掉不入队，调用方继续挂起等待真实数据（这正是后文可用 <code>Filter</code> 过滤它的原因）。",
      en: "<strong>Step 1 (Event::Open)</strong>: The first SSE frame is <code>OPEN</code>. The worker hits <code>Event::Open =&gt; continue</code> without sending anything on <code>tx</code>, leaving <code>Caller</code> pending.",
    },
  },
  {
    wire: 'Event::Message("1st str data")',
    worker: "serde_json::from_str::<O>(data) -> tx.send(Ok(O))",
    caller: "stream.next().await -> Some(Ok(chunk_1))",
    readout: {
      zh: '<strong>步骤 2（首条数据分块）</strong>：第 1 个 JSON 分块 <code>"1st str data"</code> 经 <code>EventSource</code> 送达后台任务，反序列化为 <code>Ok(O)</code> 后通过 <code>tx.send</code> 推入通道，唤醒调用方消费 <code>Some(Ok)</code>。',
      en: '<strong>Step 2 (First Data Chunk)</strong>: <code>"1st str data"</code> is deserialized into <code>Ok(O)</code> and pushed via <code>tx.send</code>, resolving <code>Caller</code> with <code>Some(Ok(chunk_1))</code>.',
    },
  },
  {
    wire: 'Event::Message("2nd str data")',
    worker: "serde_json::from_str::<O>(data) -> tx.send(Ok(O))",
    caller: "stream.next().await -> Some(Ok(chunk_2))",
    readout: {
      zh: "<strong>步骤 3（持续流水线分块）</strong>：后台任务与调用方循环并发推进，后续分块按顺序跨过通道交付（若此时下游提前销毁 <code>rx</code>，<code>tx.send</code> 返回 Err 并触发后台任务 <code>break</code> 退出）。",
      en: "<strong>Step 3 (Pipelined Chunk 2)</strong>: The spawned task keeps forwarding parsed chunks concurrently into the caller's loop.",
    },
  },
  {
    wire: 'Event::Message("last str data")',
    worker: "serde_json::from_str::<O>(data) -> tx.send(Ok(O))",
    caller: "stream.next().await -> Some(Ok(chunk_n))",
    readout: {
      zh: "<strong>步骤 4（最后一条有效负载）</strong>：最后一个有效响应分块跨通道送达调用方，随后队列准备迎接结束信号。",
      en: "<strong>Step 4 (Final Content Chunk)</strong>: The last JSON payload crosses the channel to <code>Caller</code> just before the end-of-stream marker arrives.",
    },
  },
  {
    wire: 'Event::Message("[DONE]")',
    worker: "break; event_source.close(); // drop(tx)",
    caller: "stream.next().await -> None (EOF)",
    readout: {
      zh: '<strong>步骤 5（"[DONE]" 优雅收尾）</strong>：收到 <code>"[DONE]"</code> 后后台任务跳出循环并关闭 <code>event_source</code>；当 <code>tx</code> 随任务销毁时，<code>rx</code> 自动产出 <code>None</code>，调用方 <code>while let</code> 正常退出。',
      en: '<strong>Step 5 ("[DONE]" & Shutdown)</strong>: Matching <code>"[DONE]"</code> breaks the loop and closes <code>event_source</code>. Dropping <code>tx</code> makes <code>Caller</code> observe <code>None</code> and exit cleanly.',
    },
  },
];

class SseStreamSimElement extends HTMLElement {
  private locale: Locale = "zh";
  private activeStep = -1;
  private isPlaying = false;
  private timerId = 0;
  private reducedMotionQuery: MediaQueryList | null = null;

  private readonly handleMotionChange = () => {
    if (this.reducedMotionQuery?.matches && this.isPlaying) {
      this.stopPlayback(false);
    }
  };

  private readonly handleVisibilityChange = () => {
    if (document.visibilityState !== "visible" && this.isPlaying) {
      this.stopPlayback(false);
    }
  };

  private readonly onClick = (event: MouseEvent) => {
    const target = event.target as Element | null;
    if (!target) return;

    const btn = target.closest<HTMLButtonElement>("button");
    if (btn) {
      const action = btn.dataset.action;
      if (action === "play") {
        if (this.isPlaying) {
          this.stopPlayback(true);
        } else {
          this.startPlayback();
        }
        return;
      }
      if (action === "prev") {
        this.stopPlayback(false);
        this.activeStep = this.activeStep <= -1 ? 5 : this.activeStep - 1;
        this.render();
        return;
      }
      if (action === "next") {
        this.stopPlayback(false);
        this.activeStep = this.activeStep >= 5 ? -1 : this.activeStep + 1;
        this.render();
        return;
      }
      if (action === "reset") {
        this.stopPlayback(false);
        this.activeStep = -1;
        this.render();
        return;
      }
      if (btn.dataset.stepBtn !== undefined) {
        const parsed = Number(btn.dataset.stepBtn);
        if (Number.isInteger(parsed) && parsed >= -1 && parsed <= 5) {
          this.stopPlayback(false);
          this.activeStep = parsed;
          this.render();
        }
        return;
      }
    }

    const packet = target.closest<SVGGElement>("[data-packet-step]");
    if (packet) {
      const step = Number(packet.dataset.packetStep);
      if (Number.isInteger(step) && step >= 1 && step <= 5) {
        this.stopPlayback(false);
        this.activeStep = step;
        this.render();
      }
    }
  };

  private readonly onKeyDown = (event: KeyboardEvent) => {
    if (event.key !== "Enter" && event.key !== " ") return;
    const packet = (event.target as Element | null)?.closest<SVGGElement>("[data-packet-step]");
    if (!packet) return;
    event.preventDefault();
    const step = Number(packet.dataset.packetStep);
    if (Number.isInteger(step) && step >= 1 && step <= 5) {
      this.stopPlayback(false);
      this.activeStep = step;
      this.render();
    }
  };

  connectedCallback(): void {
    this.cleanup();
    this.locale = this.dataset.locale === "en" ? "en" : "zh";
    this.activeStep = -1;
    this.isPlaying = false;

    this.reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    this.reducedMotionQuery.addEventListener("change", this.handleMotionChange);
    document.addEventListener("visibilitychange", this.handleVisibilityChange);
    this.addEventListener("click", this.onClick);
    this.addEventListener("keydown", this.onKeyDown);

    this.render();
  }

  disconnectedCallback(): void {
    this.cleanup();
  }

  private cleanup(): void {
    this.stopPlayback(false);
    this.removeEventListener("click", this.onClick);
    this.removeEventListener("keydown", this.onKeyDown);
    if (this.reducedMotionQuery) {
      this.reducedMotionQuery.removeEventListener("change", this.handleMotionChange);
      this.reducedMotionQuery = null;
    }
    document.removeEventListener("visibilitychange", this.handleVisibilityChange);
  }

  private startPlayback(): void {
    if (this.reducedMotionQuery?.matches) {
      this.activeStep = this.activeStep >= 5 ? 0 : this.activeStep + 1;
      this.render();
      return;
    }
    this.isPlaying = true;
    this.activeStep = 0;
    this.render();

    this.timerId = window.setInterval(() => {
      if (!this.isPlaying || !this.isConnected) {
        this.stopPlayback(false);
        return;
      }
      if (this.activeStep >= 5) {
        this.stopPlayback(true);
        return;
      }
      this.activeStep += 1;
      this.render();
    }, 1250);
  }

  private stopPlayback(renderAfter: boolean): void {
    this.isPlaying = false;
    if (this.timerId) {
      window.clearInterval(this.timerId);
      this.timerId = 0;
    }
    if (renderAfter) this.render();
  }

  private render(): void {
    const zh = this.locale === "zh";
    const playBtn = this.querySelector<HTMLButtonElement>('[data-action="play"]');
    if (playBtn) {
      playBtn.setAttribute("aria-pressed", String(this.isPlaying));
      playBtn.textContent = this.isPlaying ? (zh ? "⏸ 暂停" : "⏸ Pause") : zh ? "▶ 自动步进" : "▶ Play";
    }

    this.querySelectorAll<HTMLButtonElement>("[data-step-btn]").forEach((btn) => {
      btn.setAttribute("aria-pressed", String(Number(btn.dataset.stepBtn) === this.activeStep));
    });

    this.querySelectorAll<SVGGElement>("[data-packet-step]").forEach((el) => {
      const step = Number(el.dataset.packetStep);
      el.classList.toggle("is-hot-amber", this.activeStep === step);
      el.classList.toggle("is-dim", this.activeStep >= 0 && step < this.activeStep && this.activeStep >= 1);
    });

    this.querySelectorAll<SVGGElement>("[data-sse-diag]").forEach((el) => {
      const diagStep = Number(el.dataset.sseDiag);
      el.classList.toggle("is-active", this.activeStep === diagStep);
      el.classList.toggle("is-dim", this.activeStep >= 0 && diagStep > this.activeStep);
      const pill = el.querySelector<SVGGElement>("[data-yield-pill]");
      if (pill) {
        pill.setAttribute("opacity", this.activeStep >= diagStep ? "1" : "0");
      }
    });

    const openNote = this.querySelector<SVGTextElement>("[data-sse-open-note]");
    if (openNote) openNote.setAttribute("opacity", this.activeStep === 1 ? "1" : "0");

    const closeLabel = this.querySelector<SVGTextElement>("[data-sse-close-label]");
    if (closeLabel) closeLabel.setAttribute("opacity", this.activeStep === 5 ? "1" : "0");

    const yieldNone = this.querySelector<SVGGElement>("[data-yield-none]");
    if (yieldNone) yieldNone.setAttribute("opacity", this.activeStep === 5 ? "1" : "0");

    this.querySelectorAll<SVGGElement>("[data-sse-node]").forEach((el) => {
      const node = el.dataset.sseNode;
      let active = false;
      if (
        this.activeStep === 0 &&
        (node === "eventsource" || node === "current" || node === "worker" || node === "caller")
      ) {
        active = true;
      } else if (
        this.activeStep >= 1 &&
        this.activeStep <= 4 &&
        (node === "worker" || (this.activeStep >= 2 && node === "caller"))
      ) {
        active = true;
      } else if (this.activeStep === 5 && (node === "worker" || node === "caller")) {
        active = true;
      }
      el.classList.toggle("is-active", active);
    });

    this.querySelectorAll<SVGElement>("[data-sse-wire]").forEach((el) => {
      const wire = el.dataset.sseWire;
      let active = false;
      if (this.activeStep === 0 && (wire === "handover" || wire === "rx")) active = true;
      if (this.activeStep >= 1 && wire === "client") active = true;
      el.classList.toggle("is-wire-active", active);
    });

    const wireEl = this.querySelector<HTMLElement>('[data-telem="wire"]');
    const workerEl = this.querySelector<HTMLElement>('[data-telem="worker"]');
    const callerEl = this.querySelector<HTMLElement>('[data-telem="caller"]');
    const readout = this.querySelector<HTMLElement>("[data-readout]");

    if (this.activeStep < 0) {
      if (wireEl) wireEl.textContent = zh ? "空闲 (可点击任意消息块)" : "Idle (click any packet)";
      if (workerEl) workerEl.textContent = "while let Some(ev) = event_source.next().await";
      if (callerEl) callerEl.textContent = "while let Some(chunk) = stream.next().await";
      if (readout) {
        readout.innerHTML = zh
          ? "点击 <strong>▶ 自动步进</strong>、上方步骤标签，或直接点击图中的 SSE 数据包（<code>OPEN</code> / <code>MESSAGE</code>），逐步追踪双线程转交过程。"
          : "Click <strong>▶ Play</strong>, a step button, or any SSE packet above (<code>OPEN</code> / <code>MESSAGE</code>) to trace how <code>tokio::spawn</code> bridges <code>EventSource</code> to <code>Stream</code>.";
      }
      return;
    }

    const s = STEPS[this.activeStep];
    if (wireEl) wireEl.textContent = s.wire;
    if (workerEl) workerEl.textContent = s.worker;
    if (callerEl) callerEl.textContent = s.caller;
    if (readout) readout.innerHTML = s.readout[this.locale];
  }
}

if (!customElements.get("sse-stream-sim")) {
  customElements.define("sse-stream-sim", SseStreamSimElement);
}
