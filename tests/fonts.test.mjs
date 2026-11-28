import { test } from "node:test";
import assert from "node:assert/strict";
import { fontCss } from "../scripts/lib/fonts.mjs";

test("fontCss embeds three subset families, no external URLs", async () => {
  const css = await fontCss("Jose");
  for (const f of ["@font-face", "Cormorant Garamond", "Manrope", "IBM Plex Mono", "base64,"]) assert.ok(css.includes(f), f);
  assert.ok(css.length < 60000, "too big: " + css.length);
  assert.ok(!/https?:/.test(css));
});
