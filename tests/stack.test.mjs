import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { THEMES } from "../scripts/lib/theme.mjs";
import { renderStack } from "../scripts/render/stack.mjs";
import { PALETTE } from "./theme.test.mjs";
import { assertXml } from "./helpers.mjs";

const { stack } = JSON.parse(readFileSync(new URL("../data/profile.json", import.meta.url), "utf8"));
const height = (svg) => +svg.match(/viewBox="0 0 830 (\d+)"/)[1];

for (const [name, theme] of Object.entries(THEMES)) {
  test(`stack renders every item (${name})`, async () => {
    const cat = stack[5];
    const svg = await renderStack(cat, theme);
    for (const it of cat.items) assert.ok(svg.includes(it), it);
    assert.ok(Buffer.byteLength(svg) < 150000);
    assertXml(svg);
    for (const hex of svg.match(/#[0-9a-fA-F]{6}\b/g) ?? []) assert.ok(PALETTE.includes(hex.toLowerCase()), hex);
  });
}
test("chips never pass x=790 and more items mean more height", async () => {
  const small = await renderStack({ name: "A", items: ["One"] }, THEMES.dark);
  const big = await renderStack({ name: "B", items: Array.from({ length: 30 }, (_, i) => "Technology" + i) }, THEMES.dark);
  assert.ok(height(big) > height(small));
  for (const m of big.matchAll(/<rect x="([\d.]+)" y="[\d.]+" width="([\d.]+)" height="24"/g)) assert.ok(+m[1] + +m[2] <= 790, "overflow");
});
