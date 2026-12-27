/**
 * AURA GPT — Original Procedural Cinematic Sound Engine
 *
 * Synthesizes 100% original, restrained technology-reveal audio using the
 * native Web Audio API. Zero external audio files, zero licensing ambiguity,
 * zero network latency, and sample-accurate scheduling synced to GSAP timelines.
 *
 * Architecture:
 *   [Drones / Textures / Cues]
 *        ├── Dry Bus ─────────────────────────────┐
 *        └── Reverb Send → Convolver (4.6s dark) ─┤
 *                                                 ▼
 *                                       HPF (32Hz sub-safe)
 *                                                 │
 *                                     High Shelf (8.5kHz -3.5dB)
 *                                                 │
 *                                DynamicsCompressor (gentle limiter)
 *                                                 │
 *                                     Master Gain (default: 0)
 *                                                 │
 *                                            Destination
 *
 * Optional licensed stems:
 * If custom mastered stems (e.g. .ogg/.m4a/.wav in /public/audio/) are ever
 * added, load them through `loadOptionalStem(name, url)` and play them into
 * `this.dryBus` / `this.reverbSend` so they inherit mastering, fade-outs, and
 * reduced-audio attenuation automatically.
 */

export type AudioCueMode = 'full' | 'calm';

interface ActiveVoice {
  stopAt: number;
  cleanup: () => void;
}

const FADE_IN_SEC = 1.45;
const FADE_OUT_SEC = 0.65;
const DUCK_SEC = 0.85;
const COOLDOWN_MS = 4500;

/**
 * Shared tonal center for AURA GPT: an austere, architectural open-fifth D.
 * Pure low mass without melody, chords, or electronic cliches.
 */
const FREQ = {
  subD1: 36.71, // Sub-fundamental weight
  fifthA1: 55.0, // Open architectural fifth
  octD2: 73.42, // Warm low body
  resA3: 220.0, // Soft resonance harmonic bed
  resD4: 293.66, // Titanium plate fundamental
  resA4: 440.0, // Airy wordmark lift
  sparkD5: 587.33, // Pinpoint origin harmonic
} as const;

