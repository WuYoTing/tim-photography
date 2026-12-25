/**
 * Splits photos into rows that are all filled from edge to edge, so that no photo is left alone in
 * the last one. Of every possible way to do that without changing their order, this picks the one
 * whose rows come closest to the wanted shape.
 *
 * @param ratios The width of each photo divided by its height.
 * @param rowRatio The wanted width of a row divided by its height.
 * @returns For each photo the part of its row that it takes up, and how many share that row.
 */
export function splitIntoRows(ratios: number[], rowRatio: number) {
  const sum = (from: number, to: number) => ratios.slice(from, to).reduce((a, b) => a + b, 0);
  /** Twice as high and half as high as wanted are equally bad. */
  const costOf = (from: number, to: number) => Math.log(sum(from, to) / rowRatio) ** 2 * (to - from);

  // The best way to split the first photos, for every number of them.
  const best = [{ cost: 0, start: 0 }];
  for (let end = 1; end <= ratios.length; end++) {
    const options = best.map(({ cost }, start) => ({ cost: cost + costOf(start, end), start }));
    best.push(options.reduce((a, b) => (b.cost < a.cost ? b : a)));
  }

  const places: { share: number; count: number }[] = [];
  for (let end = ratios.length; end > 0; end = best[end].start) {
    const { start } = best[end];
    const total = sum(start, end);
    const row = ratios.slice(start, end);
    places.unshift(...row.map((ratio) => ({ share: ratio / total, count: row.length })));
  }
  return places;
}
