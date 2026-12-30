/**
 * Art direction per service. One place decides each discipline's scene, environment tone and
 * the line that describes its artwork, so the overview exhibition, the service page and the
 * navigation preview always agree.
 */
import type { ArtKind } from '@/scripts/art/scenes';
import type { ServiceCategory } from '@/types/catalogue';

export type Tone = 'base' | 'inverse' | 'signature' | 'silver' | 'rose';

export interface ArtDirection {
  art: ArtKind;
  tone: Tone;
  /** What the artwork depicts — used as its caption. */
  figure: string;
  /** How the visitor can play with it. */
  hint: string;
  /** Hero composition and where the story panels sit over the artwork. */
  layout: 'spread' | 'stage' | 'centre';
  panels: 'left' | 'right' | 'alternate';
  /** Chapter word shown large behind the story panels. */
  chapter: string;
}

export const serviceArt: Record<ServiceCategory['id'], ArtDirection> = {
  websites: { art: 'architecture', tone: 'base', figure: 'Interfaces, assembled from lines', hint: 'Move to separate the layers', layout: 'stage', panels: 'left', chapter: 'Structure' },
  seo: { art: 'waves', tone: 'silver', figure: 'Search waves, finding what matters', hint: 'Move to steer the source', layout: 'spread', panels: 'right', chapter: 'Signal' },
  branding: { art: 'ink', tone: 'signature', figure: 'Ink gathering into a letterform', hint: 'Move to stir the ink', layout: 'centre', panels: 'alternate', chapter: 'Identity' },
  social: { art: 'gallery', tone: 'rose', figure: 'A campaign, floating in space', hint: 'Scroll to fly through', layout: 'stage', panels: 'alternate', chapter: 'Presence' },
  email: { art: 'pathways', tone: 'inverse', figure: 'Messages finding their way', hint: 'Scroll to send them faster', layout: 'spread', panels: 'left', chapter: 'Return' },
  systems: { art: 'network', tone: 'base', figure: 'Nodes, packets and workflows', hint: 'Move to draw the system toward you', layout: 'spread', panels: 'left', chapter: 'Flow' },
  care: { art: 'mechanism', tone: 'silver', figure: 'Precision, inspected and kept running', hint: 'Scroll to drive the mechanism', layout: 'stage', panels: 'right', chapter: 'Precision' },
  strategy: { art: 'branches', tone: 'inverse', figure: 'Complexity, resolving into a path', hint: 'Watch the tangle become a plan', layout: 'centre', panels: 'left', chapter: 'Clarity' },
};

export const toneClass = (t: Tone) => (t === 'base' ? '' : `tone-${t}`);