export class AuraAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private dryBus: GainNode | null = null;
  private reverbSend: GainNode | null = null;
  private droneFilter: BiquadFilterNode | null = null;
  private textureFilter: BiquadFilterNode | null = null;
  private droneBus: GainNode | null = null;
  private textureBus: GainNode | null = null;

  private noiseBuffer: AudioBuffer | null = null;
  private reverseNoiseBuffer: AudioBuffer | null = null;
  private optionalStems = new Map<string, AudioBuffer>();

  private bedStarted = false;
  private isEnabled = false;
  private wantsEnabled = false;
  private isDucked = false;
  private mode: AudioCueMode = 'full';
  private scrollDepth = 0;

  private bedNodes: Array<{ stop?: () => void; disconnect: () => void }> = [];
  private activeTimers = new Set<number>();
  private lastCueTimes = new Map<string, number>();
  private activeVoices = new Set<ActiveVoice>();
  private suspendTimer: number | null = null;
  private onStateChangeCb: ((running: boolean) => void) | null = null;

  private get targetMasterGain(): number {
    // Calm mode (reduced-motion / reduced-audio) cuts ceiling gain by ~6dB.
    return this.mode === 'calm' ? 0.34 : 0.68;
  }

  /**
   * Ensure AudioContext and mastering graph exist. Must be called from a user
   * interaction handler on first enable to satisfy browser autoplay policy.
   */
  public ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;

    if (!AudioCtx) return null;

    if (!this.ctx) {
      this.ctx = new AudioCtx({ latencyHint: 'interactive' });
      this.buildGraph(this.ctx);
      this.ctx.addEventListener('statechange', () => {
        const running = this.ctx?.state === 'running';
        if (running && this.wantsEnabled && !this.isDucked) {
          this.isEnabled = true;
          this.ensureBedAndFadeIn(this.ctx!);
        }
        this.onStateChangeCb?.(Boolean(running && this.isEnabled));
      });
    }

    return this.ctx;
  }

  public setStateChangeListener(cb: ((running: boolean) => void) | null): void {
    this.onStateChangeCb = cb;
  }

  public getState(): AudioContextState | 'uninitialized' {
    return this.ctx ? this.ctx.state : 'uninitialized';
  }

  public isActive(): boolean {
    return this.isEnabled && this.ctx?.state === 'running';
  }

  public setMode(mode: AudioCueMode): void {
    this.mode = mode;
    if (this.ctx && this.masterGain && this.isEnabled && !this.isDucked) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(this.targetMasterGain, now, 0.4);
    }
  }

  /**
   * Optional helper for plugging in properly licensed mastered audio stems
   * without altering the rest of the synchronization or mastering pipeline.
   */
  public async loadOptionalStem(name: string, url: string): Promise<boolean> {
    const ctx = this.ensureContext();
    if (!ctx) return false;
    try {
      const res = await fetch(url);
      if (!res.ok) return false;
      const arrayBuf = await res.arrayBuffer();
      const audioBuf = await ctx.decodeAudioData(arrayBuf);
      this.optionalStems.set(name, audioBuf);
      return true;
    } catch {
      return false;
    }
  }

  public playOptionalStem(
    name: string,
    delaySec = 0,
    gainLevel = 0.25,
    reverbLevel = 0.4
  ): boolean {
    if (!this.canPlayCue()) return false;
    const ctx = this.ctx!;
    const buffer = this.optionalStems.get(name);
    if (!buffer || !this.dryBus || !this.reverbSend) return false;

    const start = ctx.currentTime + Math.max(0, delaySec);
    const src = ctx.createBufferSource();
    src.buffer = buffer;

    const g = ctx.createGain();
    g.gain.setValueAtTime(gainLevel, start);
    const send = ctx.createGain();
    send.gain.setValueAtTime(reverbLevel, start);

    src.connect(g);
    g.connect(this.dryBus);
    g.connect(send);
    send.connect(this.reverbSend);

    src.start(start);
    this.trackVoice(start + buffer.duration + 0.1, () => {
      try {
        src.disconnect();
        g.disconnect();
        send.disconnect();
      } catch {
        // Already disconnected
      }
    });
    return true;
  }

  /**
   * Activate sound immediately. Sets up the ambient bed synchronously when the
   * browser permits autoplay (no microtask lag behind the Preloader timeline),
   * and gracefully waits for browser gesture unlock otherwise.
   */
  public async enable(options?: { playWelcome?: boolean }): Promise<boolean> {
    this.wantsEnabled = true;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return false;

    if (this.suspendTimer !== null) {
      window.clearTimeout(this.suspendTimer);
      this.suspendTimer = null;
    }

    if (ctx.state === 'suspended') {
      try {
        // Race with a short timeout so blocked autoplay never hangs the caller.
        await Promise.race([
          ctx.resume(),
          new Promise<void>((resolve) => window.setTimeout(resolve, 250)),
        ]);
      } catch {
        return false;
      }
    }

    if (ctx.state !== 'running') {
      return false;
    }

    this.isEnabled = true;
    this.isDucked = false;
    this.ensureBedAndFadeIn(ctx);

    // Subtle confirmation resonance when enabled outside the preloader so the
    // visitor immediately perceives the refined sonic signature.
    if (options?.playWelcome) {
      this.playLogoResonance(0.06, this.mode === 'calm' ? 0.42 : 0.68);
    }

    return true;
  }

  private ensureBedAndFadeIn(ctx: AudioContext): void {
    if (!this.masterGain) return;

    if (!this.bedStarted) {
      this.startAmbientBed(ctx);
    }

    const now = ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setValueAtTime(
      Math.max(this.masterGain.gain.value, 0.0001),
      now
    );
    this.masterGain.gain.linearRampToValueAtTime(
      this.targetMasterGain,
      now + FADE_IN_SEC
    );

    this.applyScrollDepth(this.scrollDepth, 0.8);
  }

  /**
   * Smoothly fade audio to silence and suspend the AudioContext to save CPU.
   */
  public disable(fadeDuration = FADE_OUT_SEC): void {
    this.wantsEnabled = false;
    this.isEnabled = false;
    this.cancelScheduledTimers();

    if (!this.ctx || !this.masterGain) return;

    const now = this.ctx.currentTime;
    const dur = Math.max(0.18, fadeDuration);
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setValueAtTime(
      Math.max(this.masterGain.gain.value, 0.0001),
      now
    );
    this.masterGain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    this.masterGain.gain.linearRampToValueAtTime(0, now + dur + 0.05);

    if (this.suspendTimer !== null) {
      window.clearTimeout(this.suspendTimer);
    }

    this.suspendTimer = window.setTimeout(() => {
      if (!this.isEnabled && this.ctx && this.ctx.state === 'running') {
        void this.ctx.suspend().catch(() => {
          // Ignore suspend failure on teardown
        });
      }
      this.suspendTimer = null;
    }, (dur + 0.18) * 1000);
  }

  /**
   * Temporarily fade down when the tab loses visibility, without changing the
   * user's sound preference.
   */
  public setDucked(ducked: boolean): void {
    this.isDucked = ducked;
    if (!this.ctx || !this.masterGain || !this.isEnabled) return;

    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setValueAtTime(
      Math.max(this.masterGain.gain.value, 0.0001),
      now
    );

    if (ducked) {
      this.masterGain.gain.exponentialRampToValueAtTime(0.0001, now + DUCK_SEC);
      this.masterGain.gain.linearRampToValueAtTime(0, now + DUCK_SEC + 0.04);
    } else {
      this.masterGain.gain.linearRampToValueAtTime(
        this.targetMasterGain,
        now + 1.1
      );
    }
  }

  /**
   * Gently breathe the ambient bed filter and texture openness across scroll
   * depth (0 = Hero, 0.55–0.78 = Anticipation/Reveal, 1.0 = Newsletter/Footer).
   */
  public setScrollDepth(progress: number): void {
    const clamped = Math.min(Math.max(progress, 0), 1);
    this.scrollDepth = clamped;
    this.applyScrollDepth(clamped, 0.42);
  }

  private applyScrollDepth(progress: number, timeConstant: number): void {
    if (!this.ctx || !this.droneFilter || !this.textureFilter || !this.droneBus || !this.textureBus) {
      return;
    }
    const now = this.ctx.currentTime;

    // Gentle arc: opens softly toward Arrival (0.72), settles calm for Newsletter/Footer
    const arc = Math.sin(Math.min(progress / 0.85, 1) * Math.PI);
    const tailQuiet = progress > 0.8 ? 1 - ((progress - 0.8) / 0.2) * 0.42 : 1;

    const droneHz = 118 + arc * 68;
    const textureHz = 260 + arc * 260;
    const droneGain = (this.mode === 'calm' ? 0.14 : 0.22) * tailQuiet;
    const textureGain = (this.mode === 'calm' ? 0.055 : 0.095) * tailQuiet;

    this.droneFilter.frequency.setTargetAtTime(droneHz, now, timeConstant);
    this.textureFilter.frequency.setTargetAtTime(textureHz, now, timeConstant);
    this.droneBus.gain.setTargetAtTime(droneGain, now, timeConstant);
    this.textureBus.gain.setTargetAtTime(textureGain, now, timeConstant);
  }

  /**
   * Bridge the current visual beat gently when the visitor enables sound
   * mid-preloader. Upcoming beats continue firing directly from GSAP's
   * `tl.call()` callbacks so there is zero double-triggering and zero drift.
   */
  public syncPreloaderMidpoint(elapsedSec: number): void {
    if (!this.canPlayCue()) return;

    if (elapsedSec <= 0.35) {
      this.playOriginIgnite(0);
    } else if (elapsedSec > 1.25) {
      // Emblem already solidified; offer a delicate resonance so feedback is immediate.
      this.playLogoResonance(0.02, 0.62);
    } else if (elapsedSec > 0.68 && elapsedSec < 1.08) {
      // Catch the remainder of the reverse swell right into emblem solidify at 1.18s.
      const remain = Math.max(0.32, 1.18 - elapsedSec);
      this.playReverseSwell(0, remain, 0.12);
    }
  }

  /**
   * Beat 2: Pinpoint silver-white origin spark igniting out of pure black.
   */
  public playOriginIgnite(delaySec = 0): void {
    if (!this.canPlayCue() || this.mode === 'calm') return;
    if (!this.checkCooldown('origin', 600)) return;

    const ctx = this.ctx!;
    const start = ctx.currentTime + Math.max(0, delaySec);

    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(FREQ.sparkD5, start);
    osc.frequency.exponentialRampToValueAtTime(FREQ.sparkD5 * 0.992, start + 1.8);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(0.045, start + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 1.9);

    const send = ctx.createGain();
    send.gain.setValueAtTime(0.85, start);

    osc.connect(gain);
    gain.connect(this.dryBus!);
    gain.connect(send);
    send.connect(this.reverbSend!);

    osc.start(start);
    osc.stop(start + 2.0);

    this.trackVoice(start + 2.1, () => {
      osc.disconnect();
      gain.disconnect();
      send.disconnect();
    });
  }

  /**
   * Soft reverse swell building quietly into a visual reveal peak, then
   * releasing cleanly so its reverb tail suspends in space.
   */
  public playReverseSwell(
    delaySec = 0,
    durationSec = 0.95,
    peakGain = 0.14
  ): void {
    if (!this.canPlayCue() || this.mode === 'calm') return;
    if (!this.reverseNoiseBuffer) return;

    const ctx = this.ctx!;
    const start = ctx.currentTime + Math.max(0, delaySec);
    const dur = Math.max(0.35, durationSec);

    // Layer 1: Filtered reverse velvet noise
    const src = ctx.createBufferSource();
    src.buffer = this.reverseNoiseBuffer;
    src.playbackRate.setValueAtTime(
      Math.min(Math.max(this.reverseNoiseBuffer.duration / dur, 0.5), 2.5),
      start
    );

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.setValueAtTime(1.8, start);
    filter.frequency.setValueAtTime(160, start);
    filter.frequency.exponentialRampToValueAtTime(1180, start + dur * 0.96);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(peakGain, start + dur * 0.94);
    gain.gain.linearRampToValueAtTime(0.0001, start + dur + 0.04);

    // Layer 2: Delicate harmonic tone rising beneath the air swell
    const tone = ctx.createOscillator();
    tone.type = 'sine';
    tone.frequency.setValueAtTime(FREQ.resA3 * 0.5, start);
    tone.frequency.exponentialRampToValueAtTime(FREQ.resA3, start + dur);

    const toneGain = ctx.createGain();
    toneGain.gain.setValueAtTime(0.0001, start);
    toneGain.gain.exponentialRampToValueAtTime(peakGain * 0.24, start + dur * 0.92);
    toneGain.gain.linearRampToValueAtTime(0.0001, start + dur + 0.05);

    const send = ctx.createGain();
    send.gain.setValueAtTime(0.65, start);

    src.connect(filter);
    filter.connect(gain);
    tone.connect(toneGain);
    toneGain.connect(gain);
    gain.connect(this.dryBus!);
    gain.connect(send);
    send.connect(this.reverbSend!);

    src.start(start);
    src.stop(start + dur + 0.06);
    tone.start(start);
    tone.stop(start + dur + 0.07);

    this.trackVoice(start + dur + 0.2, () => {
      src.disconnect();
      filter.disconnect();
      tone.disconnect();
      toneGain.disconnect();
      gain.disconnect();
      send.disconnect();
    });
  }

  /**
   * Refined metallic logo-reveal resonance modeled on a brushed titanium /
   * crystal monolith plate — inharmonic partials, soft velvet attack, long
   * shimmering stereo decay.
   */
  public playLogoResonance(delaySec = 0, scale = 1.0): void {
    if (!this.canPlayCue()) return;
    if (!this.checkCooldown('logo-res', 1400)) return;

    const ctx = this.ctx!;
    const start = ctx.currentTime + Math.max(0, delaySec);
    const level = Math.min(Math.max(scale, 0.2), 1.0) * (this.mode === 'calm' ? 0.5 : 1.0);

    // Partial ratios modeled loosely on a damped circular metal plate
    const partials: Array<{
      ratio: number;
      amp: number;
      decay: number;
      detune: number;
      pan: number;
    }> = [
      { ratio: 0.5, amp: 0.065, decay: 6.4, detune: 0, pan: 0 }, // Warm D3 body
      { ratio: 1.0, amp: 0.095, decay: 5.8, detune: -0.25, pan: -0.18 },
      { ratio: 1.0, amp: 0.072, decay: 5.5, detune: 0.28, pan: 0.18 },
      { ratio: 2.004, amp: 0.042, decay: 3.6, detune: 0.18, pan: -0.32 },
      { ratio: 2.756, amp: 0.022, decay: 2.3, detune: -0.22, pan: 0.34 },
      { ratio: 3.89, amp: 0.011, decay: 1.25, detune: 0.1, pan: -0.22 },
      { ratio: 5.404, amp: 0.0045, decay: 0.65, detune: 0, pan: 0.24 },
    ];

    const warmth = ctx.createBiquadFilter();
    warmth.type = 'lowpass';
    warmth.frequency.setValueAtTime(3400, start);
    warmth.frequency.exponentialRampToValueAtTime(1150, start + 5.2);

    const bus = ctx.createGain();
    bus.gain.setValueAtTime(level, start);

    const send = ctx.createGain();
    send.gain.setValueAtTime(0.88, start);

    warmth.connect(bus);
    bus.connect(this.dryBus!);
    bus.connect(send);
    send.connect(this.reverbSend!);

    const cleanupNodes: AudioNode[] = [warmth, bus, send];

    for (const p of partials) {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(FREQ.resD4 * p.ratio + p.detune, start);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, start);
      // Soft 22ms velvet strike (no harsh metallic clack)
      g.gain.linearRampToValueAtTime(p.amp, start + 0.022);
      g.gain.exponentialRampToValueAtTime(0.0001, start + p.decay);

      const pan = ctx.createStereoPanner();
      pan.pan.setValueAtTime(this.mode === 'calm' ? 0 : p.pan, start);

      osc.connect(g);
      g.connect(pan);
      pan.connect(warmth);

      osc.start(start);
      osc.stop(start + p.decay + 0.12);

      cleanupNodes.push(osc, g, pan);
    }

    this.trackVoice(start + 6.7, () => {
      cleanupNodes.forEach((n) => {
        try {
          n.disconnect();
        } catch {
          // Already cleaned up
        }
      });
    });
  }

  /**
   * Subtle airy harmonic overtone lift as the custom AURA GPT wordmark rises
   * cleanly out of the horizon line.
   */
  public playWordmarkLift(delaySec = 0): void {
    if (!this.canPlayCue() || this.mode === 'calm') return;
    if (!this.checkCooldown('wordmark-lift', 1200)) return;

    const ctx = this.ctx!;
    const start = ctx.currentTime + Math.max(0, delaySec);

    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(FREQ.resA4 * 0.996, start);
    osc.frequency.linearRampToValueAtTime(FREQ.resA4, start + 0.85);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(0.026, start + 0.42);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 2.8);

    const send = ctx.createGain();
    send.gain.setValueAtTime(0.95, start);

    osc.connect(gain);
    gain.connect(this.dryBus!);
    gain.connect(send);
    send.connect(this.reverbSend!);

    osc.start(start);
    osc.stop(start + 2.9);

    this.trackVoice(start + 3.0, () => {
      osc.disconnect();
      gain.disconnect();
      send.disconnect();
    });
  }

  /**
   * Gentle spatial whoosh synchronized with GSAP horizontal silver sweeps.
   * Uses stereo-panned filtered velvet noise following a graceful bell curve.
   */
  public playSpatialWhoosh(
    delaySec = 0,
    durationSec = 1.0,
    direction: 'ltr' | 'rtl' | 'center-out' = 'ltr',
    peakGain = 0.085
  ): void {
    if (!this.canPlayCue() || this.mode === 'calm') return;
    if (!this.noiseBuffer) return;

    const ctx = this.ctx!;
    const start = ctx.currentTime + Math.max(0, delaySec);
    const dur = Math.max(0.45, durationSec);

    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.setValueAtTime(1.35, start);
    filter.frequency.setValueAtTime(210, start);
    filter.frequency.exponentialRampToValueAtTime(920, start + dur * 0.48);
    filter.frequency.exponentialRampToValueAtTime(240, start + dur);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(peakGain, start + dur * 0.46);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);

    const pan = ctx.createStereoPanner();
    if (direction === 'ltr') {
      pan.pan.setValueAtTime(-0.76, start);
      pan.pan.linearRampToValueAtTime(0.76, start + dur);
    } else if (direction === 'rtl') {
      pan.pan.setValueAtTime(0.76, start);
      pan.pan.linearRampToValueAtTime(-0.76, start + dur);
    } else {
      pan.pan.setValueAtTime(-0.12, start);
      pan.pan.linearRampToValueAtTime(0.18, start + dur);
    }

    const send = ctx.createGain();
    send.gain.setValueAtTime(0.55, start);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(pan);
    pan.connect(this.dryBus!);
    pan.connect(send);
    send.connect(this.reverbSend!);

    const randomOffset = Math.random() * 1.5;
    src.start(start, randomOffset);
    src.stop(start + dur + 0.08);

    this.trackVoice(start + dur + 0.15, () => {
      src.disconnect();
      filter.disconnect();
      gain.disconnect();
      pan.disconnect();
      send.disconnect();
    });
  }

  /**
   * Restrained cinematic impact: warm low-frequency pitch drop + damped soft
   * transient. Zero loud trailer boom, zero clipping, felt rather than shouted.
   */
  public playCinematicImpact(delaySec = 0, strength = 1.0): void {
    if (!this.canPlayCue() || this.mode === 'calm') return;
    if (!this.checkCooldown('impact', 1600)) return;

    const ctx = this.ctx!;
    const start = ctx.currentTime + Math.max(0, delaySec);
    const amp = Math.min(Math.max(strength, 0.25), 1.0);

    // Sub body pitch drop (72Hz -> 36.71Hz)
    const sub = ctx.createOscillator();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(72, start);
    sub.frequency.exponentialRampToValueAtTime(FREQ.subD1, start + 0.38);

    const subGain = ctx.createGain();
    subGain.gain.setValueAtTime(0.0001, start);
    subGain.gain.linearRampToValueAtTime(0.24 * amp, start + 0.022);
    subGain.gain.exponentialRampToValueAtTime(0.0001, start + 2.35);

    // Warm low-passed tactile body (gives subtle weight on laptop speakers)
    const body = ctx.createOscillator();
    body.type = 'triangle';
    body.frequency.setValueAtTime(118, start);
    body.frequency.exponentialRampToValueAtTime(52, start + 0.24);

    const bodyLP = ctx.createBiquadFilter();
    bodyLP.type = 'lowpass';
    bodyLP.frequency.setValueAtTime(195, start);

    const bodyGain = ctx.createGain();
    bodyGain.gain.setValueAtTime(0.0001, start);
    bodyGain.gain.linearRampToValueAtTime(0.095 * amp, start + 0.018);
    bodyGain.gain.exponentialRampToValueAtTime(0.0001, start + 0.65);

    const send = ctx.createGain();
    send.gain.setValueAtTime(0.32, start);

    sub.connect(subGain);
    subGain.connect(this.dryBus!);

    body.connect(bodyLP);
    bodyLP.connect(bodyGain);
    bodyGain.connect(this.dryBus!);
    bodyGain.connect(send);
    send.connect(this.reverbSend!);

    sub.start(start);
    sub.stop(start + 2.45);
    body.start(start);
    body.stop(start + 0.72);

    this.trackVoice(start + 2.6, () => {
      sub.disconnect();
      subGain.disconnect();
      body.disconnect();
      bodyLP.disconnect();
      bodyGain.disconnect();
      send.disconnect();
    });
  }

  /**
   * Gentle exhale crossfade as the Preloader dissolves into the live Hero.
   */
  public playTransitionExhale(delaySec = 0, durationSec = 0.9): void {
    if (!this.canPlayCue() || this.mode === 'calm') return;
    if (!this.noiseBuffer) return;

    const ctx = this.ctx!;
    const start = ctx.currentTime + Math.max(0, delaySec);
    const dur = Math.max(0.5, durationSec);

    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(480, start);
    lp.frequency.exponentialRampToValueAtTime(140, start + dur);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(0.06, start + 0.16);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);

    const send = ctx.createGain();
    send.gain.setValueAtTime(0.75, start);

    src.connect(lp);
    lp.connect(gain);
    gain.connect(this.dryBus!);
    gain.connect(send);
    send.connect(this.reverbSend!);

    src.start(start);
    src.stop(start + dur + 0.1);

    this.trackVoice(start + dur + 0.2, () => {
      src.disconnect();
      lp.disconnect();
      gain.disconnect();
      send.disconnect();
    });
  }

  /**
   * Cooldown-gated, non-repetitive subtle sonic cues for scroll chapters.
   */
  public playChapterCue(chapter: 'identity' | 'wordmark' | 'anticipation'): void {
    if (!this.canPlayCue() || this.mode === 'calm') return;
    if (!this.checkCooldown(`chapter-${chapter}`, COOLDOWN_MS)) return;

    if (chapter === 'identity') {
      this.playLogoResonance(0, 0.34);
      this.playTransitionExhale(0, 1.1);
    } else if (chapter === 'wordmark') {
      this.playSpatialWhoosh(0, 1.0, 'center-out', 0.062);
    } else if (chapter === 'anticipation') {
      this.playReverseSwell(0, 1.15, 0.078);
    }
  }

  public dispose(): void {
    this.cancelScheduledTimers();
    if (this.suspendTimer !== null) {
      window.clearTimeout(this.suspendTimer);
      this.suspendTimer = null;
    }

    this.bedNodes.forEach((node) => {
      try {
        node.stop?.();
        node.disconnect();
      } catch {
        // Ignore stopped nodes
      }
    });
    this.bedNodes = [];

    this.activeVoices.forEach((voice) => {
      try {
        voice.cleanup();
      } catch {
        // Ignore
      }
    });
    this.activeVoices.clear();

    if (this.ctx) {
      void this.ctx.close().catch(() => {
        // Ignore close errors
      });
      this.ctx = null;
    }

    this.bedStarted = false;
    this.isEnabled = false;
  }

  // ---------------------------------------------------------------------------
  // Internal DSP construction
  // ---------------------------------------------------------------------------

  private buildGraph(ctx: AudioContext): void {
    // Prepare reusable pink/brown-weighted velvet noise buffers
    this.noiseBuffer = this.createVelvetNoiseBuffer(ctx, 4.0);
    this.reverseNoiseBuffer = this.createReverseEnvelopeBuffer(ctx, 2.2);

    // Master chain: HPF (sub protect) -> warm high shelf -> gentle limiter -> master gain
    const subSafeHPF = ctx.createBiquadFilter();
    subSafeHPF.type = 'highpass';
    subSafeHPF.frequency.value = 32;
    subSafeHPF.Q.value = 0.707;

    const analogShelf = ctx.createBiquadFilter();
    analogShelf.type = 'highshelf';
    analogShelf.frequency.value = 8500;
    analogShelf.gain.value = -3.5;

    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -14;
    limiter.knee.value = 24;
    limiter.ratio.value = 6;
    limiter.attack.value = 0.015;
    limiter.release.value = 0.32;

    const masterGain = ctx.createGain();
    masterGain.gain.value = 0;

    subSafeHPF.connect(analogShelf);
    analogShelf.connect(limiter);
    limiter.connect(masterGain);
    masterGain.connect(ctx.destination);

    // Dry bus
    const dryBus = ctx.createGain();
    dryBus.gain.value = 0.92;
    dryBus.connect(subSafeHPF);

    // Dark gallery convolution reverb send/return
    const reverbSend = ctx.createGain();
    reverbSend.gain.value = 0.62;

    const convolver = ctx.createConvolver();
    convolver.buffer = this.createDarkGalleryImpulse(ctx, 4.6, 2.7);

    const reverbHPF = ctx.createBiquadFilter();
    reverbHPF.type = 'highpass';
    reverbHPF.frequency.value = 115; // Keep sub crystal clean

    const reverbLPF = ctx.createBiquadFilter();
    reverbLPF.type = 'lowpass';
    reverbLPF.frequency.value = 4200; // Velvety dark room tail

    const reverbReturn = ctx.createGain();
    reverbReturn.gain.value = 0.58;

    reverbSend.connect(convolver);
    convolver.connect(reverbHPF);
    reverbHPF.connect(reverbLPF);
    reverbLPF.connect(reverbReturn);
    reverbReturn.connect(subSafeHPF);

    this.masterGain = masterGain;
    this.dryBus = dryBus;
    this.reverbSend = reverbSend;
  }

  private startAmbientBed(ctx: AudioContext): void {
    if (this.bedStarted || !this.dryBus || !this.reverbSend || !this.noiseBuffer) {
      return;
    }
    this.bedStarted = true;

    const now = ctx.currentTime;

    // 1. Subtle low-frequency cinematic drone (open D architectural fifth)
    const droneBus = ctx.createGain();
    droneBus.gain.setValueAtTime(0.0001, now);
    droneBus.gain.linearRampToValueAtTime(
      this.mode === 'calm' ? 0.14 : 0.22,
      now + 1.8
    );

    const droneFilter = ctx.createBiquadFilter();
    droneFilter.type = 'lowpass';
    droneFilter.frequency.setValueAtTime(118, now);
    droneFilter.Q.setValueAtTime(0.65, now);

    // Ultra-slow breathing filter LFO (0.045 Hz ≈ 22s cycle)
    const droneLFO = ctx.createOscillator();
    droneLFO.type = 'sine';
    droneLFO.frequency.value = 0.045;
    const droneLFOGain = ctx.createGain();
    droneLFOGain.gain.value = 26;
    droneLFO.connect(droneLFOGain);
    droneLFOGain.connect(droneFilter.frequency);

    const sub = ctx.createOscillator();
    sub.type = 'sine';
    sub.frequency.value = FREQ.subD1;
    const subGain = ctx.createGain();
    subGain.gain.value = 0.42;

    const fifth = ctx.createOscillator();
    fifth.type = 'triangle';
    fifth.frequency.value = FREQ.fifthA1;
    const fifthGain = ctx.createGain();
    fifthGain.gain.value = 0.22;

    // Micro-detuned stereo octave pair for quiet analog depth
    const octL = ctx.createOscillator();
    octL.type = 'sine';
    octL.frequency.value = FREQ.octD2 - 0.11;
    const panL = ctx.createStereoPanner();
    panL.pan.value = -0.38;
    const octLGain = ctx.createGain();
    octLGain.gain.value = 0.13;

    const octR = ctx.createOscillator();
    octR.type = 'sine';
    octR.frequency.value = FREQ.octD2 + 0.12;
    const panR = ctx.createStereoPanner();
    panR.pan.value = 0.38;
    const octRGain = ctx.createGain();
    octRGain.gain.value = 0.13;

    sub.connect(subGain);
    subGain.connect(droneFilter);
    fifth.connect(fifthGain);
    fifthGain.connect(droneFilter);
    octL.connect(octLGain);
    octLGain.connect(panL);
    panL.connect(droneFilter);
    octR.connect(octRGain);
    octRGain.connect(panR);
    panR.connect(droneFilter);

    const droneSend = ctx.createGain();
    droneSend.gain.value = 0.28;

    droneFilter.connect(droneBus);
    droneBus.connect(this.dryBus);
    droneBus.connect(droneSend);
    droneSend.connect(this.reverbSend);

    // 2. Deep atmospheric ambient texture (stereo evolving room air)
    const textureBus = ctx.createGain();
    textureBus.gain.setValueAtTime(0.0001, now);
    textureBus.gain.linearRampToValueAtTime(
      this.mode === 'calm' ? 0.055 : 0.095,
      now + 2.2
    );

    const noiseSrc = ctx.createBufferSource();
    noiseSrc.buffer = this.noiseBuffer;
    noiseSrc.loop = true;

    const textureFilter = ctx.createBiquadFilter();
    textureFilter.type = 'bandpass';
    textureFilter.frequency.setValueAtTime(260, now);
    textureFilter.Q.setValueAtTime(0.85, now);

    // Asynchronous breath LFO (0.067 Hz ≈ 15s cycle)
    const textureLFO = ctx.createOscillator();
    textureLFO.type = 'sine';
    textureLFO.frequency.value = 0.067;
    const textureLFOGain = ctx.createGain();
    textureLFOGain.gain.value = 95;
    textureLFO.connect(textureLFOGain);
    textureLFOGain.connect(textureFilter.frequency);

    const textureSend = ctx.createGain();
    textureSend.gain.value = 0.85;

    noiseSrc.connect(textureFilter);
    textureFilter.connect(textureBus);
    textureBus.connect(textureSend);
    textureSend.connect(this.reverbSend);

    droneLFO.start(now);
    textureLFO.start(now);
    sub.start(now);
    fifth.start(now);
    octL.start(now);
    octR.start(now);
    noiseSrc.start(now);

    this.droneFilter = droneFilter;
    this.textureFilter = textureFilter;
    this.droneBus = droneBus;
    this.textureBus = textureBus;

    this.bedNodes.push(
      droneLFO,
      textureLFO,
      sub,
      fifth,
      octL,
      octR,
      noiseSrc,
      droneLFOGain,
      textureLFOGain,
      subGain,
      fifthGain,
      octLGain,
      octRGain,
      panL,
      panR,
      droneFilter,
      droneBus,
      droneSend,
      textureFilter,
      textureBus,
      textureSend
    );
  }

  /**
   * Pink-brown weighted stereo noise buffer so air textures feel velvety and
   * organic rather than hissy white noise.
   */
  private createVelvetNoiseBuffer(ctx: AudioContext, seconds: number): AudioBuffer {
    const length = Math.floor(ctx.sampleRate * seconds);
    const buffer = ctx.createBuffer(2, length, ctx.sampleRate);

    for (let ch = 0; ch < 2; ch++) {
      const data = buffer.getChannelData(ch);
      let b0 = 0;
      let b1 = 0;
      let b2 = 0;
      let b3 = 0;
      let lastOut = 0;

      for (let i = 0; i < length; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.997 * b0 + white * 0.029;
        b1 = 0.985 * b1 + white * 0.032;
        b2 = 0.95 * b2 + white * 0.048;
        b3 = 0.85 * b3 + white * 0.07;
        const pink = (b0 + b1 + b2 + b3 + white * 0.05) * 0.48;
        lastOut = (lastOut + 0.04 * pink) / 1.04;
        data[i] = Math.max(-1, Math.min(1, lastOut * 2.8 + pink * 0.35));
      }
    }

    return buffer;
  }

  /**
   * Pre-shaped reverse-envelope buffer for organic "inhale" reverse swells.
   */
  private createReverseEnvelopeBuffer(
    ctx: AudioContext,
    seconds: number
  ): AudioBuffer {
    const base = this.createVelvetNoiseBuffer(ctx, seconds);
    const length = base.length;

    for (let ch = 0; ch < 2; ch++) {
      const data = base.getChannelData(ch);
      for (let i = 0; i < length; i++) {
        const t = i / length;
        // Exponential reverse swell shape with ultra-short smooth release at end
        const env =
          t < 0.95
            ? Math.pow(t / 0.95, 2.8)
            : 1 - Math.pow((t - 0.95) / 0.05, 1.5);
        data[i] = data[i] * env * 1.45;
      }
    }

    return base;
  }

  /**
   * Synthesized stereo impulse response resembling a dark, minimal concrete
   * gallery / cavernous architectural space with damped high frequencies.
   */
  private createDarkGalleryImpulse(
    ctx: AudioContext,
    durationSec: number,
    decayRate: number
  ): AudioBuffer {
    const length = Math.floor(ctx.sampleRate * durationSec);
    const impulse = ctx.createBuffer(2, length, ctx.sampleRate);
    const preDelay = Math.floor(ctx.sampleRate * 0.024);

    for (let ch = 0; ch < 2; ch++) {
      const data = impulse.getChannelData(ch);
      let lp = 0;
      for (let i = preDelay; i < length; i++) {
        const t = (i - preDelay) / (length - preDelay);
        const env = Math.pow(1 - t, decayRate);
        // Subtle low-density early reflections for architectural depth
        const earlyBoost =
          t < 0.06 && (i - preDelay) % (ch === 0 ? 743 : 881) < 12 ? 1.55 : 1.0;
        const sample = (Math.random() * 2 - 1) * env * earlyBoost;
        // Progressive high-frequency damping across the tail
        const damp = 0.34 - t * 0.24;
        lp = lp + damp * (sample - lp);
        data[i] = lp * 0.85;
      }
    }

    return impulse;
  }

  private canPlayCue(): boolean {
    return (
      this.isEnabled &&
      !this.isDucked &&
      this.ctx !== null &&
      this.ctx.state === 'running' &&
      this.dryBus !== null &&
      this.reverbSend !== null
    );
  }

  private checkCooldown(key: string, minMs: number): boolean {
    const now = performance.now();
    const prev = this.lastCueTimes.get(key) ?? -Infinity;
    if (now - prev < minMs) return false;
    this.lastCueTimes.set(key, now);
    return true;
  }

  private trackVoice(stopAtSec: number, cleanup: () => void): void {
    const voice: ActiveVoice = { stopAt: stopAtSec, cleanup };
    this.activeVoices.add(voice);

    const delayMs = this.ctx
      ? Math.max(250, (stopAtSec - this.ctx.currentTime) * 1000)
      : 1000;

    const timerId = window.setTimeout(() => {
      this.activeTimers.delete(timerId);
      if (this.activeVoices.has(voice)) {
        this.activeVoices.delete(voice);
        voice.cleanup();
      }
    }, delayMs);

    this.activeTimers.add(timerId);
  }

  private cancelScheduledTimers(): void {
    this.activeTimers.forEach((id) => window.clearTimeout(id));
    this.activeTimers.clear();
  }
}
