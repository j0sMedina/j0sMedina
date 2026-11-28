import { test } from "node:test";
import assert from "node:assert/strict";
import { THEMES } from "../scripts/lib/theme.mjs";
import { renderWave } from "../scripts/generate-wave-graph.mjs";
import { assertXml } from "./helpers.mjs";

function calendar(weeks, fill, lastWeekDays = 7) {
  let n = 0, total = 0;
  const ws = Array.from({ length: weeks }, (_, w) => ({
    contributionDays: Array.from({ length: w === weeks - 1 ? lastWeekDays : 7 }, (_, d) => {
      const c = fill(n++);
      total += c;
      const date = new Date(Date.UTC(2025, 11, 1 + w * 7 + d)).toISOString().slice(0, 10);
      return { date, weekday: d, contributionCount: c };
    }),
  }));
  return { totalContributions: total, weeks: ws };
}

for (const [name, theme] of Object.entries(THEMES)) {
  test(`wave graph renders varied data (${name})`, async () => {
    const svg = await renderWave(calendar(53, (i) => (i % 5) * 3), theme);
    assert.match(svg, /contributions in the last year/);
    assert.ok(!/#39d353|#26a641|#006d32|#0e4429/i.test(svg), "GitHub green still present");
    assert.ok(Buffer.byteLength(svg) < 150000, "size " + Buffer.byteLength(svg));
    assert.match(svg, /viewBox="0 0 830 /);
    assertXml(svg);
  });
}
test("a year with zero contributions renders without NaN", async () => {
  const svg = await renderWave(calendar(53, () => 0), THEMES.dark);
  assert.ok(!/NaN|undefined/.test(svg));
  assert.match(svg, /0 contributions/);
});
test("an incomplete final week does not throw", async () => {
  const svg = await renderWave(calendar(53, (i) => i % 3, 3), THEMES.light);
  assertXml(svg);
});
