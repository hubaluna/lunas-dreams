/**
 * Procedural Web Audio API engine for Luna's Dreams.
 * Zero external audio files, 100% browser-native, iOS/Android safe unlock.
 */

export type SfxKind =
  | 'click'
  | 'dice'
  | 'draft'
  | 'place'
  | 'closeRegion'
  | 'luna'
  | 'sell'
  | 'undo'
  | 'endTurn';

const PREF_MUSIC_KEY = 'lunas-dreams-music-enabled';
const PREF_SFX_KEY = 'lunas-dreams-sfx-enabled';

function readBoolPref(key: string, fallback: boolean): boolean {
  try {
    const v = localStorage.getItem(key);
    if (v === null) return fallback;
    return v === '1';
  } catch {
    return fallback;
  }
}

function writeBoolPref(key: string, value: boolean): void {
  try {
    localStorage.setItem(key, value ? '1' : '0');
  } catch {
    // ignore storage errors
  }
}

class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private droneNodes: Array<OscillatorNode | AudioNode> = [];
  private harpTimer: number | null = null;

  private musicEnabled = readBoolPref(PREF_MUSIC_KEY, false);
  private sfxEnabled = readBoolPref(PREF_SFX_KEY, true);
  private musicRunning = false;

  // D-Dorian celestial harp scale (D4, E4, F4, A4, B4, C5, D5, E5, F5, A5)
  private readonly harpScale = [
    293.66, 329.63, 349.23, 440.0, 493.88, 523.25, 587.33, 659.25, 698.46, 880.0,
  ];

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.85;
      this.masterGain.connect(this.ctx.destination);

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = 0.0;
      this.musicGain.connect(this.masterGain);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = 0.7;
      this.sfxGain.connect(this.masterGain);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public isMusicEnabled(): boolean {
    return this.musicEnabled;
  }

  public isSfxEnabled(): boolean {
    return this.sfxEnabled;
  }

  /** Must be called from a user gesture to unlock audio on mobile Safari/Chrome */
  public unlock(): void {
    this.ensureContext();
    if (this.musicEnabled && !this.musicRunning) {
      this.startAmbient();
    }
  }

  public setMusicEnabled(enabled: boolean): void {
    this.musicEnabled = enabled;
    writeBoolPref(PREF_MUSIC_KEY, enabled);
    if (enabled) {
      this.ensureContext();
      this.startAmbient();
    } else {
      this.stopAmbient();
    }
  }

  public setSfxEnabled(enabled: boolean): void {
    this.sfxEnabled = enabled;
    writeBoolPref(PREF_SFX_KEY, enabled);
    if (enabled) {
      this.ensureContext();
      this.playSfx('click');
    }
  }

  private startAmbient(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.musicGain || this.musicRunning) return;
    this.musicRunning = true;

    const now = ctx.currentTime;
    this.musicGain.gain.cancelScheduledValues(now);
    this.musicGain.gain.setValueAtTime(this.musicGain.gain.value, now);
    this.musicGain.gain.linearRampToValueAtTime(0.26, now + 2.2);

    // Warm low-pass filtered celestial pad (D2, A2, F3)
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 420;
    lp.Q.value = 1.2;
    lp.connect(this.musicGain);

    const padSpecs: Array<{ freq: number; type: OscillatorType; gain: number; detune: number }> = [
      { freq: 73.42, type: 'sine', gain: 0.34, detune: -3 }, // D2
      { freq: 110.0, type: 'triangle', gain: 0.16, detune: 4 }, // A2
      { freq: 146.83, type: 'sine', gain: 0.18, detune: -5 }, // D3
      { freq: 174.61, type: 'sine', gain: 0.12, detune: 6 }, // F3
    ];

    for (const s of padSpecs) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = s.type;
      osc.frequency.value = s.freq;
      osc.detune.value = s.detune;
      g.gain.value = s.gain;
      osc.connect(g);
      g.connect(lp);
      osc.start();
      this.droneNodes.push(osc, g);
    }

    // Gentle slow breathing LFO on filter cutoff
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.value = 0.08;
    lfoGain.gain.value = 140;
    lfo.connect(lfoGain);
    lfoGain.connect(lp.frequency);
    lfo.start();
    this.droneNodes.push(lfo, lfoGain, lp);

    // Sparse delicate harp/celesta notes every 3.2 - 5.8s
    const scheduleNote = () => {
      if (!this.musicRunning || !this.ctx || !this.musicGain) return;
      this.playHarpPluck(
        this.harpScale[Math.floor(Math.random() * this.harpScale.length)],
        0.18,
      );
      if (Math.random() > 0.58) {
        const secondDelay = 480 + Math.random() * 420;
        window.setTimeout(() => {
          if (!this.musicRunning) return;
          this.playHarpPluck(
            this.harpScale[Math.floor(Math.random() * this.harpScale.length)],
            0.12,
          );
        }, secondDelay);
      }
      const nextMs = 3200 + Math.random() * 2600;
      this.harpTimer = window.setTimeout(scheduleNote, nextMs);
    };
    this.harpTimer = window.setTimeout(scheduleNote, 1100);
  }

  private stopAmbient(): void {
    this.musicRunning = false;
    if (this.harpTimer !== null) {
      window.clearTimeout(this.harpTimer);
      this.harpTimer = null;
    }
    if (!this.ctx || !this.musicGain) return;
    const now = this.ctx.currentTime;
    this.musicGain.gain.cancelScheduledValues(now);
    this.musicGain.gain.setValueAtTime(this.musicGain.gain.value, now);
    this.musicGain.gain.linearRampToValueAtTime(0, now + 0.8);

    const nodes = this.droneNodes;
    this.droneNodes = [];
    window.setTimeout(() => {
      for (const n of nodes) {
        if ('stop' in n && typeof (n as OscillatorNode).stop === 'function') {
          try {
            (n as OscillatorNode).stop();
          } catch {
            // already stopped
          }
        }
        try {
          n.disconnect();
        } catch {
          // ignore
        }
      }
    }, 950);
  }

  private playHarpPluck(freq: number, volume: number): void {
    const ctx = this.ctx;
    if (!ctx || !this.musicGain) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const harm = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    harm.type = 'triangle';
    harm.frequency.setValueAtTime(freq * 2, now);

    const hg = ctx.createGain();
    hg.gain.setValueAtTime(0.25, now);

    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(volume, now + 0.03);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 3.4);

    osc.connect(g);
    harm.connect(hg);
    hg.connect(g);
    g.connect(this.musicGain);

    osc.start(now);
    harm.start(now);
    osc.stop(now + 3.5);
    harm.stop(now + 3.5);
  }

  public playSfx(kind: SfxKind): void {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    const dest = this.sfxGain;

    switch (kind) {
      case 'click': {
        // Subtle antique brass tick
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(920, now);
        osc.frequency.exponentialRampToValueAtTime(420, now + 0.045);
        g.gain.setValueAtTime(0.001, now);
        g.gain.linearRampToValueAtTime(0.14, now + 0.005);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.055);
        osc.connect(g);
        g.connect(dest);
        osc.start(now);
        osc.stop(now + 0.06);
        break;
      }

      case 'dice': {
        // Warm ivory/wood multi-tap rattle
        const taps = [0, 0.055, 0.115, 0.19, 0.27];
        taps.forEach((dt, idx) => {
          const osc = ctx.createOscillator();
          const g = ctx.createGain();
          osc.type = 'triangle';
          const base = 360 + Math.random() * 240;
          osc.frequency.setValueAtTime(base, now + dt);
          osc.frequency.exponentialRampToValueAtTime(base * 0.45, now + dt + 0.035);
          const vol = Math.max(0.06, 0.18 - idx * 0.025);
          g.gain.setValueAtTime(vol, now + dt);
          g.gain.exponentialRampToValueAtTime(0.0001, now + dt + 0.045);
          osc.connect(g);
          g.connect(dest);
          osc.start(now + dt);
          osc.stop(now + dt + 0.05);
        });
        break;
      }

      case 'draft': {
        // Delicate glass chime pickup
        const notes = [587.33, 880.0];
        notes.forEach((freq, i) => {
          const osc = ctx.createOscillator();
          const g = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, now + i * 0.06);
          g.gain.setValueAtTime(0.001, now + i * 0.06);
          g.gain.linearRampToValueAtTime(0.14, now + i * 0.06 + 0.01);
          g.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.06 + 0.36);
          osc.connect(g);
          g.connect(dest);
          osc.start(now + i * 0.06);
          osc.stop(now + i * 0.06 + 0.38);
        });
        break;
      }

      case 'place': {
        // Satisfying tactile stone-and-brass thud + subtle sparkle
        const thud = ctx.createOscillator();
        const tg = ctx.createGain();
        thud.type = 'sine';
        thud.frequency.setValueAtTime(165, now);
        thud.frequency.exponentialRampToValueAtTime(62, now + 0.11);
        tg.gain.setValueAtTime(0.32, now);
        tg.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
        thud.connect(tg);
        tg.connect(dest);
        thud.start(now);
        thud.stop(now + 0.15);

        const ping = ctx.createOscillator();
        const pg = ctx.createGain();
        ping.type = 'triangle';
        ping.frequency.setValueAtTime(740, now + 0.01);
        pg.gain.setValueAtTime(0.08, now + 0.01);
        pg.gain.exponentialRampToValueAtTime(0.0001, now + 0.25);
        ping.connect(pg);
        pg.connect(dest);
        ping.start(now + 0.01);
        ping.stop(now + 0.26);
        break;
      }

      case 'closeRegion': {
        // Luminous golden harp arpeggio
        const chord = [293.66, 440.0, 587.33, 739.99, 880.0];
        chord.forEach((f, i) => {
          const osc = ctx.createOscillator();
          const g = ctx.createGain();
          osc.type = 'sine';
          const t = now + i * 0.07;
          osc.frequency.setValueAtTime(f, t);
          g.gain.setValueAtTime(0.001, t);
          g.gain.linearRampToValueAtTime(0.16, t + 0.015);
          g.gain.exponentialRampToValueAtTime(0.0001, t + 0.9);
          osc.connect(g);
          g.connect(dest);
          osc.start(t);
          osc.stop(t + 0.95);
        });
        break;
      }

      case 'luna': {
        // Ethereal celesta harmonic for white cat Luna moving
        [1046.5, 1318.5].forEach((f, i) => {
          const osc = ctx.createOscillator();
          const g = ctx.createGain();
          osc.type = 'sine';
          const t = now + i * 0.09;
          osc.frequency.setValueAtTime(f, t);
          g.gain.setValueAtTime(0.001, t);
          g.gain.linearRampToValueAtTime(0.11, t + 0.02);
          g.gain.exponentialRampToValueAtTime(0.0001, t + 0.85);
          osc.connect(g);
          g.connect(dest);
          osc.start(t);
          osc.stop(t + 0.88);
        });
        break;
      }

      case 'sell': {
        // Crisp crystal coin cascade
        [1174.66, 1396.91, 1760.0].forEach((f, i) => {
          const osc = ctx.createOscillator();
          const g = ctx.createGain();
          osc.type = 'triangle';
          const t = now + i * 0.05;
          osc.frequency.setValueAtTime(f, t);
          g.gain.setValueAtTime(0.11, t);
          g.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);
          osc.connect(g);
          g.connect(dest);
          osc.start(t);
          osc.stop(t + 0.3);
        });
        break;
      }

      case 'undo': {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(480, now);
        osc.frequency.exponentialRampToValueAtTime(240, now + 0.1);
        g.gain.setValueAtTime(0.12, now);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);
        osc.connect(g);
        g.connect(dest);
        osc.start(now);
        osc.stop(now + 0.13);
        break;
      }

      case 'endTurn': {
        // Warm muted brass astrolabe gong
        [220.0, 329.63].forEach((f, i) => {
          const osc = ctx.createOscillator();
          const g = ctx.createGain();
          osc.type = i === 0 ? 'sine' : 'triangle';
          osc.frequency.setValueAtTime(f, now);
          g.gain.setValueAtTime(0.001, now);
          g.gain.linearRampToValueAtTime(i === 0 ? 0.22 : 0.07, now + 0.025);
          g.gain.exponentialRampToValueAtTime(0.0001, now + 1.15);
          osc.connect(g);
          g.connect(dest);
          osc.start(now);
          osc.stop(now + 1.2);
        });
        break;
      }
    }
  }
}

export const soundEngine = new SoundEngine();
