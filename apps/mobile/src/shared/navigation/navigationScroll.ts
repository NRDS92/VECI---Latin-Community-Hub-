export const scrollThreshold = 16;
export const compactScale = 0.78;
export const tabTouchWidth = 48;

export function minimumCapsuleScale(width: number, tabs: number, horizontalPadding: number) {
  return Math.min(1, Math.max(compactScale, (tabs * tabTouchWidth + horizontalPadding) / Math.max(width, 1)));
}

export type DirectionState = { compact: boolean; anchor: number | null };

export function trackNavigationScroll(state: DirectionState, offset: number, maximum: number): DirectionState {
  "worklet";
  if (offset <= 0 || maximum <= 0) return { compact: false, anchor: 0 };
  // Samples past the bottom edge come from elastic overscroll.
  if (offset > maximum) return { compact: state.compact, anchor: maximum };
  const anchor = state.anchor ?? offset;
  if (state.compact) {
    if (anchor - offset >= scrollThreshold) return { compact: false, anchor: offset };
    return { compact: true, anchor: Math.max(anchor, offset) };
  }
  if (offset - anchor >= scrollThreshold) return { compact: true, anchor: offset };
  return { compact: false, anchor: Math.min(anchor, offset) };
}
