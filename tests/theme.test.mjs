import { test } from "node:test";
import assert from "node:assert/strict";
import { THEMES, escapeXml, truncate, wrapSvg } from "../scripts/lib/theme.mjs";
import { assertXml } from "./helpers.mjs";

export const PALETTE = ["#1e1b17","#15130f","#f5f1e9","#eae2d4","#fffdf8","#27221c","#4a4239","#a49a8c","#d9cdbd","#b88a3b","#d4a95c","#866128"];

test("escapeXml escapes & < >", () => assert.equal(escapeXml("a & <b>"), "a &amp; &lt;b&gt;"));
test("truncate adds ellipsis only when needed", () => {
  assert.equal(truncate("abcdefghij", 5), "abcd…");
  assert.equal(truncate("abc", 5), "abc");
});
test("wrapSvg adds viewBox, role and reduced-motion", () => {
  const s = wrapSvg({ width: 830, height: 100, body: "<rect/>", css: "", title: "T", desc: "D" });
  assert.match(s, /viewBox="0 0 830 100"/);
  assert.match(s, /role="img"/);
  assert.match(s, /prefers-reduced-motion/);
  assertXml(s);
});
test("themes use the portfolio palette", () => {
  assert.equal(THEMES.dark.bg, "#1e1b17");
  assert.equal(THEMES.light.bg, "#f5f1e9");
  for (const t of Object.values(THEMES))
    for (const v of Object.values(t).flat()) assert.ok(PALETTE.includes(v), v + " not in palette");
  for (const t of Object.values(THEMES)) assert.equal(t.scale.length, 5);
});
