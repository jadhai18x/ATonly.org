// Lightweight Web Audio API sound effects for tactile cozy farming, breeding & dungeon combat

class FarmSoundEngine {
  private ctx: AudioContext | null = null;
  public muted = false;

  private getContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private playTone(
    freqStart: number,
    freqEnd: number,
    durationSec: number,
    type: OscillatorType = 'sine',
    gainPeak = 0.08,
    delaySec = 0
  ): void {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime + delaySec;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + durationSec);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + durationSec + 0.02);
  }

  playPlant(): void {
    this.playTone(240, 390, 0.11, 'triangle', 0.09);
  }

  playWater(): void {
    this.playTone(520, 740, 0.09, 'sine', 0.06, 0);
    this.playTone(680, 920, 0.1, 'sine', 0.055, 0.065);
    this.playTone(790, 1080, 0.12, 'sine', 0.045, 0.13);
  }

  playHarvest(): void {
    this.playTone(523.25, 523.25, 0.12, 'triangle', 0.08, 0);
    this.playTone(659.25, 659.25, 0.12, 'triangle', 0.08, 0.07);
    this.playTone(783.99, 880, 0.18, 'triangle', 0.09, 0.14);
  }

  playCoin(): void {
    this.playTone(987.77, 987.77, 0.08, 'sine', 0.07, 0);
    this.playTone(1318.51, 1318.51, 0.22, 'sine', 0.08, 0.065);
  }

  playBuy(): void {
    this.playTone(440, 554.37, 0.1, 'triangle', 0.065, 0);
    this.playTone(587.33, 659.25, 0.14, 'triangle', 0.065, 0.07);
  }

  playBreedSuccess(): void {
    this.playTone(523.25, 523.25, 0.12, 'triangle', 0.08, 0);
    this.playTone(659.25, 659.25, 0.12, 'triangle', 0.08, 0.08);
    this.playTone(783.99, 783.99, 0.14, 'triangle', 0.08, 0.16);
    this.playTone(1046.5, 1046.5, 0.28, 'sine', 0.09, 0.24);
  }

  playBreedFail(): void {
    this.playTone(330, 260, 0.14, 'triangle', 0.07, 0);
    this.playTone(250, 175, 0.24, 'sine', 0.07, 0.12);
  }

  playHit(): void {
    this.playTone(180, 75, 0.12, 'sawtooth', 0.06, 0);
  }

  playCritHit(): void {
    this.playTone(220, 880, 0.09, 'sawtooth', 0.08, 0);
    this.playTone(660, 140, 0.18, 'triangle', 0.095, 0.04);
  }

  playBossUlt(): void {
    this.playTone(140, 48, 0.28, 'sawtooth', 0.09, 0);
    this.playTone(310, 90, 0.24, 'square', 0.055, 0.05);
  }

  playHeal(): void {
    this.playTone(440, 660, 0.14, 'sine', 0.06, 0);
    this.playTone(660, 880, 0.16, 'sine', 0.06, 0.09);
  }

  playSoftWarn(): void {
    this.playTone(260, 190, 0.13, 'sine', 0.05, 0);
  }

  playForgeSuccess(): void {
    // Anvil strike + golden harmonic chime
    this.playTone(880, 1180, 0.09, 'triangle', 0.08, 0);
    this.playTone(1318.51, 1567.98, 0.14, 'sine', 0.085, 0.07);
    this.playTone(1760, 2093, 0.24, 'sine', 0.075, 0.15);
  }

  playForgeFail(): void {
    // Dull metallic anvil clang (safe failure, no break)
    this.playTone(280, 160, 0.12, 'triangle', 0.07, 0);
    this.playTone(195, 130, 0.18, 'sine', 0.06, 0.08);
  }

  playDivineRescueIntro(): void {
    // Thunder crack + ascending celestial chord
    this.playTone(130, 55, 0.25, 'sawtooth', 0.09, 0);
    this.playTone(523.25, 659.25, 0.22, 'triangle', 0.08, 0.04);
    this.playTone(659.25, 783.99, 0.24, 'triangle', 0.08, 0.12);
    this.playTone(1046.5, 1318.51, 0.42, 'sine', 0.1, 0.22);
  }

  playDivineBeam(): void {
    // Massive rainbow-gold annihilation beam sweep + impact boom
    this.playTone(220, 1480, 0.28, 'sawtooth', 0.09, 0);
    this.playTone(880, 1760, 0.35, 'triangle', 0.09, 0.08);
    this.playTone(160, 42, 0.45, 'sawtooth', 0.11, 0.18);
  }
}

export const farmSound = new FarmSoundEngine();
