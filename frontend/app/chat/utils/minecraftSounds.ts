export type McSoundPack = 'classic' | 'retro' | 'xp' | 'off';
export type McSoundEvent = 'click' | 'place' | 'win' | 'lose' | 'xp';

let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!sharedAudioCtx) {
    sharedAudioCtx = new Ctx();
  }
  if (sharedAudioCtx.state === 'suspended') {
    void sharedAudioCtx.resume();
  }
  return sharedAudioCtx;
}

function playTone(
  ctx: AudioContext,
  freq: number,
  duration: number,
  type: OscillatorType,
  gainValue: number,
  delay = 0,
  endFreq?: number
) {
  const start = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  if (endFreq !== undefined) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), start + duration);
  }
  gain.gain.setValueAtTime(gainValue, start);
  gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(start);
  osc.stop(start + duration);
}

export function playMcSound(pack: McSoundPack, event: McSoundEvent = 'click') {
  if (pack === 'off') return;
  const ctx = getAudioContext();
  if (!ctx) return;

  if (event === 'win') {
    playTone(ctx, 523.25, 0.09, 'square', 0.06, 0);
    playTone(ctx, 659.25, 0.09, 'square', 0.06, 0.09);
    playTone(ctx, 783.99, 0.14, 'square', 0.07, 0.18);
    playTone(ctx, 1046.5, 0.22, 'triangle', 0.08, 0.3);
    return;
  }

  if (event === 'lose') {
    playTone(ctx, 320, 0.12, 'sawtooth', 0.05, 0, 180);
    playTone(ctx, 210, 0.2, 'sawtooth', 0.05, 0.12, 110);
    return;
  }

  if (event === 'xp' || (pack === 'xp' && event === 'click')) {
    playTone(ctx, 987.77, 0.07, 'sine', 0.06, 0, 1318.5);
    playTone(ctx, 1318.51, 0.09, 'sine', 0.05, 0.05, 1567.98);
    return;
  }

  if (pack === 'retro') {
    if (event === 'place') {
      playTone(ctx, 340, 0.07, 'square', 0.05, 0, 520);
    } else {
      playTone(ctx, 620, 0.045, 'square', 0.04, 0, 440);
    }
    return;
  }

  // Classic woody/stone block click & place
  if (event === 'place') {
    playTone(ctx, 190, 0.08, 'triangle', 0.09, 0, 95);
    playTone(ctx, 420, 0.04, 'square', 0.03, 0.01, 220);
  } else {
    playTone(ctx, 260, 0.05, 'triangle', 0.07, 0, 140);
  }
}
