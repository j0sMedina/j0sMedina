import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, stat } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { generateStatic } from "../scripts/generate-static.mjs";

test("generateStatic writes 24 non-empty SVGs", async () => {
  const dir = await mkdtemp(join(tmpdir(), "profile-"));
  const files = await generateStatic(dir);
  assert.equal(files.length, 24);
  for (const f of files) assert.ok((await stat(f)).size > 0, f);
  assert.ok(files.some((f) => f.endsWith("header-dark.svg")));
  assert.ok(files.some((f) => f.endsWith("project-4-light.svg")));
  assert.ok(files.some((f) => f.endsWith("stack-7-dark.svg")));
});
