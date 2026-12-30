/** Registry of art scenes. A page names one with data-art="kind". */
import { architecture, gallery, ink, waves } from './scenes-make';
import { branches, mechanism, network, pathways } from './scenes-run';
import { breath, circuit } from './scenes-work';
import { lenses } from './scenes-about';
import { bloom, orbit } from './scenes-extra';
import { constellation, field, journey, press, prism, scan, signal, strata } from './scenes-pages';

export const scenes = {
  architecture,
  waves,
  ink,
  gallery,
  pathways,
  network,
  mechanism,
  branches,
  constellation,
  journey,
  prism,
  strata,
  press,
  scan,
  signal,
  field,
  circuit,
  breath,
  lenses,
  bloom,
  orbit,
};
export type ArtKind = keyof typeof scenes;
export const isArtKind = (k: string | undefined | null): k is ArtKind => !!k && k in scenes;
