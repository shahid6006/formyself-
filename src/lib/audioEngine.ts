// Pure offline Web Audio API synthesizer — zero external audio files required

let sharedCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  try {
    if (!sharedCtx) {
      sharedCtx = new Ctx();
    }
    if (sharedCtx.state === 'suspended') {
      sharedCtx.resume().catch(() => undefined);
    }
    return sharedCtx;
  } catch {
    return null;
  }
}

function playTone(
  ctx: AudioContext,
  freq: number,
  startOffsetSec: number,
  durationSec: number,
  volume = 0.12,
  type: OscillatorType = 'sine'
): void {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ctx.currentTime + startOffsetSec);

  const t0 = ctx.currentTime + startOffsetSec;
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(volume, t0 + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + durationSec);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + durationSec + 0.02);
}

/** Gentle rising chime when a task window opens in 5 minutes */
export function playPreOpenChime(): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  playTone(ctx, 523.25, 0, 0.45, 0.09, 'sine'); // C5
  playTone(ctx, 659.25, 0.18, 0.55, 0.1, 'sine'); // E5
}

/** Urgent double pulse chime when 10 minutes remain in the active window */
export function playUrgencyChime(): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  playTone(ctx, 587.33, 0, 0.25, 0.11, 'triangle'); // D5
  playTone(ctx, 440, 0.22, 0.35, 0.12, 'triangle'); // A4
  playTone(ctx, 587.33, 0.52, 0.25, 0.11, 'triangle');
}

/** Celebratory soft triad chord on Hold-to-Complete success */
export function playCompleteChime(): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  playTone(ctx, 523.25, 0, 0.45, 0.08, 'sine'); // C5
  playTone(ctx, 659.25, 0.09, 0.45, 0.08, 'sine'); // E5
  playTone(ctx, 783.99, 0.18, 0.65, 0.1, 'sine'); // G5
}

/** Crisp gym/rest timer triple beep */
export function playRestTimerBeep(): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  playTone(ctx, 880, 0, 0.16, 0.13, 'square');
  playTone(ctx, 880, 0.22, 0.16, 0.13, 'square');
  playTone(ctx, 1174.66, 0.44, 0.36, 0.15, 'triangle');
}

/** Gentle Pomodoro sprint/break transition chime */
export function playSprintChime(): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  playTone(ctx, 698.46, 0, 0.35, 0.1, 'sine'); // F5
  playTone(ctx, 880, 0.2, 0.5, 0.11, 'sine'); // A5
}

/** Unlocks audio context cleanly on user interaction */
export function unlockAudio(): void {
  getAudioContext();
}
