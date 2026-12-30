/** The acts of "The build" on the Website Development page (see WebBuild.astro). `at` is scroll progress through the service track. */
export const acts = [
  { at: 0, state: 'chaos', device: 'desktop', name: 'Chaos', line: 'Every site begins as loose parts' },
  { at: 0.09, state: 'wire', device: 'desktop', name: 'Structure', line: 'Content and journeys first: a blueprint' },
  { at: 0.25, state: 'design', device: 'desktop', name: 'Design', line: 'Type, colour and imagery with a job to do' },
  { at: 0.42, state: 'layers', device: 'desktop', name: 'Engineering', line: 'Semantic, accessible, fast: layer by layer' },
  { at: 0.58, state: 'live', device: 'tablet', name: 'Responsive', line: 'The same page, reflowed for every screen' },
  { at: 0.7, state: 'live', device: 'phone', name: 'Responsive', line: 'Designed for the phone, where most visitors arrive' },
  { at: 0.82, state: 'live', device: 'desktop', name: 'Live', line: 'Ready for real customers' },
] as const;
