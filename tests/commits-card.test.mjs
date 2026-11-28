import { test } from "node:test";
import assert from "node:assert/strict";
import { THEMES } from "../scripts/lib/theme.mjs";
import { renderCommits } from "../scripts/generate-commits-card.mjs";
import { PALETTE } from "./theme.test.mjs";
import { assertXml } from "./helpers.mjs";

const stats = {
  repos: [
    { label: "Puentes Fiscales", count: 41, isPrivate: false },
    { label: "Private project", count: 18, isPrivate: true, secretName: "CANARY-REPO" },
  ],
  prs: { count: 7, repoLabel: "Puentes Fiscales", isPrivate: false },
  lines: { additions: 12345, deletions: 987, subLabel: "Puentes Fiscales: +12,345/-987", isPrivate: false },
};

for (const [name, theme] of Object.entries(THEMES)) {
  test(`commits card shows repos and numbers (${name})`, async () => {
    const svg = await renderCommits(stats, theme);
    for (const s of ["Puentes Fiscales", "Private project", ">41<", ">7<", "+12,345", "-987"]) assert.ok(svg.includes(s), s);
    assert.ok(Buffer.byteLength(svg) < 150000);
    assertXml(svg);
    for (const hex of svg.match(/#[0-9a-fA-F]{6}\b/g) ?? []) assert.ok(PALETTE.includes(hex.toLowerCase()), hex);
  });
}
test("empty month renders zeros, not NaN/undefined", async () => {
  const svg = await renderCommits({ repos: [], prs: { count: 0, repoLabel: "No PRs yet", isPrivate: false }, lines: { additions: 0, deletions: 0, subLabel: "No commits yet", isPrivate: false } }, THEMES.dark);
  assert.ok(!/NaN|undefined|Infinity/.test(svg));
  assert.ok(svg.includes(">0<"));
  assertXml(svg);
});
test("an 80-char repo label is truncated", async () => {
  const svg = await renderCommits({ ...stats, repos: [{ label: "x".repeat(80), count: 1, isPrivate: false }] }, THEMES.dark);
  assert.ok(svg.includes("…") && !svg.includes("x".repeat(40)));
});
test("fields outside the stats contract never reach the SVG", async () => {
  const svg = await renderCommits(stats, THEMES.dark);
  assert.ok(!svg.includes("CANARY-REPO"));
});
test("special characters in labels are escaped", async () => {
  const svg = await renderCommits({ ...stats, repos: [{ label: "R&D <x>", count: 2, isPrivate: false }] }, THEMES.dark);
  assert.ok(svg.includes("R&amp;D &lt;x&gt;"));
  assertXml(svg);
});
