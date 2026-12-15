import { minimumCapsuleScale, trackNavigationScroll, type DirectionState } from "./navigationScroll";

function scroll(samples: number[], maximum = 200) {
  let state: DirectionState = { compact: false, anchor: null };
  return samples.map(offset => (state = trackNavigationScroll(state, offset, maximum)).compact);
}

it("accumulates movement in both directions and filters small reversals", () => {
  expect(scroll([0, 7, 12, 16, 11, 17, 26, 22, 16, 10])).toEqual([
    false, false, false, true, true, true, true, true, true, false,
  ]);
  expect(scroll([40, 45, 37, 46, 42, 48, 38])).toEqual(Array(7).fill(false));
});

it("tracks momentum, expands at the top and ignores elastic overscroll", () => {
  expect(scroll([0, 180, 203, 221, 200, 190, 0, -20, 0])).toEqual([
    false, true, true, true, true, true, false, false, false,
  ]);
  expect(scroll([-30, 0, 50], 0)).toEqual([false, false, false]);
});

it("keeps every action at least 48dp wide on a narrow device", () => {
  expect(minimumCapsuleScale(380, 5, 10)).toBe(0.78);
  expect(minimumCapsuleScale(288, 5, 10) * 288 - 10).toBeCloseTo(240);
});
