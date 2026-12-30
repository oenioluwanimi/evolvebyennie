/**
 * Optional interface sound. Off by default and entirely in the visitor's hands: nothing is
 * created, loaded or played until they switch it on with the header toggle, and the choice
 * is remembered on this device only. Sounds are synthesised (no audio files): a soft tick
 * on hover, a low "tock" on press, and an airy sweep during page transitions.
 */
const KEY = 'eve-sound';
let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let on = false;
let lastTick = 0;

const read = () => {
  try {
    return localStorage.getItem(KEY) === 'on';
  } catch {
    return false;
  }
};
const write = (v: boolean) => {
  try {
    localStorage.setItem(KEY, v ? 'on' : 'off');
  } catch {
    /* private mode: the toggle still works for this page */
  }
};

function audio() {
  if (!ctx) {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.16;
    master.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

function tone(freq: number, dur: number, type: OscillatorType, gain: number, glide = 1) {
  const a = audio();
  if (!a || !master) return;
  const t = a.currentTime;
  const o = a.createOscillator();
  const g = a.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  o.frequency.exponentialRampToValueAtTime(freq * glide, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(master);
  o.start(t);
  o.stop(t + dur + 0.02);
}

function sweep(dur = 0.55) {
  const a = audio();
  if (!a || !master) return;
  const t = a.currentTime;
  const len = Math.floor(a.sampleRate * dur);
  const buf = a.createBuffer(1, len, a.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = a.createBufferSource();
  src.buffer = buf;
  const f = a.createBiquadFilter();
  f.type = 'bandpass';
  f.Q.value = 1.4;
  f.frequency.setValueAtTime(300, t);
  f.frequency.exponentialRampToValueAtTime(3200, t + dur);
  const g = a.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.5, t + dur * 0.3);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(f).connect(g).connect(master);
  src.start(t);
}

export const sound = {
  get enabled() {
    return on;
  },
  tick() {
    const now = performance.now();
    if (!on || now - lastTick < 60) return;
    lastTick = now;
    tone(1800 + Math.random() * 300, 0.05, 'sine', 0.12);
  },
  press() {
    if (on) tone(220, 0.14, 'triangle', 0.35, 0.6);
  },
  transition() {
    if (on) sweep();
  },
};

export function initSound() {
  const btns = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-sound-toggle]'));
  on = read();
  const render = () =>
    btns.forEach((b) => {
      b.setAttribute('aria-pressed', String(on));
      b.setAttribute('aria-label', on ? 'Turn interface sound off' : 'Turn interface sound on');
    });
  render();
  btns.forEach((b) =>
    b.addEventListener('click', () => {
      on = !on;
      write(on);
      render();
      if (on) tone(660, 0.18, 'sine', 0.3, 1.5);
      else if (ctx) void ctx.suspend();
    }),
  );
  const interactive = 'a, button, [role="tab"], summary, label';
  document.addEventListener(
    'pointerover',
    (e) => {
      if (!on) return;
      const el = (e.target as Element | null)?.closest?.(interactive);
      const from = (e.relatedTarget as Element | null)?.closest?.(interactive);
      if (el && el !== from) sound.tick();
    },
    { passive: true },
  );
  document.addEventListener('pointerdown', (e) => {
    if (on && (e.target as Element | null)?.closest?.(interactive)) sound.press();
  });
  window.addEventListener('evolve:transition', () => sound.transition());
}
