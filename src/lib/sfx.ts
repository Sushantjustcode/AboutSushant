/**
 * Centralized Acoustic Wooden Desk Sound Manager (Pure Web Audio API).
 * Features:
 * - Always ON after first genuine user interaction (zero popups or autoplay errors)
 * - Master soft compressor + warm low-pass filter to prevent overlaps from clipping or sounding harsh
 * - Pre-generated filtered noise buffer for zero-allocation acoustic wood/paper transients
 * - Per-sound cooldowns & touch-click deduplication for mobile reliability
 * - Subtle organic pitch (±3.5%) and amplitude (±7%) variation to eliminate repetition fatigue
 */
class AcousticSoundManager {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private warmthFilter: BiquadFilterNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private volume = 0.72;
  private unlocked = false;
  private lastPlayed: Record<string, number> = {};

  constructor() {
    if (typeof window !== "undefined") {
      this.bindUnlockListeners();
      this.bindVisibilityHandler();
    }
  }

  private bindUnlockListeners() {
    const events: (keyof WindowEventMap)[] = [
      "pointerdown",
      "touchstart",
      "keydown",
      "click",
    ];

    const onGesture = () => {
      this.unlock();
      if (this.unlocked) {
        events.forEach((evt) => {
          window.removeEventListener(evt, onGesture, { capture: true } as EventListenerOptions);
          document.removeEventListener(evt, onGesture, { capture: true } as EventListenerOptions);
        });
      }
    };

    events.forEach((evt) => {
      window.addEventListener(evt, onGesture, { capture: true, passive: true });
      document.addEventListener(evt, onGesture, { capture: true, passive: true });
    });
  }

  private bindVisibilityHandler() {
    if (typeof document === "undefined") return;
    document.addEventListener("visibilitychange", () => {
      try {
        if (!this.ctx || this.ctx.state === "closed") return;
        if (document.hidden) {
          if (this.ctx.state === "running") {
            this.ctx.suspend().catch(() => {});
          }
        } else if (this.unlocked && this.ctx.state === "suspended") {
          this.ctx.resume().catch(() => {});
        }
      } catch {}
    });
  }

  private ensureGraph(): AudioContext | null {
    if (typeof window === "undefined") return null;

    if (!this.ctx || this.ctx.state === "closed") {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;

      try {
        this.ctx = new AudioCtx();
        this.compressor = this.ctx.createDynamicsCompressor();
        this.compressor.threshold.setValueAtTime(-16, this.ctx.currentTime);
        this.compressor.knee.setValueAtTime(18, this.ctx.currentTime);
        this.compressor.ratio.setValueAtTime(4, this.ctx.currentTime);
        this.compressor.attack.setValueAtTime(0.003, this.ctx.currentTime);
        this.compressor.release.setValueAtTime(0.12, this.ctx.currentTime);

        this.warmthFilter = this.ctx.createBiquadFilter();
        this.warmthFilter.type = "lowpass";
        this.warmthFilter.frequency.setValueAtTime(2400, this.ctx.currentTime);
        this.warmthFilter.Q.setValueAtTime(0.65, this.ctx.currentTime);

        this.masterGain = this.ctx.createGain();
        this.applyMasterGain();

        this.compressor.connect(this.warmthFilter);
        this.warmthFilter.connect(this.masterGain);
        this.masterGain.connect(this.ctx.destination);

        this.noiseBuffer = this.createNoiseBuffer(this.ctx);
      } catch {
        return null;
      }
    }

    return this.ctx;
  }

