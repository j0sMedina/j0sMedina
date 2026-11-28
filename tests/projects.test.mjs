import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { THEMES } from "../scripts/lib/theme.mjs";
import { renderProject } from "../scripts/render/projects.mjs";
import { assertXml } from "./helpers.mjs";

const { projects } = JSON.parse(readFileSync(new URL("../data/profile.json", import.meta.url), "utf8"));
const maxRight = (svg) => Math.max(...[...svg.matchAll(/<text[^>]*\bx="([\d.]+)"[^>]*>([^<]*)</g)].map((m) => +m[1] + m[2].length * 7.5));

for (const [name, theme] of Object.entries(THEMES)) {
  test(`project card renders title and status (${name})`, async () => {
    const svg = await renderProject(projects[0], theme);
    assert.ok(svg.includes("Puentes Fiscales") && svg.includes("Live"));
    assert.ok(Buffer.byteLength(svg) < 150000);
    assertXml(svg);
  });
}
test("a 200-char title is truncated with an ellipsis", async () => {
  const svg = await renderProject({ ...projects[0], title: "A".repeat(200) }, THEMES.dark);
  assert.ok(svg.includes("…"));
  const visible = svg.replace(/<title[\s\S]*?<\/desc>/, ""); // title/desc keep the full name for accessibility
  assert.ok(!visible.includes("A".repeat(60)));
});
test("overflowing stack collapses to +N", async () => {
  const stack = Array.from({ length: 15 }, (_, i) => "Tool" + i);
  const svg = await renderProject({ ...projects[0], stack }, THEMES.dark);
  assert.match(svg, /\+\d+/);
  assert.ok(maxRight(svg) <= 830, "text overflows: " + maxRight(svg));
});
test("special characters are escaped", async () => {
  const svg = await renderProject({ ...projects[0], subtitle: "R&D <beta>" }, THEMES.dark);
  assert.ok(svg.includes("R&amp;D &lt;beta&gt;"));
  assertXml(svg);
});
