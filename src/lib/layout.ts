/**
 * Scroll layout, expressed in viewport-height units.
 * Section heights drive both the DOM (CSS) and the master timeline,
 * so timeline time === scroll distance in vh.
 */
export const SECTIONS = [
  { id: 'lime', label: 'The Lime', vh: 100 },
  { id: 'discover', label: 'Discover', vh: 300 },
  { id: 'inside', label: 'Inside the Lime', vh: 340 },
  { id: 'world', label: 'Citrus World', vh: 380 },
  { id: 'finale', label: 'Finale', vh: 280 },
] as const;

export type SectionId = (typeof SECTIONS)[number]['id'];

/** Scroll offset (vh) at which each section's top reaches the viewport top. */
export const SECTION_START: Record<SectionId, number> = (() => {
  const out = {} as Record<SectionId, number>;
  let acc = 0;
  for (const s of SECTIONS) {
    out[s.id] = acc;
    acc += s.vh;
  }
  return out;
})();

export const TOTAL_VH = SECTIONS.reduce((a, s) => a + s.vh, 0);
/** Scrollable distance in vh (document height minus one viewport). */
export const SCROLL_VH = TOTAL_VH - 100;

