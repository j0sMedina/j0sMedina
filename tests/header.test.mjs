import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { THEMES } from "../scripts/lib/theme.mjs";
import { renderHeader } from "../scripts/render/header.mjs";
import { assertXml } from "./helpers.mjs";

const profile = JSON.parse(readFileSync(new URL("../data/profile.json", import.meta.url), "utf8"));

for (const [name, theme] of Object.entries(THEMES)) {
  test(`header renders in ${name} theme`, async () => {
    const svg = await renderHeader(profile, theme);
    assert.match(svg, /viewBox="0 0 830 260"/);
    assert.ok(svg.includes(profile.name) && svg.includes("Full Stack Web Developer"));
    assert.ok(svg.includes(theme.bg));
    assert.ok(Buffer.byteLength(svg) < 150000, "size " + Buffer.byteLength(svg));
    assertXml(svg);
  });
}
