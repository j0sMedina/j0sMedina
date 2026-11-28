import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { THEMES } from "../scripts/lib/theme.mjs";
import { renderHeader } from "../scripts/render/header.mjs";
import { renderProject } from "../scripts/render/projects.mjs";
import { renderStack } from "../scripts/render/stack.mjs";

const p = JSON.parse(readFileSync(new URL("../data/profile.json", import.meta.url), "utf8"));

// With prefers-reduced-motion (or a viewer that ignores animations) nothing may stay hidden:
// the resting state must be visible; animations only fade *from* hidden.
for (const [name, theme] of Object.entries(THEMES)) {
  test(`static pieces are visible without animation (${name})`, async () => {
    const svgs = [await renderHeader(p, theme), await renderProject(p.projects[0], theme), await renderStack(p.stack[0], theme)];
    for (const svg of svgs) {
      const resting = svg.replace(/@keyframes[^{]+\{(?:[^{}]|\{[^{}]*\})*\}/g, ""); // keyframes may start hidden
      assert.ok(!/opacity:\s*0\s*[;}]/.test(resting), "base state hidden");
    }
  });
}
