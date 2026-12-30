/**
 * The homepage's opening film: the conductor on the page side.
 *
 * Who sees it: the first homepage visit in a browser session, arriving directly (typed, a link
 * from elsewhere, a reload in a new session). BaseLayout's head script decides before first
 * paint and adds `html.intro`. Not shown with reduced motion, saved data or very low memory,
 * or when arriving through one of the site's own page transitions (that arrival is already a
 * piece of choreography, and the original entrance follows it). Return visits in the session get
 * the original entrance.
 *
 * Sequence (styles in styles/intro.css):
 *   html.intro             the room is dark; only the sculpture's canvas shows (the film plays)
 *   html.intro.intro-go    on the scene's 'assemble' beat (~1.2 s in), the navigation, headline,
 *                          text, buttons, coordinates and caption assemble into place
 *   html.intro-done        everything is in its approved final position, entrance animations off
 *
 * It never holds the page hostage: any key, press, wheel or touch skips straight to the final
 * frame; if the scene is not running within 1.5 s, or is too slow for film, the page assembles
 * without it; and the head script has a 5 s failsafe in case scripts never run.
 */
export const introEvents = {
  /** Scene → page: the first frame of the film has rendered. */
  ready: 'hero:intro-ready',
  /** Scene → page: a beat of the film ('assemble' | 'settled' | 'slow'). */
  beat: 'hero:intro-beat',
  /** Page → scene: jump to the final frame. */
  skip: 'hero:intro-skip',
  /** Scene → page: there will be no live sculpture (no capable GPU, or it failed). */
  unavailable: 'hero:intro-unavailable',
  /** Page: the entrance has finished. */
  done: 'hero:intro-done',
} as const;

export const INTRO_SEEN_KEY = 'evolve-intro';
/** The page's own assembly, from the cue to the final frame. */
const ASSEMBLY_MS = 1700;
/** How long to wait for the scene's first frame before assembling without it. */
const SCENE_DEADLINE_MS = 1500;

let started = false;

export function initHomeIntro(hero: HTMLElement) {
  const root = document.documentElement;
  if (started || !root.classList.contains('intro')) return;
  started = true;
  // From here on input is handled below, not by the early listener in BaseLayout's head.
  (window as Window & { __introConductor?: boolean }).__introConductor = true;
  try {
    sessionStorage.setItem(INTRO_SEEN_KEY, '1');
  } catch {
    /* private mode: the film may simply play again next time */
  }

  let phase: 'waiting' | 'assembling' | 'done' = 'waiting';
  let sceneReady = false;
  const timers: number[] = [];

  const finish = () => {
    if (phase === 'done') return;
    phase = 'done';
    root.classList.add('intro-done');
    root.classList.remove('intro', 'intro-go');
    teardown();
    hero.dispatchEvent(new CustomEvent(introEvents.done));
  };

  const assemble = () => {
    if (phase !== 'waiting') return;
    phase = 'assembling';
    root.classList.add('intro-go');
    timers.push(window.setTimeout(finish, ASSEMBLY_MS));
  };

  /** Straight to the final frame: the visitor wants the page now. */
  const skip = () => {
    if (phase === 'done') return;
    hero.dispatchEvent(new CustomEvent(introEvents.skip));
    root.classList.add('intro-skip');
    finish();
    timers.push(window.setTimeout(() => root.classList.remove('intro-skip'), 600));
  };

  const onBeat = (e: Event) => {
    const b = (e as CustomEvent<string>).detail;
    if (b === 'assemble') assemble();
    else if (b === 'slow') skip();
  };
  const onReady = () => {
    sceneReady = true;
  };
  const onUnavailable = () => assemble();
  hero.addEventListener(introEvents.beat, onBeat);
  hero.addEventListener(introEvents.ready, onReady);
  hero.addEventListener(introEvents.unavailable, onUnavailable);

  // A scene that is not running soon would make the visitor wait: assemble without it, and
  // tell it (should it arrive) to start from its final frame.
  timers.push(
    window.setTimeout(() => {
      if (sceneReady || phase !== 'waiting') return;
      hero.dispatchEvent(new CustomEvent(introEvents.skip));
      assemble();
    }, SCENE_DEADLINE_MS),
  );

  // Any deliberate input skips the film. Modifier keys alone do not.
  const onInput = (e: Event) => {
    if (e instanceof KeyboardEvent && ['Shift', 'Control', 'Alt', 'Meta', 'CapsLock'].includes(e.key)) return;
    skip();
  };
  const inputs = ['pointerdown', 'keydown', 'wheel', 'touchstart'] as const;
  inputs.forEach((t) => window.addEventListener(t, onInput, { capture: true, passive: true }));
  window.addEventListener('pagehide', finish, { once: true });

  function teardown() {
    timers.forEach((t) => window.clearTimeout(t));
    inputs.forEach((t) => window.removeEventListener(t, onInput, { capture: true }));
    hero.removeEventListener(introEvents.beat, onBeat);
    hero.removeEventListener(introEvents.ready, onReady);
    hero.removeEventListener(introEvents.unavailable, onUnavailable);
  }
}
