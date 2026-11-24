import { Howl, Howler } from "howler";

// Seamless zero-popup audio unlock on first interaction (scroll, touch, tap, key, or pointer)
if (typeof window !== "undefined") {
  Howler.autoUnlock = true;
  Howler.volume(0.85);

  const unlockEvents: (keyof WindowEventMap)[] = [
    "touchstart",
    "touchend",
    "pointerdown",
    "mousedown",
    "keydown",
    "click",
    "scroll",
    "wheel",
  ];

  let unlocked = false;

  const unlockAudio = () => {
    if (unlocked) return;
    try {
      // Re-instantiate if context was closed or invalid
      if (Howler.ctx && Howler.ctx.state === "closed") {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (AudioCtx) {
          try {
            Howler.ctx = new AudioCtx();
          } catch { }
        }
      }

      // Resume suspended context safely without throwing
      if (Howler.ctx && Howler.ctx.state === "suspended") {
        Howler.ctx.resume().catch(() => {});
      }

      // Silent micro-buffer to satisfy WebKit / iOS / Chrome audio authorization
      if (Howler.ctx && Howler.ctx.state === "running") {
        try {
          const buf = Howler.ctx.createBuffer(1, 1, 22050);
          const src = Howler.ctx.createBufferSource();
          src.buffer = buf;
          src.connect(Howler.ctx.destination);
          src.start(0);
        } catch { }
      }

      unlocked = true;
    } catch { }

    // Remove unlock listeners once triggered
    unlockEvents.forEach((evt) => {
      window.removeEventListener(evt, unlockAudio, { capture: true } as EventListenerOptions);
      document.removeEventListener(evt, unlockAudio, { capture: true } as EventListenerOptions);
    });
  };

  // Attach passive capture listeners for instant response to very first user action
  unlockEvents.forEach((evt) => {
    window.addEventListener(evt, unlockAudio, { capture: true, passive: true });
    document.addEventListener(evt, unlockAudio, { capture: true, passive: true });
  });

  // Auto-suspend / resume WebAudio safely on visibility change without throwing on closed contexts
  if (typeof document !== "undefined") {
    document.addEventListener("visibilitychange", () => {
      try {
        if (!Howler.ctx || Howler.ctx.state === "closed") return;
        if (document.hidden) {
          if (Howler.ctx.state === "running") {
            Howler.ctx.suspend().catch(() => {});
          }
        } else {
          if (Howler.ctx.state === "suspended") {
            Howler.ctx.resume().catch(() => {});
          }
        }
      } catch { }
    });
  }
}

/**
 * Generates an in-memory 16-bit Mono PCM WAV base64 string.
 * This guarantees zero network dependencies, instant loading, and 100% reliable sound with Howler.
 */
function createWavUri(sampleRate: number, duration: number, sampleFn: (t: number) => number): string {
  const numSamples = Math.floor(sampleRate * duration);
  const buffer = new ArrayBuffer(44 + numSamples * 2);
  const view = new DataView(buffer);

  // Helper to write ASCII strings
  const writeString = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  /* RIFF identifier */
  writeString(0, "RIFF");
  /* file length */
  view.setUint32(4, 36 + numSamples * 2, true);
  /* RIFF type */
  writeString(8, "WAVE");
  /* format chunk identifier */
  writeString(12, "fmt ");
  /* format chunk length */
  view.setUint32(16, 16, true);
  /* sample format (raw PCM) */
  view.setUint16(20, 1, true);
  /* channel count (mono) */
  view.setUint16(22, 1, true);
  /* sample rate */
  view.setUint32(24, sampleRate, true);
  /* byte rate (sample rate * block align) */
  view.setUint32(28, sampleRate * 2, true);
  /* block align (channels * bytes per sample) */
  view.setUint16(32, 2, true);
  /* bits per sample */
  view.setUint16(34, 16, true);
  /* data chunk identifier */
  writeString(36, "data");
  /* data chunk length */
  view.setUint32(40, numSamples * 2, true);

  // Write samples
  for (let i = 0; i < numSamples; i++) {
    const t = i / sampleRate;
    let s = sampleFn(t);
    s = Math.max(-1, Math.min(1, s));
    view.setInt16(44 + i * 2, s < 0 ? s * 0x8000 : s * 0x7fff, true);
  }

  // Convert buffer to binary string and base64
  const bytes = new Uint8Array(buffer);
  let binary = "";
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return "data:audio/wav;base64," + btoa(binary);
}