  private createNoiseBuffer(ctx: AudioContext): AudioBuffer {
    const length = Math.floor(ctx.sampleRate * 0.5);
    const buf = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buf.getChannelData(0);
    // Warm pink-ish noise profile (3-pole rolling average) so transients sound organic, never static-hissy
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.95 * b2 + white * 0.048;
      data[i] = Math.max(-1, Math.min(1, (b0 + b1 + b2 + white * 0.14) * 1.4));
    }
    return buf;
  }

  private applyMasterGain() {
    if (!this.ctx || !this.masterGain) return;
    this.masterGain.gain.setTargetAtTime(this.volume * 0.65, this.ctx.currentTime, 0.015);
  }

  public unlock() {
    if (typeof window === "undefined") return;
    const ctx = this.ensureGraph();
    if (!ctx) return;

    try {
      if (ctx.state === "suspended") {
        ctx.resume().catch(() => {});
      }
      if (!this.unlocked) {
        const silent = ctx.createBufferSource();
        silent.buffer = ctx.createBuffer(1, 1, 22050);
        silent.connect(ctx.destination);
        silent.start(0);
        this.unlocked = true;
      }
    } catch {}
  }

  private canPlay(key: string, minCooldownMs: number): AudioContext | null {
    if (!this.unlocked) this.unlock();

    const ctx = this.ensureGraph();
    if (!ctx || ctx.state === "closed") return null;
    if (ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }

    const nowMs = typeof performance !== "undefined" ? performance.now() : Date.now();
    const prev = this.lastPlayed[key] || 0;
    if (nowMs - prev < minCooldownMs) return null;
    this.lastPlayed[key] = nowMs;

    return ctx;
  }

  private vary(base: number, pct: number): number {
    return base * (1 + (Math.random() * 2 - 1) * pct);
  }

  /** Helper: Synthesizes an acoustic wooden modal knock (fundamental body + hollow harmonic + filtered strike transient) */
  private playWoodTap(
    ctx: AudioContext,
    startTime: number,
    options: {
      freq: number;
      harmonicRatio?: number;
      decay: number;
      gain: number;
      strikeFreq?: number;
      strikeLevel?: number;
    }
  ) {
    if (!this.compressor) return;

    const f1 = this.vary(options.freq, 0.035);
    const f2 = f1 * (options.harmonicRatio ?? 2.18);
    const gScale = this.vary(options.gain, 0.07);
    const dur = options.decay;

    // 1. Primary wood body resonance
    const osc1 = ctx.createOscillator();
    const g1 = ctx.createGain();
    osc1.type = "sine";
    osc1.frequency.setValueAtTime(f1 * 1.08, startTime);
    osc1.frequency.exponentialRampToValueAtTime(f1, startTime + Math.min(0.015, dur * 0.4));

    g1.gain.setValueAtTime(0.0001, startTime);
    g1.gain.linearRampToValueAtTime(gScale, startTime + 0.0025);
    g1.gain.exponentialRampToValueAtTime(0.0001, startTime + dur);

    osc1.connect(g1);
    g1.connect(this.compressor);
    osc1.start(startTime);
    osc1.stop(startTime + dur + 0.01);

    // 2. Subtle hollow overtone resonance (gives real timber cavity depth)
    const osc2 = ctx.createOscillator();
    const g2 = ctx.createGain();
    osc2.type = "triangle";
    osc2.frequency.setValueAtTime(f2, startTime);

    g2.gain.setValueAtTime(0.0001, startTime);
    g2.gain.linearRampToValueAtTime(gScale * 0.22, startTime + 0.002);
    g2.gain.exponentialRampToValueAtTime(0.0001, startTime + dur * 0.55);

    osc2.connect(g2);
    g2.connect(this.compressor);
    osc2.start(startTime);
    osc2.stop(startTime + dur * 0.6 + 0.01);

    // 3. Dry tactile contact transient (soft filtered wood impact noise, ~6ms)
    if (this.noiseBuffer && (options.strikeLevel ?? 0.22) > 0) {
      const noise = ctx.createBufferSource();
      noise.buffer = this.noiseBuffer;

      const bp = ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.setValueAtTime(this.vary(options.strikeFreq ?? 820, 0.08), startTime);
      bp.Q.setValueAtTime(2.2, startTime);

      const ng = ctx.createGain();
      const sLvl = gScale * (options.strikeLevel ?? 0.22);
      ng.gain.setValueAtTime(0.0001, startTime);
      ng.gain.linearRampToValueAtTime(sLvl, startTime + 0.0015);
      ng.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.012);

      noise.connect(bp);
      bp.connect(ng);
      ng.connect(this.compressor);
      noise.start(startTime);
      noise.stop(startTime + 0.016);
    }
  }

  /** Helper: Soft brush/paper/drawer wood friction texture */
  private playFrictionBrush(
    ctx: AudioContext,
    startTime: number,
    options: { freqStart: number; freqEnd: number; duration: number; gain: number; q?: number }
  ) {
    if (!this.compressor || !this.noiseBuffer) return;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.Q.setValueAtTime(options.q ?? 1.8, startTime);
    filter.frequency.setValueAtTime(options.freqStart, startTime);
    filter.frequency.exponentialRampToValueAtTime(options.freqEnd, startTime + options.duration);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, startTime);
    g.gain.linearRampToValueAtTime(this.vary(options.gain, 0.06), startTime + options.duration * 0.35);
    g.gain.exponentialRampToValueAtTime(0.0001, startTime + options.duration);

    src.connect(filter);
    filter.connect(g);
    g.connect(this.compressor);
    src.start(startTime, Math.random() * 0.2);
    src.stop(startTime + options.duration + 0.02);
  }

  // ──────────────────────────────────────────────────────────────
  // COHESIVE WOODEN SOUND LIBRARY
  // ──────────────────────────────────────────────────────────────

  /** 1. Signature soft wooden click (primary = slightly deeper walnut; secondary = lighter beech tap) */
  public click(kind: "primary" | "secondary" = "secondary") {
    const ctx = this.canPlay("click", 45);
    if (!ctx) return;
    const now = ctx.currentTime;

    if (kind === "primary") {
      this.playWoodTap(ctx, now, {
        freq: 255,
        harmonicRatio: 2.08,
        decay: 0.055,
        gain: 0.42,
        strikeFreq: 680,
        strikeLevel: 0.25,
      });
    } else {
      this.playWoodTap(ctx, now, {
        freq: 335,
        harmonicRatio: 2.18,
        decay: 0.042,
        gain: 0.34,
        strikeFreq: 860,
        strikeLevel: 0.22,
      });
    }
  }

  /** 2. Crisp minimal wooden tick for navbar & section switching */
  public navTap() {
    const ctx = this.canPlay("navTap", 50);
    if (!ctx) return;
    this.playWoodTap(ctx, ctx.currentTime, {
      freq: 390,
      harmonicRatio: 2.25,
      decay: 0.036,
      gain: 0.28,
      strikeFreq: 960,
      strikeLevel: 0.18,
    });
  }

  /** 3. Delicate wooden tab / cartridge notch */
  public tab() {
    const ctx = this.canPlay("tab", 45);
    if (!ctx) return;
    this.playWoodTap(ctx, ctx.currentTime, {
      freq: 430,
      harmonicRatio: 2.15,
      decay: 0.034,
      gain: 0.3,
      strikeFreq: 1020,
      strikeLevel: 0.2,
    });
  }

  /** 4. Ultra-subtle soft wood friction on hover (only for intentional tactile items) */
  public hover() {
    const ctx = this.canPlay("hover", 130);
    if (!ctx) return;
    this.playFrictionBrush(ctx, ctx.currentTime, {
      freqStart: 550,
      freqEnd: 720,
      duration: 0.032,
      gain: 0.06,
      q: 2.0,
    });
  }

  /** 5. Menu open / close mechanism (gentle wooden latch movement) */
  public menu(open: boolean) {
    const ctx = this.canPlay("menu", 70);
    if (!ctx) return;
    const now = ctx.currentTime;
    if (open) {
      this.playWoodTap(ctx, now, { freq: 270, decay: 0.04, gain: 0.26, strikeFreq: 700, strikeLevel: 0.18 });
      this.playWoodTap(ctx, now + 0.042, { freq: 350, decay: 0.048, gain: 0.28, strikeFreq: 880, strikeLevel: 0.16 });
    } else {
      this.playWoodTap(ctx, now, { freq: 330, decay: 0.038, gain: 0.24, strikeFreq: 800, strikeLevel: 0.16 });
      this.playWoodTap(ctx, now + 0.038, { freq: 245, decay: 0.046, gain: 0.25, strikeFreq: 620, strikeLevel: 0.16 });
    }
  }

  /** 6. Mechanical wooden switch toggle (distinct ON vs softer OFF) */
  public toggle(on = true) {
    const ctx = this.canPlay("toggle", 45);
    if (!ctx) return;
    const now = ctx.currentTime;
    if (on) {
      this.playWoodTap(ctx, now, { freq: 380, harmonicRatio: 2.05, decay: 0.048, gain: 0.36, strikeFreq: 920, strikeLevel: 0.26 });
    } else {
      this.playWoodTap(ctx, now, { freq: 280, harmonicRatio: 2.0, decay: 0.045, gain: 0.31, strikeFreq: 680, strikeLevel: 0.2 });
    }
  }

  /** Alias for Puzzle cell switches */
  public flip(on = true) {
    this.toggle(on);
  }

  /** 7. Wooden drawer slide + soft stop knock for Skills cabinet */
  public drawer(open = true) {
    const ctx = this.canPlay("drawer", 85);
    if (!ctx) return;
    const now = ctx.currentTime;
    if (open) {
      this.playFrictionBrush(ctx, now, { freqStart: 320, freqEnd: 580, duration: 0.095, gain: 0.14, q: 1.9 });
      this.playWoodTap(ctx, now + 0.065, { freq: 245, decay: 0.055, gain: 0.26, strikeFreq: 640, strikeLevel: 0.15 });
    } else {
      this.playFrictionBrush(ctx, now, { freqStart: 540, freqEnd: 280, duration: 0.09, gain: 0.12, q: 1.9 });
      this.playWoodTap(ctx, now + 0.065, { freq: 195, decay: 0.05, gain: 0.24, strikeFreq: 520, strikeLevel: 0.14 });
    }
  }

  /** 8. Soft paper rustle + faint desk settle for page transitions & letters */
  public paper() {
    const ctx = this.canPlay("paper", 90);
    if (!ctx) return;
    const now = ctx.currentTime;
    this.playFrictionBrush(ctx, now, { freqStart: 780, freqEnd: 1350, duration: 0.095, gain: 0.13, q: 1.3 });
    this.playWoodTap(ctx, now + 0.035, { freq: 215, decay: 0.04, gain: 0.16, strikeFreq: 600, strikeLevel: 0.1 });
  }

  /** 9. Gentle wooden hinge / studio door sound */
  public door() {
    const ctx = this.canPlay("door", 150);
    if (!ctx) return;
    const now = ctx.currentTime;
    this.playWoodTap(ctx, now, { freq: 220, decay: 0.045, gain: 0.24, strikeFreq: 620, strikeLevel: 0.18 });
    this.playFrictionBrush(ctx, now + 0.02, { freqStart: 240, freqEnd: 360, duration: 0.16, gain: 0.1, q: 3.2 });
  }

  /** 10. Warm thumb-piano wood double-tap for interactive Hero avatar wink/hover */
  public wink() {
    const ctx = this.canPlay("wink", 680);
    if (!ctx) return;
    const now = ctx.currentTime;
    this.playWoodTap(ctx, now, { freq: 360, harmonicRatio: 2.0, decay: 0.075, gain: 0.25, strikeFreq: 780, strikeLevel: 0.12 });
    this.playWoodTap(ctx, now + 0.06, { freq: 480, harmonicRatio: 2.0, decay: 0.09, gain: 0.24, strikeFreq: 860, strikeLevel: 0.1 });
  }

  /** 11. Warm muted resume / reward wood harmonic (soft acoustic fifth) */
  public coin() {
    const ctx = this.canPlay("coin", 120);
    if (!ctx) return;
    const now = ctx.currentTime;
    this.playWoodTap(ctx, now, { freq: 392, harmonicRatio: 2.0, decay: 0.095, gain: 0.3, strikeFreq: 800, strikeLevel: 0.14 });
    this.playWoodTap(ctx, now + 0.065, { freq: 523.25, harmonicRatio: 2.0, decay: 0.13, gain: 0.28, strikeFreq: 900, strikeLevel: 0.12 });
  }

  /** 12. Warm rosewood marimba triad on completion / milestone */
  public win() {
    const ctx = this.canPlay("win", 180);
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [329.63, 415.3, 493.88]; // Warm E-major wood triad
    notes.forEach((f, idx) => {
      this.playWoodTap(ctx, now + idx * 0.065, {
        freq: f,
        harmonicRatio: 2.0,
        decay: 0.18,
        gain: 0.28,
        strikeFreq: 740,
        strikeLevel: 0.12,
      });
    });
  }

  /** 13. Muted dull wooden knock for mistakes / form errors */
  public bad() {
    const ctx = this.canPlay("bad", 120);
    if (!ctx) return;
    const now = ctx.currentTime;
    this.playWoodTap(ctx, now, { freq: 185, harmonicRatio: 1.65, decay: 0.075, gain: 0.32, strikeFreq: 480, strikeLevel: 0.2 });
    this.playWoodTap(ctx, now + 0.07, { freq: 145, harmonicRatio: 1.6, decay: 0.085, gain: 0.28, strikeFreq: 420, strikeLevel: 0.18 });
  }

  /** Brutal visceral human "UUGH!" vocal grunt + flesh/rib spear impact */
  public humanUgh() {
    const ctx = this.canPlay("humanUgh", 180);
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;

    // 1. Heavy spear-into-torso blunt flesh/rib thump (0 - 110ms)
    const thumpOsc = ctx.createOscillator();
    const thumpGain = ctx.createGain();
    thumpOsc.type = "sine";
    thumpOsc.frequency.setValueAtTime(118, now);
    thumpOsc.frequency.exponentialRampToValueAtTime(34, now + 0.095);
    thumpGain.gain.setValueAtTime(0.001, now);
    thumpGain.gain.linearRampToValueAtTime(0.95, now + 0.005);
    thumpGain.gain.exponentialRampToValueAtTime(0.001, now + 0.115);
    thumpOsc.connect(thumpGain);
    thumpGain.connect(this.masterGain);
    thumpOsc.start(now);
    thumpOsc.stop(now + 0.125);

    if (this.noiseBuffer) {
      const impSrc = ctx.createBufferSource();
      impSrc.buffer = this.noiseBuffer;
      const impBp = ctx.createBiquadFilter();
      impBp.type = "bandpass";
      impBp.frequency.setValueAtTime(340, now);
      impBp.Q.setValueAtTime(1.5, now);
      const impG = ctx.createGain();
      impG.gain.setValueAtTime(0.001, now);
      impG.gain.linearRampToValueAtTime(0.75, now + 0.003);
      impG.gain.exponentialRampToValueAtTime(0.001, now + 0.065);
      impSrc.connect(impBp);
      impBp.connect(impG);
      impG.connect(this.masterGain);
      impSrc.start(now);
      impSrc.stop(now + 0.075);
    }

    // 2. Glottal vocal cord source ("UUGH!" pitch drop with strained throat grit)
    const vocalBus = ctx.createGain();
    vocalBus.gain.setValueAtTime(0.001, now + 0.012);
    vocalBus.gain.linearRampToValueAtTime(0.85, now + 0.042);
    vocalBus.gain.setValueAtTime(0.82, now + 0.14);
    vocalBus.gain.exponentialRampToValueAtTime(0.001, now + 0.46);

    const oscA = ctx.createOscillator();
    const oscB = ctx.createOscillator();
    oscA.type = "sawtooth";
    oscB.type = "sawtooth";

    const fStart = this.vary(138, 0.04);
    const fEnd = this.vary(68, 0.04);
    oscA.frequency.setValueAtTime(fStart, now + 0.012);
    oscA.frequency.exponentialRampToValueAtTime(fEnd, now + 0.42);
    oscB.frequency.setValueAtTime(fStart * 1.018, now + 0.012);
    oscB.frequency.exponentialRampToValueAtTime(fEnd * 0.985, now + 0.42);

    // Guttural vocal-cord strain vibrato
    const gritLfo = ctx.createOscillator();
    const gritDepth = ctx.createGain();
    gritLfo.frequency.setValueAtTime(26, now);
    gritDepth.gain.setValueAtTime(4.5, now);
    gritLfo.connect(gritDepth);
    gritDepth.connect(oscA.frequency);
    gritLfo.start(now + 0.012);
    gritLfo.stop(now + 0.47);

    // Parallel human vowel-tract formants (dark choked "UH / UGH" vowel)
    const f1 = ctx.createBiquadFilter();
    f1.type = "bandpass";
    f1.frequency.setValueAtTime(540, now + 0.012);
    f1.frequency.exponentialRampToValueAtTime(360, now + 0.42);
    f1.Q.setValueAtTime(4.2, now);

    const f2 = ctx.createBiquadFilter();
    f2.type = "bandpass";
    f2.frequency.setValueAtTime(1080, now + 0.012);
    f2.frequency.exponentialRampToValueAtTime(760, now + 0.42);
    f2.Q.setValueAtTime(5.2, now);

    const f1Gain = ctx.createGain();
    const f2Gain = ctx.createGain();
    f1Gain.gain.setValueAtTime(0.85, now);
    f2Gain.gain.setValueAtTime(0.45, now);

    // Chest sub-resonance
    const chestLp = ctx.createBiquadFilter();
    chestLp.type = "lowpass";
    chestLp.frequency.setValueAtTime(260, now);
    const chestGain = ctx.createGain();
    chestGain.gain.setValueAtTime(0.55, now);

    oscA.connect(vocalBus);
    oscB.connect(vocalBus);

    vocalBus.connect(f1);
    f1.connect(f1Gain);
    f1Gain.connect(this.masterGain);

    vocalBus.connect(f2);
    f2.connect(f2Gain);
    f2Gain.connect(this.masterGain);

    vocalBus.connect(chestLp);
    chestLp.connect(chestGain);
    chestGain.connect(this.masterGain);

    oscA.start(now + 0.012);
    oscB.start(now + 0.012);
    oscA.stop(now + 0.48);
    oscB.stop(now + 0.48);

    // 3. Wind-knocked-out diaphragm gasp/wheeze
    if (this.noiseBuffer) {
      const gasp = ctx.createBufferSource();
      gasp.buffer = this.noiseBuffer;
      const gaspBp = ctx.createBiquadFilter();
      gaspBp.type = "bandpass";
      gaspBp.frequency.setValueAtTime(520, now + 0.02);
      gaspBp.frequency.exponentialRampToValueAtTime(310, now + 0.46);
      gaspBp.Q.setValueAtTime(2.0, now);

      const gaspG = ctx.createGain();
      gaspG.gain.setValueAtTime(0.001, now + 0.02);
      gaspG.gain.linearRampToValueAtTime(0.48, now + 0.055);
      gaspG.gain.exponentialRampToValueAtTime(0.001, now + 0.48);

      gasp.connect(gaspBp);
      gaspBp.connect(gaspG);
      gaspG.connect(this.masterGain);
      gasp.start(now + 0.02);
      gasp.stop(now + 0.49);
    }
  }

  /** 14. Leather / wood hollow ball kick */
  public kick() {
    const ctx = this.canPlay("kick", 45);
    if (!ctx) return;
    const now = ctx.currentTime;
    this.playWoodTap(ctx, now, { freq: 122, harmonicRatio: 1.75, decay: 0.095, gain: 0.45, strikeFreq: 460, strikeLevel: 0.28 });
  }

  /** 15. Soft turf / desk cushion thud */
  public thud() {
    const ctx = this.canPlay("thud", 55);
    if (!ctx) return;
    this.playWoodTap(ctx, ctx.currentTime, {
      freq: 86,
      harmonicRatio: 1.7,
      decay: 0.09,
      gain: 0.36,
      strikeFreq: 340,
      strikeLevel: 0.18,
    });
  }

  /** 16. Game-specific acoustic sounds (Apple of Destiny / Tower Stack) */
  public whoosh() {
    const ctx = this.canPlay("whoosh", 80);
    if (!ctx) return;
    this.playFrictionBrush(ctx, ctx.currentTime, {
      freqStart: 420,
      freqEnd: 190,
      duration: 0.14,
      gain: 0.22,
      q: 1.6,
    });
  }

  public appleHit() {
    const ctx = this.canPlay("appleHit", 80);
    if (!ctx) return;
    const now = ctx.currentTime;
    this.playWoodTap(ctx, now, { freq: 440, harmonicRatio: 2.0, decay: 0.08, gain: 0.34, strikeFreq: 1100, strikeLevel: 0.26 });
    this.playWoodTap(ctx, now + 0.045, { freq: 587.33, harmonicRatio: 2.0, decay: 0.14, gain: 0.28, strikeFreq: 960, strikeLevel: 0.14 });
  }

  public pop() {
    const ctx = this.canPlay("pop", 50);
    if (!ctx) return;
    this.playWoodTap(ctx, ctx.currentTime, {
      freq: 360,
      harmonicRatio: 2.1,
      decay: 0.055,
      gain: 0.28,
      strikeFreq: 860,
      strikeLevel: 0.16,
    });
  }

  public claw() {
    const ctx = this.canPlay("claw", 60);
    if (!ctx) return;
    this.playWoodTap(ctx, ctx.currentTime, {
      freq: 230,
      harmonicRatio: 1.9,
      decay: 0.05,
      gain: 0.26,
      strikeFreq: 680,
      strikeLevel: 0.2,
    });
  }

  public jump() {
    this.tab();
  }

  public tone() {
    this.click("secondary");
  }
}

export const soundManager = new AcousticSoundManager();

/** Backwards-compatible & extended interaction sound API */
export const sfx = {
  click: (kind: "primary" | "secondary" = "secondary") => soundManager.click(kind),
  navTap: () => soundManager.navTap(),
  tab: () => soundManager.tab(),
  hover: () => soundManager.hover(),
  menu: (open: boolean) => soundManager.menu(open),
  toggle: (on = true) => soundManager.toggle(on),
  flip: (on = true) => soundManager.flip(on),
  drawer: (open = true) => soundManager.drawer(open),
  paper: () => soundManager.paper(),
  door: () => soundManager.door(),
  wink: () => soundManager.wink(),
  coin: () => soundManager.coin(),
  win: () => soundManager.win(),
  bad: () => soundManager.bad(),
  humanUgh: () => soundManager.humanUgh(),
  kick: () => soundManager.kick(),
  thud: () => soundManager.thud(),
  whoosh: () => soundManager.whoosh(),
  appleHit: () => soundManager.appleHit(),
  pop: () => soundManager.pop(),
  claw: () => soundManager.claw(),
  jump: () => soundManager.jump(),
  tone: () => soundManager.tone(),
};
