import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { verifyDir } from "../scripts/verify-output.mjs";

const good = '<svg xmlns="http://www.w3.org/2000/svg"><style>@media (prefers-reduced-motion: reduce){*{animation:none}}</style><g></g></svg>';
async function dirWith(content) {
  const dir = await mkdtemp(join(tmpdir(), "verify-"));
  await writeFile(join(dir, "a.svg"), content);
  return dir;
}

test("a valid SVG passes", async () => assert.equal((await verifyDir(await dirWith(good), [])).ok, true));
test("an oversized SVG fails", async () => {
  const r = await verifyDir(await dirWith(good.replace("<g></g>", "<g>" + "x".repeat(200000) + "</g>")), []);
  assert.equal(r.ok, false);
  assert.match(r.errors.join(), /size/);
});
test("a forbidden name fails", async () => {
  const r = await verifyDir(await dirWith(good.replace("<g></g>", "<g>SecretClient</g>")), ["secretclient"]);
  assert.equal(r.ok, false);
});
test("missing reduced-motion fails", async () => {
  const r = await verifyDir(await dirWith('<svg xmlns="http://www.w3.org/2000/svg"><g></g></svg>'), []);
  assert.equal(r.ok, false);
});
test("external URLs fail but the svg namespace is allowed", async () => {
  const r = await verifyDir(await dirWith(good.replace("<g></g>", '<image href="https://example.com/x.png"/>')), []);
  assert.equal(r.ok, false);
});