// Lazy sound cache: Only generates audio PCM data when a sound is actually played
const soundCache: Partial<Record<string, Howl>> = {};

function getSound(key: string, factory: () => Howl): Howl | null {
  if (typeof window === "undefined") return null;
  if (!soundCache[key]) {
    try {
      soundCache[key] = factory();
    } catch {
      return null;
    }
  }
  return soundCache[key] || null;
}

// Sound factories
const clickHowl = () =>
  getSound("click", () =>
    new Howl({
      src: [
        createWavUri(22050, 0.05, (t) => {
          const env = Math.exp(-t * 90);
          return Math.sin(2 * Math.PI * 800 * t) * env * 0.7;
        }),
      ],
      volume: 0.8,
    })
  );

const flipHowl = () =>
  getSound("flip", () =>
    new Howl({
      src: [
        createWavUri(22050, 0.09, (t) => {
          const f = 400 + (1 - t / 0.09) * 300;
          const env = Math.exp(-t * 50);
          return Math.sin(2 * Math.PI * f * t) * env;
        }),
      ],
      volume: 0.85,
    })
  );

const coinHowl = () =>
  getSound("coin", () =>
    new Howl({
      src: [
        createWavUri(22050, 0.22, (t) => {
          if (t < 0.08) {
            return Math.sin(2 * Math.PI * 987.77 * t) * Math.exp(-t * 30);
          }
          const t2 = t - 0.08;
          return Math.sin(2 * Math.PI * 1318.51 * t2) * Math.exp(-t2 * 20);
        }),
      ],
      volume: 0.8,
    })
  );

const kickHowl = () =>
  getSound("kick", () =>
    new Howl({
      src: [
        createWavUri(22050, 0.16, (t) => {
          const f = 180 * Math.exp(-t * 35) + 45;
          const env = Math.exp(-t * 22);
          const sub = Math.sin(2 * Math.PI * f * t);
          const punch = Math.sin(2 * Math.PI * (f * 1.5) * t) * 0.4;
          return (sub + punch) * env;
        }),
      ],
      volume: 1.0,
    })
  );

const thudHowl = () =>
  getSound("thud", () =>
    new Howl({
      src: [
        createWavUri(22050, 0.14, (t) => {
          const f = 90 * Math.exp(-t * 25) + 30;
          const env = Math.exp(-t * 30);
          return Math.sin(2 * Math.PI * f * t) * env * 0.9;
        }),
      ],
      volume: 0.9,
    })
  );

const drawerHowl = () =>
  getSound("drawer", () =>
    new Howl({
      src: [
        createWavUri(22050, 0.18, (t) => {
          const env = Math.sin((t / 0.18) * Math.PI);
          const noise = (Math.random() * 2 - 1) * 0.3;
          const tone = Math.sin(2 * Math.PI * 260 * t) * 0.7;
          return (tone + noise) * env;
        }),
      ],
      volume: 0.75,
    })
  );

const winHowl = () =>
  getSound("win", () =>
    new Howl({
      src: [
        createWavUri(22050, 0.45, (t) => {
          const notes = [523.25, 659.25, 783.99, 1046.5];
          const noteIdx = Math.min(3, Math.floor(t / 0.1));
          const noteT = t - noteIdx * 0.1;
          const f = notes[noteIdx];
          const env = Math.exp(-noteT * 18);
          return Math.sin(2 * Math.PI * f * noteT) * env;
        }),
      ],
      volume: 0.85,
    })
  );

const badHowl = () =>
  getSound("bad", () =>
    new Howl({
      src: [
        createWavUri(22050, 0.22, (t) => {
          const f = 160 - t * 100;
          const env = Math.exp(-t * 15);
          return Math.sin(2 * Math.PI * f * t) * env;
        }),
      ],
      volume: 0.7,
    })
  );

