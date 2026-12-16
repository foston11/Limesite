/**
 * Scroll layout, expressed in viewport-height units.
 * Section heights drive both the DOM (CSS) and the master timeline,
 * so timeline time === scroll distance in vh.
 */
export const SECTIONS = [
  { id: 'hero', label: 'Chrome', vh: 100 },
  { id: 'material', label: 'Material', vh: 260 },
  { id: 'liquid', label: 'Liquid', vh: 340 },
  { id: 'sculptures', label: 'Sculptures', vh: 470 },
  { id: 'finale', label: 'Finale', vh: 310 },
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

/** World X positions of the four gallery sculptures. */
export const GALLERY_X = [12, 18, 24, 30];
export const FINALE_X = 44;