const popHowl = () =>
  getSound("pop", () =>
    new Howl({
      src: [
        createWavUri(22050, 0.08, (t) => {
          const f = 400 + Math.sin(t * 100) * 200;
          const env = Math.exp(-t * 60);
          return Math.sin(2 * Math.PI * f * t) * env;
        }),
      ],
      volume: 0.8,
    })
  );

const clawHowl = () =>
  getSound("claw", () =>
    new Howl({
      src: [
        createWavUri(22050, 0.12, (t) => {
          const env = Math.sin((t / 0.12) * Math.PI);
          const buzz = (t * 340) % 1 > 0.5 ? 0.6 : -0.6;
          return buzz * env * 0.5;
        }),
      ],
      volume: 0.65,
    })
  );

const doorHowl = () =>
  getSound("door", () =>
    new Howl({
      src: [
        createWavUri(22050, 0.48, (t) => {
          // Soft mechanical latch click
          if (t < 0.05) {
            const clickEnv = Math.exp(-t * 110);
            return Math.sin(2 * Math.PI * 680 * t) * clickEnv * 0.6;
          }
          // Smooth wooden swing acoustic resonance
          const t2 = t - 0.05;
          const tone = Math.sin(2 * Math.PI * 170 * t2) * 0.4;
          const warm = Math.sin(2 * Math.PI * 340 * t2) * 0.2;
          const breath = (Math.random() * 2 - 1) * 0.05;
          const env = Math.exp(-t2 * 6.0);
          return (tone + warm + breath) * env;
        }),
      ],
      volume: 0.85,
    })
  );

const winkHowl = () =>
  getSound("wink", () =>
    new Howl({
      src: [
        createWavUri(22050, 0.085, (t) => {
          // High-pitched elastic eye-blink / wink snap ("PLINK!")
          // Bright elastic upward flick (1350 Hz -> 1680 Hz)
          const f = 1350 + Math.sin(t * 140) * 330;
          const env = Math.exp(-t * 44);

          // Eyelid snap transient
          const snap = Math.sin(2 * Math.PI * 2800 * t) * Math.exp(-t * 180) * 0.4;

          // Bright harmonic presence
          const primary = Math.sin(2 * Math.PI * f * t) * 0.75;
          const octave = Math.sin(2 * Math.PI * (f * 2.01) * t) * 0.35;
          const overtone = Math.sin(2 * Math.PI * (f * 3.0) * t) * 0.15;

          return (primary + octave + overtone + snap) * env * 0.92;
        }),
      ],
      volume: 0.9,
    })
  );

let lastWinkTime = 0;

function safePlay(getHowl: () => Howl | null, onBeforePlay?: (h: Howl) => void) {
  try {
    if (typeof window === "undefined") return;
    if (Howler.ctx) {
      if (Howler.ctx.state === "closed") {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (AudioCtx) {
          try {
            Howler.ctx = new AudioCtx();
          } catch { }
        }
      } else if (Howler.ctx.state === "suspended") {
        Howler.ctx.resume().catch(() => {});
      }
    }
    const h = getHowl();
    if (h) {
      if (onBeforePlay) onBeforePlay(h);
      h.play();
    }
  } catch { }
}

export const sfx = {
  wink() {
    try {
      const now = typeof performance !== "undefined" ? performance.now() : Date.now();
      if (now - lastWinkTime < 650) {
        return; // Rate limiter: prevents spam within 650ms
      }
      lastWinkTime = now;
      safePlay(winkHowl, (h) => h.stop());
    } catch { }
  },
  click() {
    safePlay(clickHowl);
  },
  flip(_on?: boolean) {
    safePlay(flipHowl);
  },
  coin() {
    safePlay(coinHowl);
  },
  kick() {
    safePlay(kickHowl);
  },
  thud() {
    safePlay(thudHowl);
  },
  drawer(_open = true) {
    safePlay(drawerHowl);
  },
  door() {
    safePlay(doorHowl);
  },
  win() {
    safePlay(winHowl);
  },
  bad() {
    safePlay(badHowl);
  },
  pop() {
    safePlay(popHowl);
  },
  claw() {
    safePlay(clawHowl);
  },
  jump() {
    safePlay(coinHowl);
  },
  tone(_f?: number, _d?: number, _type?: string, _gain?: number) {
    safePlay(clickHowl);
  },
};
